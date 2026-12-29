package com.queuewise.repository;

import com.queuewise.model.Queue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QueueRepository extends JpaRepository<Queue, Long> {
    List<Queue> findByStatusNot(Queue.QueueStatus status);
    List<Queue> findByStatus(Queue.QueueStatus status);
}
