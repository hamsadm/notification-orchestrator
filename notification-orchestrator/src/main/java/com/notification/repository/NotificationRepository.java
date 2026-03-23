package com.notification.repository;

import com.notification.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByStatus(Notification.NotificationStatus status);

    List<Notification> findByChannel(Notification.NotificationChannel channel);

    List<Notification> findByStatusOrderByPriorityDescCreatedAtAsc(Notification.NotificationStatus status);

    @Query("SELECT n FROM Notification n WHERE n.status = 'SCHEDULED' AND n.scheduledAt <= :now")
    List<Notification> findDueScheduledNotifications(@Param("now") LocalDateTime now);

    @Query("SELECT n FROM Notification n WHERE n.status = 'RETRYING' AND n.nextRetryAt <= :now")
    List<Notification> findDueRetryNotifications(@Param("now") LocalDateTime now);

    @Query("SELECT n FROM Notification n WHERE n.status = 'PENDING' AND n.createdAt <= :before")
    List<Notification> findPendingBefore(@Param("before") LocalDateTime before);

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.status = :status")
    long countByStatus(@Param("status") Notification.NotificationStatus status);

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.channel = :channel")
    long countByChannel(@Param("channel") Notification.NotificationChannel channel);

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.createdAt >= :startOfDay")
    long countTodayNotifications(@Param("startOfDay") LocalDateTime startOfDay);

    List<Notification> findTop20ByOrderByIdAsc();

    @Query("SELECT n FROM Notification n WHERE n.status IN ('PENDING', 'QUEUED') ORDER BY n.priority DESC, n.createdAt ASC")
    List<Notification> findPendingQueuedNotifications();
}
