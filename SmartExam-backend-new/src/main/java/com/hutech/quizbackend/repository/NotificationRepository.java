package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.Notification;
import com.hutech.quizbackend.entity.UserNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    // Tìm thông báo của 1 user, sắp xếp mới nhất lên đầu
    List<Notification> findAllByOrderByIdDesc();
}
