package com.queuewise.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "queue_entries")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class QueueEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "queue_id", nullable = false)
    private Queue queue;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "token_number", nullable = false)
    private int tokenNumber;

    @CreationTimestamp
    @Column(name = "joined_at", updatable = false)
    private LocalDateTime joinedAt;

    @Column(name = "called_at")
    private LocalDateTime calledAt;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "skipped_at")
    private LocalDateTime skippedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private EntryStatus status = EntryStatus.WAITING;

    public enum EntryStatus {
        WAITING, CALLED, IN_SERVICE, COMPLETED, SKIPPED, MISSED
    }

    /**
     * Calculate actual service duration in seconds (start → complete).
     * Returns null if service hasn't completed.
     */
    public Long getServiceDurationSeconds() {
        if (startedAt != null && completedAt != null) {
            return java.time.Duration.between(startedAt, completedAt).getSeconds();
        }
        return null;
    }
}
