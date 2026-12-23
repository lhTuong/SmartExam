package com.hutech.quizbackend.model.response;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class NotificationResponseDTO {
    private Long id; // ID của bảng user_notifications (để mốt làm tính năng Đánh dấu đã đọc)
    private String title;
    private String message;
    private Boolean isRead;
    private LocalDateTime createdAt;
}