package com.hutech.quizbackend.model.request;

import lombok.Data;

@Data
public class ReportRequestDTO {
    private Long userId; // ID của người báo cáo
    private String description; // Nội dung sự cố
}