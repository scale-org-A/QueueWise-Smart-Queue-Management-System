package com.queuewise.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.queuewise.model.Queue.QueueStatus;
import com.queuewise.model.QueueEntry.EntryStatus;
import com.queuewise.model.User.Role;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse {

    // ─── Auth ──────────────────────────────────────────────────────────────────

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class AuthToken {
        private String token;
        private String type = "Bearer";
        private UserInfo user;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class UserInfo {
        private Long id;
        private String name;
        private String email;
        private Role role;
    }

    // ─── Queue ─────────────────────────────────────────────────────────────────

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class QueueSummary {
        private Long id;
        private String name;
        private String location;
        private String description;
        private int activeCounters;
        private QueueStatus status;
        private int currentToken;
        private int waitingCount;
        private double estimatedWaitMinutes;
        private LocalDateTime createdAt;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class QueueDetail {
        private Long id;
        private String name;
        private String location;
        private String description;
        private int activeCounters;
        private QueueStatus status;
        private int currentToken;
        private int waitingCount;
        private double estimatedWaitMinutes;
        private double predictedServiceSeconds;
        private BestTimeRecommendation bestTime;
        private LocalDateTime createdAt;
    }

    // ─── Queue Entry / Token ───────────────────────────────────────────────────

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class TokenStatus {
        private Long entryId;
        private int tokenNumber;
        private EntryStatus status;
        private Long queueId;
        private String queueName;
        private int peopleAhead;
        private double estimatedWaitMinutes;
        private LocalDateTime expectedTurnTime;
        private LocalDateTime suggestedArrivalTime;
        private LocalDateTime joinedAt;
        private String aiInsight;
    }

    // ─── Best Time ────────────────────────────────────────────────────────────

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class BestTimeRecommendation {
        private double joinNowWaitMinutes;
        private int recommendedHourSlot;    // 0-23
        private double recommendedWaitMinutes;
        private String recommendationReason;
        private boolean joinNowRecommended;
        private List<SlotEstimate> upcomingSlots;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class SlotEstimate {
        private int hourSlot;
        private String label;            // e.g. "3:00 PM"
        private double estimatedWaitMinutes;
        private boolean isBest;
    }

    // ─── Admin Dashboard ──────────────────────────────────────────────────────

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class AdminQueueDashboard {
        private Long queueId;
        private String queueName;
        private QueueStatus status;
        private int activeCounters;
        private int currentToken;
        private int waitingCount;
        private double estimatedWaitMinutes;
        private List<EntryDetail> waitingList;
        private List<EntryDetail> recentCompleted;
        private DailyStats todayStats;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class EntryDetail {
        private Long id;
        private int tokenNumber;
        private String userName;
        private String userEmail;
        private EntryStatus status;
        private LocalDateTime joinedAt;
        private LocalDateTime calledAt;
        private LocalDateTime startedAt;
        private LocalDateTime completedAt;
        private Long serviceDurationSeconds;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class DailyStats {
        private int totalServed;
        private int totalSkipped;
        private double averageServiceSeconds;
        private double averageWaitSeconds;
    }

    // ─── AI Insight ───────────────────────────────────────────────────────────

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class AiInsightResponse {
        private String insight;
        private boolean aiPowered;
        private String model;
    }

    // ─── Generic ──────────────────────────────────────────────────────────────

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class MessageResponse {
        private String message;
        private boolean success;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class ErrorResponse {
        private int status;
        private String error;
        private String message;
        private LocalDateTime timestamp;
    }
}
