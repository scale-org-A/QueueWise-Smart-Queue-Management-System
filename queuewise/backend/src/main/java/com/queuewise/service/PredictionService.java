package com.queuewise.service;

import com.queuewise.model.Queue;
import com.queuewise.model.QueueEntry;
import com.queuewise.model.ServiceMetric;
import com.queuewise.repository.QueueEntryRepository;
import com.queuewise.repository.ServiceMetricRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │                  PREDICTION ENGINE — CORE LOGIC                         │
 * │                                                                         │
 * │  Formula:                                                               │
 * │    predictedServiceTime = 0.7 * recentAvg + 0.3 * timeSlotAvg          │
 * │    estimatedWait = (peopleAhead * predictedServiceTime) / counters      │
 * │    expectedTurnTime = now + estimatedWait                               │
 * │    suggestedArrival = expectedTurnTime - 3 min buffer                   │
 * │                                                                         │
 * │  Cold-start: if no historical data, DEFAULT_SERVICE_DURATION is used    │
 * └─────────────────────────────────────────────────────────────────────────┘
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PredictionService {

    private final QueueEntryRepository entryRepository;
    private final ServiceMetricRepository metricRepository;

    @Value("${app.prediction.default-service-duration-seconds:180}")
    private double defaultServiceDuration;

    @Value("${app.prediction.recent-sample-count:10}")
    private int recentSampleCount;

    private static final double RECENT_WEIGHT = 0.7;
    private static final double SLOT_WEIGHT = 0.3;
    private static final long ARRIVAL_BUFFER_SECONDS = 180; // 3 minutes

    /**
     * Calculate the weighted predicted service time for a queue.
     *
     * @param queueId       target queue
     * @param now           current time (for slot lookup)
     * @return predicted service duration in seconds
     */
    public double predictServiceTime(Long queueId, LocalDateTime now) {
        double recentAvg = getRecentAverage(queueId);
        double slotAvg = getTimeSlotAverage(queueId, now);

        log.debug("Queue {}: recentAvg={:.1f}s  slotAvg={:.1f}s", queueId, recentAvg, slotAvg);

        return RECENT_WEIGHT * recentAvg + SLOT_WEIGHT * slotAvg;
    }

    /**
     * Calculate estimated wait in seconds for a given number of people ahead.
     */
    public double estimateWaitSeconds(int peopleAhead, int activeCounters, double predictedServiceSeconds) {
        if (activeCounters <= 0) return Double.MAX_VALUE;
        return (peopleAhead * predictedServiceSeconds) / activeCounters;
    }

    /**
     * Full prediction bundle used by API responses and WebSocket events.
     */
    public PredictionResult predict(Queue queue, int peopleAhead) {
        LocalDateTime now = LocalDateTime.now();
        double predictedServiceSec = predictServiceTime(queue.getId(), now);
        double waitSec = estimateWaitSeconds(peopleAhead, queue.getActiveCounters(), predictedServiceSec);

        LocalDateTime expectedTurn = now.plusSeconds((long) waitSec);
        LocalDateTime suggestedArrival = expectedTurn.minusSeconds(ARRIVAL_BUFFER_SECONDS);

        return new PredictionResult(
            predictedServiceSec,
            waitSec,
            waitSec / 60.0,
            expectedTurn,
            suggestedArrival
        );
    }

    // ─── Private helpers ──────────────────────────────────────────────────────

    /**
     * Rolling average of last N completed service durations.
     * Cold-start: returns defaultServiceDuration if no data exists.
     */
    private double getRecentAverage(Long queueId) {
        List<QueueEntry> recent = entryRepository.findRecentCompleted(queueId, recentSampleCount);
        if (recent.isEmpty()) {
            log.debug("Queue {}: cold-start, using default {}s", queueId, defaultServiceDuration);
            return defaultServiceDuration;
        }

        return recent.stream()
            .mapToLong(QueueEntry::getServiceDurationSeconds)
            .filter(d -> d > 0)
            .average()
            .orElse(defaultServiceDuration);
    }

    /**
     * Time-slot average from service_metrics table.
     * Falls back to defaultServiceDuration on cold-start.
     */
    private double getTimeSlotAverage(Long queueId, LocalDateTime time) {
        int dayOfWeek = time.getDayOfWeek().getValue(); // 1=Mon, 7=Sun
        int hourSlot = time.getHour();

        Optional<ServiceMetric> metric = metricRepository
            .findByQueueIdAndDayOfWeekAndHourSlot(queueId, dayOfWeek, hourSlot);

        if (metric.isEmpty() || metric.get().getSampleCount() == 0) {
            return defaultServiceDuration;
        }
        return metric.get().getAverageServiceTime();
    }

    /**
     * Update service_metrics after a service is completed.
     * Uses exponential moving average: newAvg = (oldAvg * n + newValue) / (n + 1)
     */
    public void updateMetricsOnCompletion(Queue queue, QueueEntry entry) {
        if (entry.getStartedAt() == null || entry.getCompletedAt() == null) return;

        long serviceDuration = entry.getServiceDurationSeconds();
        if (serviceDuration <= 0) return;

        LocalDateTime serviceTime = entry.getStartedAt();
        int dayOfWeek = serviceTime.getDayOfWeek().getValue();
        int hourSlot = serviceTime.getHour();

        ServiceMetric metric = metricRepository
            .findByQueueIdAndDayOfWeekAndHourSlot(queue.getId(), dayOfWeek, hourSlot)
            .orElseGet(() -> ServiceMetric.builder()
                .queue(queue)
                .dayOfWeek(dayOfWeek)
                .hourSlot(hourSlot)
                .averageServiceTime(defaultServiceDuration)
                .sampleCount(0)
                .build());

        // Rolling average update
        int n = metric.getSampleCount();
        double updatedAvg = (metric.getAverageServiceTime() * n + serviceDuration) / (n + 1);
        metric.setAverageServiceTime(updatedAvg);
        metric.setSampleCount(n + 1);

        metricRepository.save(metric);
        log.debug("Updated metric for queue {} day {} hour {}: avg={:.1f}s samples={}",
            queue.getId(), dayOfWeek, hourSlot, updatedAvg, n + 1);
    }

    /** Immutable prediction result bundle */
    public record PredictionResult(
        double predictedServiceSeconds,
        double estimatedWaitSeconds,
        double estimatedWaitMinutes,
        LocalDateTime expectedTurnTime,
        LocalDateTime suggestedArrivalTime
    ) {}
}
