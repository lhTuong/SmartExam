package com.hutech.quizbackend.converter;

import com.hutech.quizbackend.entity.ResultDetail;
import com.hutech.quizbackend.model.response.ResultDetailResponseDTO;
import org.springframework.stereotype.Component;

@Component
public class ResultDetailConverter {

    public ResultDetailResponseDTO toResultDetailResponseDTO(ResultDetail entity) {
        if (entity == null) return null;

        ResultDetailResponseDTO dto = new ResultDetailResponseDTO();

        // Lấy thông tin từ Question lồng bên trong
        if (entity.getQuestion() != null) {
            dto.setQuestionId(entity.getQuestion().getId());
            dto.setQuestionContent(entity.getQuestion().getQuestion());
            dto.setOptions(entity.getQuestion().getOptions());
            dto.setCorrectAnswer(entity.getQuestion().getAnswer());
        }

        // Lấy thông tin từ chính ResultDetail
        dto.setSelectedAnswerContent(entity.getSelectedAnswerContent());
        dto.setIsCorrect(entity.getIsCorrect());

        return dto;
    }
}