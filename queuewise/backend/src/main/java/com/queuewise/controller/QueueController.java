package com.queuewise.controller;

import com.queuewise.dto.response.ApiResponse.*;
import com.queuewise.service.QueueService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/queues")
@RequiredArgsConstructor
public class QueueController {

    private final QueueService queueService;

    /** GET /queues — list all open queues */
    @GetMapping
    public ResponseEntity<List<QueueSummary>> listQueues() {
        return ResponseEntity.ok(queueService.listQueues());
    }

    /** GET /queues/{id} — queue detail with predictions */
    @GetMapping("/{id}")
    public ResponseEntity<QueueDetail> getQueue(@PathVariable Long id) {
        return ResponseEntity.ok(queueService.getQueueDetail(id));
    }

    /** POST /queues/{id}/join — join this queue */
    @PostMapping("/{id}/join")
    public ResponseEntity<TokenStatus> join(@PathVariable Long id,
                                             @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(queueService.joinQueue(id, user.getUsername()));
    }

    /** GET /queue-entries/{id}/status — get token status */
    @GetMapping("/entries/{entryId}/status")
    public ResponseEntity<TokenStatus> tokenStatus(@PathVariable Long entryId,
                                                    @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(queueService.getTokenStatus(entryId, user.getUsername()));
    }

    /** GET /queues/{id}/best-time — best time to join recommendation */
    @GetMapping("/{id}/best-time")
    public ResponseEntity<BestTimeRecommendation> bestTime(@PathVariable Long id) {
        return ResponseEntity.ok(queueService.getBestTime(id));
    }

    /** GET /queues/{id}/insights — AI queue insight */
    @GetMapping("/{id}/insights")
    public ResponseEntity<AiInsightResponse> insights(@PathVariable Long id) {
        return ResponseEntity.ok(queueService.getInsights(id));
    }
}
