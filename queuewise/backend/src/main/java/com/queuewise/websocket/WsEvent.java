package com.queuewise.websocket;

import com.queuewise.model.Queue.QueueStatus;
import com.queuewise.model.QueueEntry.EntryStatus;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Payload models for WebSocket STOMP messages.
 *
 * Channels:
 *   /topic/queue/{queueId}          → queue-level updates (all subscribers)
 *   /user/queue/reply               → user-specific token updates
 *   /topic/queue/{queueId}/admin    → admin dashboard updates
 */
public class WsEvent {

    public enum EventType {
        QUEUE_STATUS_CHANGED,
        TOKEN_CALLED,
        TOKEN_STARTED,
        TOKEN_COMPLETED,
        TOKEN_SKIPPED,
        USER_JOINED,
        WAIT_TIME_UPDATED,
        YOUR_TURN_SOON,
        COUNTERS_CHANGED
    }

    /** Broadcast to all subscribers of a queue */
    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class QueueUpdate {
        private EventType type;
        private Long queueId;
        private QueueStatus status;
        private int currentToken;
        private int waitingCount;
        private double estimatedWaitMinutes;
        private int activeCounters;
        private LocalDateTime timestamp;
    }

    /** Sent to specific user about their token */
    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class UserTokenUpdate {
        private EventType type;
        private Long entryId;
        private int tokenNumber;
        private EntryStatus status;
        private int peopleAhead;
        private double estimatedWaitMinutes;
        private LocalDateTime expectedTurnTime;
        private LocalDateTime suggestedArrivalTime;
        private String message;
        private LocalDateTime timestamp;
    }
}
