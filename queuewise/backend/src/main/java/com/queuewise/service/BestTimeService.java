package com.queuewise.service;

import com.queuewise.dto.response.ApiResponse.*;
import com.queuewise.model.Queue;
import com.queuewise.model.ServiceMetric;
import com.queuewise.repository.QueueEntryRepository;
import com.queuewise.repository.ServiceMetricRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Analyzes historical time-slot data to recommend the best time to join a queue.
 *
 * Strategy:
 *  1. Get current estimated wait
 *  2. Look at the next N hour slots for this day-of-week
 *  3. Return the slot with the lowest historical average wait
 *  4. Only recommend "later" if the improvement is > 20%
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BestTimeService {

    private final ServiceMetricRepository metricRepository;
    private final QueueEntryRepository entryRepository;
    private final PredictionService predictionService;

    @Value("${app.prediction.best-time-slots-ahead:4}")
    private int slotsAhead;

    @Value("${app.prediction.default-service-duration-seconds:180}")
    private double defaultServiceDuration;

    private static final double IMPROVEMENT_THRESHOLD = 0.20; // 20% better to recommend "later"
    private static final DateTimeFormatter HOUR_FORMATTER = DateTimeFormatter.ofPattern("h:00 a");

    public BestTimeRecommendation getBestTimeRecommendation(Queue queue) {
        LocalDateTime now = LocalDateTime.now();
        int currentHour = now.getHour();
        int dayOfWeek = now.getDayOfWeek().getValue();

        // Current queue state
        long currentWaiting = entryRepository.countByQueueIdAndStatus(
            queue.getId(), com.queuewise.model.QueueEntry.EntryStatus.WAITING);
        PredictionService.PredictionResult current = predictionService.predict(queue, (int) currentWaiting);
        double joinNowWaitMinutes = current.estimatedWaitMinutes();

        // Load all metrics for today
        List<ServiceMetric> todayMetrics = metricRepository.findByQueueIdAndDayOfWeek(queue.getId(), dayOfWeek);
        Map<Integer, ServiceMetric> metricByHour = todayMetrics.stream()
            .collect(Collectors.toMap(ServiceMetric::getHourSlot, m -> m));

        // Build slot estimates for next N hours
        List<SlotEstimate> upcomingSlots = new ArrayList<>();
        int bestHour = currentHour;
        double bestWait = joinNowWaitMinutes;

        for (int offset = 1; offset <= slotsAhead; offset++) {
            int slotHour = (currentHour + offset) % 24;
            if (slotHour == 0 && offset > 1) break; // Don't wrap to next day

            ServiceMetric metric = metricByHour.get(slotHour);
            double slotServiceTime = (metric != null && metric.getSampleCount() > 0)
                ? metric.getAverageServiceTime()
                : defaultServiceDuration;

            // Estimate wait for this slot (assume ~50% of current crowd, cold-start heuristic)
            double slotWaitMinutes = (slotServiceTime * currentWaiting * 0.5) / queue.getActiveCounters() / 60.0;
            if (metric != null && metric.getAverageWaitTime() > 0) {
                slotWaitMinutes = metric.getAverageWaitTime() / 60.0;
            }

            boolean isBest = slotWaitMinutes < bestWait;
            if (isBest) {
                bestWait = slotWaitMinutes;
                bestHour = slotHour;
            }

            upcomingSlots.add(SlotEstimate.builder()
                .hourSlot(slotHour)
                .label(formatHour(slotHour))
                .estimatedWaitMinutes(Math.round(slotWaitMinutes * 10.0) / 10.0)
                .isBest(false) // Will update after finding overall best
                .build());
        }

        // Mark the best slot
        final int finalBestHour = bestHour;
        upcomingSlots = upcomingSlots.stream()
            .map(s -> s.getHourSlot() == finalBestHour
                ? SlotEstimate.builder()
                    .hourSlot(s.getHourSlot())
                    .label(s.getLabel())
                    .estimatedWaitMinutes(s.getEstimatedWaitMinutes())
                    .isBest(true)
                    .build()
                : s)
            .collect(Collectors.toList());

        double improvement = (joinNowWaitMinutes - bestWait) / Math.max(joinNowWaitMinutes, 1);
        boolean joinNowRecommended = bestHour == currentHour || improvement < IMPROVEMENT_THRESHOLD;

        String reason = buildRecommendationReason(joinNowRecommended, joinNowWaitMinutes, bestHour, bestWait);

        return BestTimeRecommendation.builder()
            .joinNowWaitMinutes(Math.round(joinNowWaitMinutes * 10.0) / 10.0)
            .recommendedHourSlot(bestHour)
            .recommendedWaitMinutes(Math.round(bestWait * 10.0) / 10.0)
            .recommendationReason(reason)
            .joinNowRecommended(joinNowRecommended)
            .upcomingSlots(upcomingSlots)
            .build();
    }

    private String buildRecommendationReason(boolean joinNow, double currentWait, int bestHour, double bestWait) {
        if (joinNow) {
            return String.format("Now is a good time! Expected wait is about %.0f minutes.", currentWait);
        }
        return String.format(
            "Consider joining at %s — expected wait drops to ~%.0f min (vs %.0f min now).",
            formatHour(bestHour), bestWait, currentWait
        );
    }

    private String formatHour(int hour) {
        return LocalDateTime.now().withHour(hour).withMinute(0).format(HOUR_FORMATTER);
    }
}
