package com.queuewise.service;

import com.queuewise.dto.request.QueueRequest;
import com.queuewise.dto.response.ApiResponse.*;
import com.queuewise.exception.AppException;
import com.queuewise.model.*;
import com.queuewise.model.Queue.QueueStatus;
import com.queuewise.model.QueueEntry.EntryStatus;
import com.queuewise.repository.*;
import com.queuewise.websocket.QueueWebSocketPublisher;
import com.queuewise.websocket.WsEvent.EventType;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Map;
import java.util.HashMap;
import java.util.Comparator;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class QueueService {

    private final QueueRepository queueRepo;
    private final QueueEntryRepository entryRepo;
    private final UserRepository userRepo;
    private final PredictionService predictionService;
    private final BestTimeService bestTimeService;
    private final AiInsightService aiInsightService;
    private final QueueWebSocketPublisher wsPublisher;
    private final NotificationRepository notificationRepo;

    // ─── Public / User APIs ───────────────────────────────────────────────────

    public List<QueueSummary> listQueues() {
        return queueRepo.findByStatusNot(QueueStatus.CLOSED).stream()
            .map(this::toSummary)
            .collect(Collectors.toList());
    }

    public QueueDetail getQueueDetail(Long queueId) {
        Queue q = findQueue(queueId);
        long waiting = entryRepo.countByQueueIdAndStatus(queueId, EntryStatus.WAITING);
        PredictionService.PredictionResult pred = predictionService.predict(q, (int) waiting);
        BestTimeRecommendation bestTime = bestTimeService.getBestTimeRecommendation(q);

        return QueueDetail.builder()
            .id(q.getId()).name(q.getName()).location(q.getLocation())
            .description(q.getDescription()).activeCounters(q.getActiveCounters())
            .status(q.getStatus()).currentToken(q.getCurrentToken())
            .waitingCount((int) waiting)
            .estimatedWaitMinutes(round(pred.estimatedWaitMinutes()))
            .predictedServiceSeconds(round(pred.predictedServiceSeconds()))
            .bestTime(bestTime)
            .createdAt(q.getCreatedAt())
            .build();
    }

    @Transactional
    public TokenStatus joinQueue(Long queueId, String userEmail) {
        Queue q = findQueue(queueId);

        if (q.getStatus() != QueueStatus.OPEN) {
            throw new AppException("Queue is not accepting new entries right now", HttpStatus.BAD_REQUEST);
        }

        User user = userRepo.findByEmail(userEmail)
            .orElseThrow(() -> new AppException("User not found", HttpStatus.NOT_FOUND));

        // Prevent duplicate active entries
        boolean alreadyJoined = entryRepo.existsByQueueIdAndUserIdAndStatus(queueId, user.getId(), EntryStatus.WAITING);
        if (alreadyJoined) {
            throw new AppException("You are already in this queue", HttpStatus.CONFLICT);
        }

        // Generate next token
        int token = q.getLastTokenIssued() + 1;
        q.setLastTokenIssued(token);
        queueRepo.save(q);

        QueueEntry entry = QueueEntry.builder()
            .queue(q).user(user).tokenNumber(token)
            .status(EntryStatus.WAITING)
            .build();
        entryRepo.save(entry);

        // Calculate position and prediction
        long waiting = entryRepo.countByQueueIdAndStatus(queueId, EntryStatus.WAITING);
        int peopleAhead = (int) (waiting - 1); // This user is now counted
        PredictionService.PredictionResult pred = predictionService.predict(q, peopleAhead);

        // Notify via WebSocket
        broadcastQueueUpdate(q, EventType.USER_JOINED);

        log.info("User {} joined queue {} with token {}", userEmail, queueId, token);

        return buildTokenStatus(entry, peopleAhead, pred, null);
    }

    public TokenStatus getTokenStatus(Long entryId, String userEmail) {
        QueueEntry entry = findEntry(entryId);
        validateEntryOwner(entry, userEmail);

        Queue q = entry.getQueue();
        int peopleAhead = calculatePeopleAhead(entry);
        PredictionService.PredictionResult pred = predictionService.predict(q, peopleAhead);

        // Get AI insight if user is still waiting
        String aiInsight = null;
        if (entry.getStatus() == EntryStatus.WAITING || entry.getStatus() == EntryStatus.CALLED) {
            AiInsightResponse insight = aiInsightService.generateInsight(
                q.getId(), pred.estimatedWaitMinutes(), q.getName());
            aiInsight = insight.getInsight();
        }

        return buildTokenStatus(entry, peopleAhead, pred, aiInsight);
    }

    public BestTimeRecommendation getBestTime(Long queueId) {
        Queue q = findQueue(queueId);
        return bestTimeService.getBestTimeRecommendation(q);
    }

    public AiInsightResponse getInsights(Long queueId) {
        Queue q = findQueue(queueId);
        long waiting = entryRepo.countByQueueIdAndStatus(queueId, EntryStatus.WAITING);
        PredictionService.PredictionResult pred = predictionService.predict(q, (int) waiting);
        return aiInsightService.generateInsight(queueId, pred.estimatedWaitMinutes(), q.getName());
    }

    // ─── Admin APIs ───────────────────────────────────────────────────────────

    @Transactional
    public QueueSummary createQueue(QueueRequest.Create req) {
        Queue q = Queue.builder()
            .name(req.getName()).location(req.getLocation())
            .description(req.getDescription())
            .activeCounters(req.getActiveCounters())
            .status(QueueStatus.OPEN)
            .build();
        queueRepo.save(q);
        log.info("Queue created: {}", q.getName());
        return toSummary(q);
    }

    @Transactional
    public QueueSummary updateQueue(Long queueId, QueueRequest.Update req) {
        Queue q = findQueue(queueId);
        if (req.getName() != null) q.setName(req.getName());
        if (req.getLocation() != null) q.setLocation(req.getLocation());
        if (req.getDescription() != null) q.setDescription(req.getDescription());
        if (req.getActiveCounters() != null) q.setActiveCounters(req.getActiveCounters());
        if (req.getStatus() != null) q.setStatus(req.getStatus());
        queueRepo.save(q);
        broadcastQueueUpdate(q, EventType.COUNTERS_CHANGED);
        return toSummary(q);
    }

    @Transactional
    public void pauseQueue(Long queueId) {
        Queue q = findQueue(queueId);
        q.setStatus(QueueStatus.PAUSED);
        queueRepo.save(q);
        broadcastQueueUpdate(q, EventType.QUEUE_STATUS_CHANGED);
    }

    @Transactional
    public void resumeQueue(Long queueId) {
        Queue q = findQueue(queueId);
        q.setStatus(QueueStatus.OPEN);
        queueRepo.save(q);
        broadcastQueueUpdate(q, EventType.QUEUE_STATUS_CHANGED);
    }

    @Transactional
    public TokenStatus callNext(Long queueId) {
        Queue q = findQueue(queueId);
        QueueEntry next = entryRepo.findNextWaiting(queueId)
            .orElseThrow(() -> new AppException("No one waiting in this queue", HttpStatus.NOT_FOUND));

        next.setStatus(EntryStatus.CALLED);
        next.setCalledAt(LocalDateTime.now());
        q.setCurrentToken(next.getTokenNumber());
        entryRepo.save(next);
        queueRepo.save(q);

        // Notify the specific user their turn is here
        notifyUser(next, q, "🔔 Your turn! Please proceed to the counter. Token #" + next.getTokenNumber());
        broadcastQueueUpdate(q, EventType.TOKEN_CALLED);

        return buildTokenStatus(next, 0, predictionService.predict(q, 0), null);
    }

    @Transactional
    public void startService(Long entryId) {
        QueueEntry entry = findEntry(entryId);
        entry.setStatus(EntryStatus.IN_SERVICE);
        entry.setStartedAt(LocalDateTime.now());
        entryRepo.save(entry);

        broadcastQueueUpdate(entry.getQueue(), EventType.TOKEN_STARTED);
        recalculateAndBroadcastAll(entry.getQueue());
    }

    @Transactional
    public void completeService(Long entryId) {
        QueueEntry entry = findEntry(entryId);
        entry.setStatus(EntryStatus.COMPLETED);
        entry.setCompletedAt(LocalDateTime.now());
        entryRepo.save(entry);

        // Update rolling metrics for future predictions
        predictionService.updateMetricsOnCompletion(entry.getQueue(), entry);

        broadcastQueueUpdate(entry.getQueue(), EventType.TOKEN_COMPLETED);
        recalculateAndBroadcastAll(entry.getQueue());
    }

    @Transactional
    public void skipEntry(Long entryId) {
        QueueEntry entry = findEntry(entryId);
        entry.setStatus(EntryStatus.SKIPPED);
        entry.setSkippedAt(LocalDateTime.now());
        entryRepo.save(entry);

        broadcastQueueUpdate(entry.getQueue(), EventType.TOKEN_SKIPPED);
        recalculateAndBroadcastAll(entry.getQueue());
    }

    public AdminQueueDashboard getAdminDashboard(Long queueId) {
        Queue q = findQueue(queueId);
        long waiting = entryRepo.countByQueueIdAndStatus(queueId, EntryStatus.WAITING);
        PredictionService.PredictionResult pred = predictionService.predict(q, (int) waiting);

        List<EntryDetail> waitingList = entryRepo
            .findByQueueIdAndStatusInOrderByJoinedAtAsc(queueId, List.of(EntryStatus.WAITING, EntryStatus.CALLED))
            .stream().map(this::toEntryDetail).collect(Collectors.toList());

        List<EntryDetail> recentCompleted = entryRepo
            .findRecentCompleted(queueId, 10)
            .stream().map(this::toEntryDetail).collect(Collectors.toList());

        DailyStats stats = computeDailyStats(queueId);

        return AdminQueueDashboard.builder()
            .queueId(q.getId()).queueName(q.getName()).status(q.getStatus())
            .activeCounters(q.getActiveCounters()).currentToken(q.getCurrentToken())
            .waitingCount((int) waiting)
            .estimatedWaitMinutes(round(pred.estimatedWaitMinutes()))
            .waitingList(waitingList).recentCompleted(recentCompleted)
            .todayStats(stats)
            .build();
    }

    // ─── Private helpers ──────────────────────────────────────────────────────

    private void broadcastQueueUpdate(Queue q, EventType type) {
        long waiting = entryRepo.countByQueueIdAndStatus(q.getId(), EntryStatus.WAITING);
        PredictionService.PredictionResult pred = predictionService.predict(q, (int) waiting);
        wsPublisher.broadcastQueueUpdate(q, (int) waiting, pred.estimatedWaitMinutes(), type);
    }

    /** After any queue mutation, recalculate and push updates to all waiting users */
    private void recalculateAndBroadcastAll(Queue q) {
        List<QueueEntry> waitingEntries = entryRepo
            .findByQueueIdAndStatusOrderByJoinedAtAsc(q.getId(), EntryStatus.WAITING);

        for (int i = 0; i < waitingEntries.size(); i++) {
            QueueEntry entry = waitingEntries.get(i);
            int ahead = i;
            PredictionService.PredictionResult pred = predictionService.predict(q, ahead);

            // "Your turn is near" alert when 2 people ahead
            String msg = ahead <= 2 ? "⚡ Your turn is approaching! Get ready." : null;

            wsPublisher.sendUserTokenUpdate(
                entry.getUser().getEmail(), entry, ahead,
                pred.estimatedWaitMinutes(), pred.expectedTurnTime(),
                pred.suggestedArrivalTime(), EventType.WAIT_TIME_UPDATED, msg
            );
        }
        broadcastQueueUpdate(q, EventType.WAIT_TIME_UPDATED);
    }

    private void notifyUser(QueueEntry entry, Queue q, String message) {
        Notification n = Notification.builder()
            .user(entry.getUser()).queueEntry(entry)
            .type("TOKEN_CALLED").message(message).build();
        notificationRepo.save(n);

        PredictionService.PredictionResult pred = predictionService.predict(q, 0);
        wsPublisher.sendUserTokenUpdate(
            entry.getUser().getEmail(), entry, 0,
            0, pred.expectedTurnTime(), pred.suggestedArrivalTime(),
            EventType.TOKEN_CALLED, message
        );
    }

    private int calculatePeopleAhead(QueueEntry entry) {
        List<QueueEntry> waiting = entryRepo
            .findByQueueIdAndStatusOrderByJoinedAtAsc(entry.getQueue().getId(), EntryStatus.WAITING);
        for (int i = 0; i < waiting.size(); i++) {
            if (waiting.get(i).getId().equals(entry.getId())) return i;
        }
        return 0;
    }

    private TokenStatus buildTokenStatus(QueueEntry entry, int peopleAhead,
                                          PredictionService.PredictionResult pred, String aiInsight) {
        return TokenStatus.builder()
            .entryId(entry.getId())
            .tokenNumber(entry.getTokenNumber())
            .status(entry.getStatus())
            .queueId(entry.getQueue().getId())
            .queueName(entry.getQueue().getName())
            .peopleAhead(peopleAhead)
            .estimatedWaitMinutes(round(pred.estimatedWaitMinutes()))
            .expectedTurnTime(pred.expectedTurnTime())
            .suggestedArrivalTime(pred.suggestedArrivalTime())
            .joinedAt(entry.getJoinedAt())
            .aiInsight(aiInsight)
            .build();
    }

    private DailyStats computeDailyStats(Long queueId) {
        LocalDateTime startOfDay = LocalDateTime.now().toLocalDate().atStartOfDay();
        List<QueueEntry> completed = entryRepo.findCompletedSince(queueId, startOfDay);

        double avgService = completed.stream()
            .mapToLong(e -> e.getServiceDurationSeconds() != null ? e.getServiceDurationSeconds() : 0)
            .filter(d -> d > 0).average().orElse(0);

        long skipped = entryRepo.countByQueueIdAndStatus(queueId, EntryStatus.SKIPPED);

        return DailyStats.builder()
            .totalServed(completed.size())
            .totalSkipped((int) skipped)
            .averageServiceSeconds(round(avgService))
            .averageWaitSeconds(0) // could be enriched
            .build();
    }

    private QueueSummary toSummary(Queue q) {
        long waiting = entryRepo.countByQueueIdAndStatus(q.getId(), EntryStatus.WAITING);
        PredictionService.PredictionResult pred = predictionService.predict(q, (int) waiting);
        return QueueSummary.builder()
            .id(q.getId()).name(q.getName()).location(q.getLocation())
            .description(q.getDescription()).activeCounters(q.getActiveCounters())
            .status(q.getStatus()).currentToken(q.getCurrentToken())
            .waitingCount((int) waiting)
            .estimatedWaitMinutes(round(pred.estimatedWaitMinutes()))
            .createdAt(q.getCreatedAt())
            .build();
    }

    private EntryDetail toEntryDetail(QueueEntry e) {
        return EntryDetail.builder()
            .id(e.getId()).tokenNumber(e.getTokenNumber())
            .userName(e.getUser().getName()).userEmail(e.getUser().getEmail())
            .status(e.getStatus()).joinedAt(e.getJoinedAt())
            .calledAt(e.getCalledAt()).startedAt(e.getStartedAt())
            .completedAt(e.getCompletedAt())
            .serviceDurationSeconds(e.getServiceDurationSeconds())
            .build();
    }

    private Queue findQueue(Long id) {
        return queueRepo.findById(id)
            .orElseThrow(() -> new AppException("Queue not found", HttpStatus.NOT_FOUND));
    }

    private QueueEntry findEntry(Long id) {
        return entryRepo.findById(id)
            .orElseThrow(() -> new AppException("Queue entry not found", HttpStatus.NOT_FOUND));
    }

    private void validateEntryOwner(QueueEntry entry, String email) {
        if (!entry.getUser().getEmail().equals(email)) {
            throw new AppException("Access denied", HttpStatus.FORBIDDEN);
        }
    }

    private double round(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
