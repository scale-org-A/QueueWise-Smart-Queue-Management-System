package com.queuewise.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Stores aggregated service time metrics per (queue, day_of_week, hour_slot).
 * Used for time-slot predictions and best-time recommendations.
 */
@Entity
@Table(name = "service_metrics",
       uniqueConstraints = @UniqueConstraint(columnNames = {"queue_id", "day_of_week", "hour_slot"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ServiceMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "queue_id", nullable = false)
    private Queue queue;

    /** 1 = Monday ... 7 = Sunday (ISO standard) */
    @Column(name = "day_of_week", nullable = false)
    private int dayOfWeek;

    /** 0-23 representing the hour of the day */
    @Column(name = "hour_slot", nullable = false)
    private int hourSlot;

    /** Rolling average service duration in seconds */
    @Column(name = "average_service_time")
    private double averageServiceTime = 180.0;

    /** Rolling average wait time in seconds */
    @Column(name = "average_wait_time")
    private double averageWaitTime = 0.0;

    /** Number of data points used in rolling average */
    @Column(name = "sample_count")
    private int sampleCount = 0;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
