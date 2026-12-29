package com.queuewise.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "queues")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Queue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 300)
    private String location;

    @Column(length = 500)
    private String description;

    @Column(name = "active_counters", nullable = false)
    private int activeCounters = 1;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private QueueStatus status = QueueStatus.OPEN;

    @Column(name = "current_token")
    private int currentToken = 0;

    @Column(name = "last_token_issued")
    private int lastTokenIssued = 0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "queue", fetch = FetchType.LAZY)
    private List<QueueEntry> entries;

    public enum QueueStatus {
        OPEN, CLOSED, PAUSED
    }
}
