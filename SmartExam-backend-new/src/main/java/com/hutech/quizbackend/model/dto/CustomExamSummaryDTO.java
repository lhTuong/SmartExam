package com.hutech.quizbackend.model.dto;

import lombok.Data;

@Data
public class CustomExamSummaryDTO {
    private Long id;
    private Long userId;
    private String userName;
    private String title;
    private Integer timeLimit;
    private Integer questionCount;
    private String createdAt;
    private String status;
    private Integer originQuestionCount;
    private String categoryName;
    private Integer likes;
}
