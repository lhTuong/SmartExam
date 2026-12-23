package com.hutech.quizbackend.service;

import com.hutech.quizbackend.model.request.NotificationRequestDTO;
import com.hutech.quizbackend.model.response.NotificationResponseDTO;

import java.util.List;

public interface INotificationService {
    void sendNotification(NotificationRequestDTO request);

    List<NotificationResponseDTO> getUserNotifications(Long userId);

    void markAsRead(Long userNotificationId);

    List<com.hutech.quizbackend.entity.Notification> getAllNotificationsForAdmin();
}
