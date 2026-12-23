package com.hutech.quizbackend.converter;

import com.hutech.quizbackend.entity.CustomExam;
import com.hutech.quizbackend.entity.Exam;
import com.hutech.quizbackend.model.dto.CustomExamSummaryDTO;
import com.hutech.quizbackend.model.response.CustomExamResponseDTO;
import org.springframework.stereotype.Component;

import java.time.format.DateTimeFormatter;

@Component
public class CustomExamSummaryDTOCoverter {

    public CustomExamSummaryDTO toCustomExamSummaryDTO(CustomExam entity) {

        CustomExamSummaryDTO dto = new CustomExamSummaryDTO();

        Exam exam = entity.getOriginExam();

        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

        dto.setId(entity.getId());
        dto.setTitle(entity.getTitle());
        dto.setTimeLimit(entity.getTimeLimit());
        dto.setQuestionCount(entity.getQuestionCount());
        if (exam.getUser() != null) {
            dto.setUserId(exam.getUser().getId());
            dto.setUserName(exam.getUser().getName());
        }
        dto.setStatus(entity.getStatus());
        if (exam.getQuestions() != null) {
            dto.setOriginQuestionCount(exam.getQuestions().size());
        } else {
            dto.setOriginQuestionCount(0);
        }
        if (entity.getCreatedAt() != null) {
            dto.setCreatedAt(entity.getCreatedAt().format(formatter));
        }
        if (exam.getCategory() != null) {
            dto.setCategoryName(exam.getCategory().getName());
        } else {
            dto.setCategoryName("Chung");
        }
        dto.setLikes(entity.getUserEntities() != null ? entity.getUserEntities().size() : 0);
        return dto;
    }
}
