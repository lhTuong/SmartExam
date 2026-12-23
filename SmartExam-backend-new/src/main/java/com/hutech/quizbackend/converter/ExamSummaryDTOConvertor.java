package com.hutech.quizbackend.converter;

import com.hutech.quizbackend.entity.Exam;
import com.hutech.quizbackend.model.dto.ExamSummaryDTO;
import org.springframework.stereotype.Component;

import java.time.format.DateTimeFormatter;

@Component
public class ExamSummaryDTOConvertor {

    public ExamSummaryDTO toExamSummaryDTO(Exam exam){

        ExamSummaryDTO examSummaryDTO = new ExamSummaryDTO();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

        examSummaryDTO.setId(exam.getId());
        examSummaryDTO.setTitle(exam.getTitle());
        examSummaryDTO.setTotalQuestions(exam.getTotalQuestions());
        examSummaryDTO.setStatus(exam.getStatus());
        examSummaryDTO.setCreatedAt(exam.getCreatedAt().format(formatter));
        examSummaryDTO.setCategoryName(exam.getCategory().getName());
        examSummaryDTO.setLikes(exam.getUserEntities() != null ? exam.getUserEntities().size() : 0);

        return examSummaryDTO;
    }
}
