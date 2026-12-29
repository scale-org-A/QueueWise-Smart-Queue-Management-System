package com.queuewise.repository;

import com.queuewise.model.ServiceMetric;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ServiceMetricRepository extends JpaRepository<ServiceMetric, Long> {

    Optional<ServiceMetric> findByQueueIdAndDayOfWeekAndHourSlot(Long queueId, int dayOfWeek, int hourSlot);

    /** Get all metrics for a queue (used for best-time analysis) */
    List<ServiceMetric> findByQueueIdAndDayOfWeek(Long queueId, int dayOfWeek);
}
