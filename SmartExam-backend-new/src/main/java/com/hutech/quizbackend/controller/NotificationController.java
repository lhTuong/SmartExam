package com.hutech.quizbackend.controller;

import com.hutech.quizbackend.model.request.NotificationRequestDTO;
import com.hutech.quizbackend.service.Impl.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    // 1. API ADMIN: Gửi thông báo
    @PostMapping("/send")
    public ResponseEntity<?> sendNotification(@RequestBody NotificationRequestDTO request) {
        try {
            notificationService.sendNotification(request);
            return ResponseEntity.ok(Map.of("message", "Đã gửi thông báo thành công tới " + request.getUserIds().size() + " người dùng!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 2. API USER: Lấy danh sách thông báo của mình
    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getUserNotifications(@PathVariable Long userId) {
        try {
            return ResponseEntity.ok(notificationService.getUserNotifications(userId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 3. API USER: Đánh dấu đã đọc (Sử dụng khi user bấm vào hình cái chuông)
    @PatchMapping("/{userNotificationId}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Long userNotificationId) {
        try {
            notificationService.markAsRead(userNotificationId);
            return ResponseEntity.ok(Map.of("message", "Đã đánh dấu đọc!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 4. API ADMIN: Lấy danh sách lịch sử thông báo đã gửi
    @GetMapping("/admin")
    public ResponseEntity<?> getAllForAdmin() {
        try {
            return ResponseEntity.ok(notificationService.getAllNotificationsForAdmin());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}