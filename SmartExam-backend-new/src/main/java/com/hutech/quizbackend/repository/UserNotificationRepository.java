package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.UserNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserNotificationRepository extends JpaRepository<UserNotification, Long> {
    // Tìm thông báo của 1 user, sắp xếp mới nhất lên đầu
    List<UserNotification> findByUserIdOrderByIdDesc(Long userId);
}
