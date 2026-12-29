package com.queuewise.repository;

import com.queuewise.model.QueueEntry;
import com.queuewise.model.QueueEntry.EntryStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface QueueEntryRepository extends JpaRepository<QueueEntry, Long> {

    /** All active (waiting) entries in a queue, ordered by join time */
    List<QueueEntry> findByQueueIdAndStatusOrderByJoinedAtAsc(Long queueId, EntryStatus status);

    /** Count of people actively waiting in a queue */
    long countByQueueIdAndStatus(Long queueId, EntryStatus status);

    /** Find a user's current active entry in a specific queue */
    Optional<QueueEntry> findByQueueIdAndUserIdAndStatusIn(Long queueId, Long userId, List<EntryStatus> statuses);

    /** Check if user has any active entry in queue */
    boolean existsByQueueIdAndUserIdAndStatus(Long queueId, Long userId, EntryStatus status);

    /** Get last N completed entries for recent average calculation */
    @Query("""
        SELECT e FROM QueueEntry e
        WHERE e.queue.id = :queueId
          AND e.status = 'COMPLETED'
          AND e.startedAt IS NOT NULL
          AND e.completedAt IS NOT NULL
        ORDER BY e.completedAt DESC
        LIMIT :n
        """)
    List<QueueEntry> findRecentCompleted(@Param("queueId") Long queueId, @Param("n") int n);

    /** Get completed entries within a time window for time-slot analysis */
    @Query("""
        SELECT e FROM QueueEntry e
        WHERE e.queue.id = :queueId
          AND e.status = 'COMPLETED'
          AND e.startedAt IS NOT NULL
          AND e.completedAt IS NOT NULL
          AND e.startedAt >= :since
        ORDER BY e.startedAt DESC
        """)
    List<QueueEntry> findCompletedSince(@Param("queueId") Long queueId, @Param("since") LocalDateTime since);

    /** Entries by status for admin dashboard */
    List<QueueEntry> findByQueueIdAndStatusInOrderByJoinedAtAsc(Long queueId, List<EntryStatus> statuses);

    /** User's own entries across all queues */
    List<QueueEntry> findByUserIdOrderByJoinedAtDesc(Long userId);

    /** Next token to call (lowest token number in WAITING state) */
    @Query("""
        SELECT e FROM QueueEntry e
        WHERE e.queue.id = :queueId
          AND e.status = 'WAITING'
        ORDER BY e.tokenNumber ASC
        LIMIT 1
        """)
    Optional<QueueEntry> findNextWaiting(@Param("queueId") Long queueId);
}
