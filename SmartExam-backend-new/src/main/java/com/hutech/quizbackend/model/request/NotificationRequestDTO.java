package com.hutech.quizbackend.model.request;

import lombok.Data;
import java.util.List;

@Data
public class NotificationRequestDTO {
    private String title;
    private String message;
    private List<Long> userIds; // Danh sách ID các User sẽ nhận thông báo
}