package com.hutech.quizbackend.service.Impl;

import com.hutech.quizbackend.entity.*;
import com.hutech.quizbackend.model.response.NotificationResponseDTO;
import com.hutech.quizbackend.model.request.NotificationRequestDTO;
import com.hutech.quizbackend.repository.*;
import com.hutech.quizbackend.service.INotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class NotificationService implements INotificationService {

    @Autowired private NotificationRepository notificationRepo;
    @Autowired private UserNotificationRepository userNotificationRepo;
    @Autowired private UserRepository userRepository;

    // 1. Dành cho Admin: Lưu thông báo và gửi cho danh sách User
    @Transactional
    public void sendNotification(NotificationRequestDTO request) {
        List<Long> targetUserIds = request.getUserIds();
        
        // Nếu Frontend gửi mảng rỗng (hoặc null), hiểu là gửi cho TẤT CẢ mọi người
        if (targetUserIds == null || targetUserIds.isEmpty()) {
            targetUserIds = userRepository.findAll().stream()
                    .map(User::getId)
                    .collect(Collectors.toList());
        }

        if (targetUserIds.isEmpty()) {
            throw new RuntimeException("Không có người dùng nào trong hệ thống để gửi thông báo!");
        }

        // Tạo nội dung thông báo
        Notification notification = new Notification();
        notification.setTitle(request.getTitle());
        notification.setMessage(request.getMessage());
        Notification savedNotification = notificationRepo.save(notification);

        // Map thông báo đó cho từng User
        for (Long userId : targetUserIds) {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy User với ID: " + userId));

            UserNotification un = new UserNotification();
            un.setUser(user);
            un.setNotification(savedNotification);
            un.setIsRead(false);
            userNotificationRepo.save(un);
        }

        // Cập nhật lại request để Controller có thể hiển thị số lượng chính xác
        request.setUserIds(targetUserIds);
    }

    // 2. Dành cho User: Lấy danh sách thông báo của mình
    public List<NotificationResponseDTO> getUserNotifications(Long userId) {
        return userNotificationRepo.findByUserIdOrderByIdDesc(userId).stream()
                .map(un -> {
                    NotificationResponseDTO dto = new NotificationResponseDTO();
                    dto.setId(un.getId()); // ID của UserNotification
                    dto.setTitle(un.getNotification().getTitle());
                    dto.setMessage(un.getNotification().getMessage());
                    dto.setIsRead(un.getIsRead());
                    dto.setCreatedAt(un.getNotification().getCreatedAt());
                    return dto;
                })
                .collect(Collectors.toList());
    }

    // 🌟 Bonus: Dành cho User: Đánh dấu đã đọc
    @Transactional
    public void markAsRead(Long userNotificationId) {
        UserNotification un = userNotificationRepo.findById(userNotificationId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thông báo!"));
        un.setIsRead(true);
        userNotificationRepo.save(un);
    }

    // 4. Dành cho Admin: Lấy danh sách lịch sử thông báo đã gửi
    public List<Notification> getAllNotificationsForAdmin() {
        return notificationRepo.findAllByOrderByIdDesc();
    }
}