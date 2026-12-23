package com.hutech.quizbackend.model.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class SystemReportResponseDTO {
    private Long id;
    private Long reporterId;
    private String reporterName;
    private String reporterEmail;
    private String description;
    private String status;
    private LocalDateTime createdAt;
}