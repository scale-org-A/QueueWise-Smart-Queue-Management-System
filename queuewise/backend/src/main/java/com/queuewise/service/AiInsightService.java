package com.queuewise.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.queuewise.dto.response.ApiResponse.AiInsightResponse;
import com.queuewise.model.ServiceMetric;
import com.queuewise.repository.QueueEntryRepository;
import com.queuewise.repository.ServiceMetricRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * AI-powered queue insight generator.
 *
 * ─────────────────────────────────────────────────────────────────
 *  IMPORTANT: AI is used ONLY for natural-language explanation.
 *  The deterministic prediction logic lives in PredictionService.
 *  This service sends structured analytics → receives human text.
 * ─────────────────────────────────────────────────────────────────
 *
 *  Graceful degradation: if AI_API_KEY is absent or request fails,
 *  returns a rule-based fallback insight instead of throwing.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AiInsightService {

    private final ServiceMetricRepository metricRepository;
    private final QueueEntryRepository entryRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.api-key:}")
    private String apiKey;

    @Value("${app.ai.api-url:https://api.anthropic.com/v1/messages}")
    private String apiUrl;

    @Value("${app.ai.model:claude-sonnet-4-20250514}")
    private String model;

    @Value("${app.ai.enabled:true}")
    private boolean aiEnabled;

    /**
     * Generate a human-readable queue insight for the user dashboard.
     *
     * @param queueId           target queue
     * @param currentWaitMin    current estimated wait in minutes
     * @param queueName         queue display name
     */
    public AiInsightResponse generateInsight(Long queueId, double currentWaitMin, String queueName) {
        // Build analytics context from DB
        AnalyticsContext ctx = buildAnalyticsContext(queueId, currentWaitMin);

        // If AI is disabled or key is missing, use fallback
        if (!aiEnabled || apiKey == null || apiKey.isBlank()) {
            log.info("AI disabled or key absent — using rule-based insight for queue {}", queueId);
            return AiInsightResponse.builder()
                .insight(buildFallbackInsight(ctx, queueName))
                .aiPowered(false)
                .model("rule-based")
                .build();
        }

        try {
            String prompt = buildPrompt(ctx, queueName);
            String insight = callAnthropicApi(prompt);
            return AiInsightResponse.builder()
                .insight(insight)
                .aiPowered(true)
                .model(model)
                .build();
        } catch (Exception e) {
            log.warn("AI insight generation failed: {} — using fallback", e.getMessage());
            return AiInsightResponse.builder()
                .insight(buildFallbackInsight(ctx, queueName))
                .aiPowered(false)
                .model("rule-based-fallback")
                .build();
        }
    }

    // ─── Prompt building ─────────────────────────────────────────────────────

    /**
     * Example prompt sent to the AI:
     *
     * "You are a queue management assistant. Analyze this queue data and write
     *  a short, friendly 1-2 sentence insight for a user waiting in line.
     *  Be specific, helpful, and avoid jargon.
     *
     *  Queue: City Bank Token Service
     *  Current wait: 12 minutes
     *  Average wait by hour: {9: 5min, 10: 8min, 11: 15min, 12: 22min, 13: 25min, 14: 20min, 15: 10min}
     *  Peak hour today: 1 PM (25 min avg wait)
     *  Current hour: 11 AM
     *  Queue speed today vs usual: 15% faster than average
     *
     *  Write only the insight text, no preamble."
     */
    private String buildPrompt(AnalyticsContext ctx, String queueName) {
        StringBuilder sb = new StringBuilder();
        sb.append("You are a helpful queue management assistant. Analyze this data and write ");
        sb.append("a short, friendly 1-2 sentence insight for a user waiting in line. ");
        sb.append("Be specific, helpful, and avoid technical jargon.\n\n");

        sb.append("Queue: ").append(queueName).append("\n");
        sb.append("Current wait: ").append(String.format("%.0f", ctx.currentWaitMin)).append(" minutes\n");
        sb.append("Current hour: ").append(formatHour(ctx.currentHour)).append("\n");

        if (!ctx.hourlyAverages.isEmpty()) {
            sb.append("Avg wait by hour today: ");
            ctx.hourlyAverages.forEach((h, w) ->
                sb.append(formatHour(h)).append("=").append(String.format("%.0f", w)).append("min "));
            sb.append("\n");
        }

        if (ctx.peakHour >= 0) {
            sb.append("Busiest hour: ").append(formatHour(ctx.peakHour)).append("\n");
        }

        sb.append("Write ONLY the insight text. No preamble, no quotes.");
        return sb.toString();
    }

    private String callAnthropicApi(String prompt) throws Exception {
        RestTemplate rest = new RestTemplate();

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-api-key", apiKey);
        headers.set("anthropic-version", "2023-06-01");

        Map<String, Object> body = new HashMap<>();
        body.put("model", model);
        body.put("max_tokens", 150);
        body.put("messages", List.of(Map.of("role", "user", "content", prompt)));

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = rest.postForEntity(apiUrl, request, String.class);

        JsonNode root = objectMapper.readTree(response.getBody());
        return root.path("content").get(0).path("text").asText("Queue is processing normally.");
    }

    // ─── Fallback logic (no AI key needed) ───────────────────────────────────

    private String buildFallbackInsight(AnalyticsContext ctx, String queueName) {
        if (ctx.hourlyAverages.isEmpty()) {
            return String.format("Welcome to %s! Current estimated wait is %.0f minutes.", queueName, ctx.currentWaitMin);
        }

        // Find peak and off-peak hours
        OptionalInt peakH = ctx.hourlyAverages.entrySet().stream()
            .max(Map.Entry.comparingByValue())
            .map(e -> OptionalInt.of(e.getKey()))
            .orElse(OptionalInt.empty());

        OptionalInt quietH = ctx.hourlyAverages.entrySet().stream()
            .filter(e -> e.getKey() > ctx.currentHour)
            .min(Map.Entry.comparingByValue())
            .map(e -> OptionalInt.of(e.getKey()))
            .orElse(OptionalInt.empty());

        if (quietH.isPresent() && ctx.hourlyAverages.getOrDefault(quietH.getAsInt(), ctx.currentWaitMin) < ctx.currentWaitMin * 0.7) {
            return String.format("Tip: The queue is usually shorter around %s. If flexible, you could save ~%.0f minutes of waiting.",
                formatHour(quietH.getAsInt()),
                ctx.currentWaitMin - ctx.hourlyAverages.get(quietH.getAsInt()));
        }

        if (peakH.isPresent() && ctx.currentHour == peakH.getAsInt()) {
            return String.format("You're here during the busiest hour. The queue typically clears up after %s.",
                formatHour((peakH.getAsInt() + 2) % 24));
        }

        return String.format("Queue is moving at normal pace. Expected wait: %.0f minutes.", ctx.currentWaitMin);
    }

    // ─── Analytics context builder ────────────────────────────────────────────

    private AnalyticsContext buildAnalyticsContext(Long queueId, double currentWaitMin) {
        int dayOfWeek = LocalDateTime.now().getDayOfWeek().getValue();
        int currentHour = LocalDateTime.now().getHour();

        List<ServiceMetric> metrics = metricRepository.findByQueueIdAndDayOfWeek(queueId, dayOfWeek);

        Map<Integer, Double> hourlyAverages = metrics.stream()
            .filter(m -> m.getSampleCount() > 0)
            .collect(Collectors.toMap(
                ServiceMetric::getHourSlot,
                m -> m.getAverageWaitTime() > 0 ? m.getAverageWaitTime() / 60.0 : m.getAverageServiceTime() / 60.0
            ));

        int peakHour = hourlyAverages.entrySet().stream()
            .max(Map.Entry.comparingByValue())
            .map(Map.Entry::getKey)
            .orElse(-1);

        return new AnalyticsContext(currentWaitMin, currentHour, hourlyAverages, peakHour);
    }

    private String formatHour(int hour) {
        if (hour == 0) return "12 AM";
        if (hour == 12) return "12 PM";
        return hour < 12 ? hour + " AM" : (hour - 12) + " PM";
    }

    private record AnalyticsContext(
        double currentWaitMin,
        int currentHour,
        Map<Integer, Double> hourlyAverages,
        int peakHour
    ) {}
}
