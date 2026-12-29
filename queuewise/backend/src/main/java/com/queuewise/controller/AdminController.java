package com.queuewise.controller;

import com.queuewise.dto.request.QueueRequest;
import com.queuewise.dto.response.ApiResponse.*;
import com.queuewise.service.QueueService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final QueueService queueService;

    /** POST /admin/queues — create queue */
    @PostMapping("/queues")
    public ResponseEntity<QueueSummary> createQueue(@Valid @RequestBody QueueRequest.Create req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(queueService.createQueue(req));
    }

    /** PATCH /admin/queues/{id} — update queue */
    @PatchMapping("/queues/{id}")
    public ResponseEntity<QueueSummary> updateQueue(@PathVariable Long id,
                                                     @RequestBody QueueRequest.Update req) {
        return ResponseEntity.ok(queueService.updateQueue(id, req));
    }

    /** PATCH /admin/queues/{id}/pause */
    @PatchMapping("/queues/{id}/pause")
    public ResponseEntity<MessageResponse> pause(@PathVariable Long id) {
        queueService.pauseQueue(id);
        return ResponseEntity.ok(new MessageResponse("Queue paused", true));
    }

    /** PATCH /admin/queues/{id}/resume */
    @PatchMapping("/queues/{id}/resume")
    public ResponseEntity<MessageResponse> resume(@PathVariable Long id) {
        queueService.resumeQueue(id);
        return ResponseEntity.ok(new MessageResponse("Queue resumed", true));
    }

    /** PATCH /admin/queues/{id}/call-next — call next token */
    @PatchMapping("/queues/{id}/call-next")
    public ResponseEntity<TokenStatus> callNext(@PathVariable Long id) {
        return ResponseEntity.ok(queueService.callNext(id));
    }

    /** PATCH /admin/queue-entries/{id}/start — mark service started */
    @PatchMapping("/queue-entries/{id}/start")
    public ResponseEntity<MessageResponse> startService(@PathVariable Long id) {
        queueService.startService(id);
        return ResponseEntity.ok(new MessageResponse("Service started", true));
    }

    /** PATCH /admin/queue-entries/{id}/complete — mark service complete */
    @PatchMapping("/queue-entries/{id}/complete")
    public ResponseEntity<MessageResponse> completeService(@PathVariable Long id) {
        queueService.completeService(id);
        return ResponseEntity.ok(new MessageResponse("Service completed", true));
    }

    /** PATCH /admin/queue-entries/{id}/skip — skip this entry */
    @PatchMapping("/queue-entries/{id}/skip")
    public ResponseEntity<MessageResponse> skip(@PathVariable Long id) {
        queueService.skipEntry(id);
        return ResponseEntity.ok(new MessageResponse("Entry skipped", true));
    }

    /** GET /admin/queues/{id}/dashboard */
    @GetMapping("/queues/{id}/dashboard")
    public ResponseEntity<AdminQueueDashboard> dashboard(@PathVariable Long id) {
        return ResponseEntity.ok(queueService.getAdminDashboard(id));
    }
}
