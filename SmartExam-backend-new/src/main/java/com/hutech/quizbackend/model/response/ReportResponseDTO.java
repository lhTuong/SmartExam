package com.hutech.quizbackend.model.response;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class ReportResponseDTO {
    private Long reportId;
    private String reportType; // "BỘ ĐỀ" hoặc "ĐỀ THI TÙY CHỈNH"
    private Long targetId; // ID của bộ đề hoặc đề thi
    private String targetTitle; // Tên bộ đề / Đề thi
    private Long targetCreatorId; // ID người public
    private String targetCreatorName; // Tên người public bộ đề
    private String targetCreatorEmail; // Email người public
    private String reporterName; // Tên người báo cáo
    private String reporterEmail;
    private String description; // Nội dung sự cố
    private String status;
    private LocalDateTime createdAt;
}