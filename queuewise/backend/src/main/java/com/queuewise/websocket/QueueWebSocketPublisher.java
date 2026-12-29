package com.queuewise.websocket;

import com.queuewise.model.Queue;
import com.queuewise.model.QueueEntry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Broadcasts real-time updates via STOMP WebSocket.
 * All queue mutations should call the appropriate method here.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class QueueWebSocketPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    /** Broadcast a full queue state update to all queue subscribers */
    public void broadcastQueueUpdate(Queue queue, int waitingCount, double estimatedWaitMinutes,
                                      WsEvent.EventType type) {
        WsEvent.QueueUpdate event = WsEvent.QueueUpdate.builder()
            .type(type)
            .queueId(queue.getId())
            .status(queue.getStatus())
            .currentToken(queue.getCurrentToken())
            .waitingCount(waitingCount)
            .estimatedWaitMinutes(estimatedWaitMinutes)
            .activeCounters(queue.getActiveCounters())
            .timestamp(LocalDateTime.now())
            .build();

        String destination = "/topic/queue/" + queue.getId();
        log.debug("Broadcasting {} to {}", type, destination);
        messagingTemplate.convertAndSend(destination, event);
    }

    /** Send a user-specific token update */
    public void sendUserTokenUpdate(String userEmail, QueueEntry entry, int peopleAhead,
                                     double estimatedWaitMinutes, LocalDateTime expectedTurnTime,
                                     LocalDateTime suggestedArrivalTime,
                                     WsEvent.EventType type, String message) {
        WsEvent.UserTokenUpdate update = WsEvent.UserTokenUpdate.builder()
            .type(type)
            .entryId(entry.getId())
            .tokenNumber(entry.getTokenNumber())
            .status(entry.getStatus())
            .peopleAhead(peopleAhead)
            .estimatedWaitMinutes(estimatedWaitMinutes)
            .expectedTurnTime(expectedTurnTime)
            .suggestedArrivalTime(suggestedArrivalTime)
            .message(message)
            .timestamp(LocalDateTime.now())
            .build();

        log.debug("Sending token update to user: {}", userEmail);
        messagingTemplate.convertAndSendToUser(userEmail, "/queue/token-update", update);
    }
}
