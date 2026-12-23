package com.hutech.quizbackend.service;

import com.hutech.quizbackend.model.dto.CustomExamSummaryDTO;
import com.hutech.quizbackend.model.dto.CustomExamTakeDTO;
import com.hutech.quizbackend.model.request.CustomExamRequestDTO;
import com.hutech.quizbackend.model.response.CustomExamResponseDTO;
import com.hutech.quizbackend.model.dto.CustomExamResultDTO;
import com.hutech.quizbackend.model.request.SubmitCustomExamRequestDTO;
import com.hutech.quizbackend.model.response.ResultDetailResponseDTO;

import java.util.List;

public interface ICustomExamService {

    CustomExamResponseDTO createCustomExam(CustomExamRequestDTO request);

    CustomExamResultDTO submitCustomExam(SubmitCustomExamRequestDTO request);

    CustomExamTakeDTO getCustomExamForTake(Long customExamId);

    void softDeleteCustomExams(List<Long> ids);

    byte[] exportCustomExamToWord(Long customExamId);

    List<CustomExamSummaryDTO> getUserCustomExams(Long userId);

    List<ResultDetailResponseDTO> getResultDetails(Long resultId);

    void updateCustomExamStatus(Long customExamId, String status);

    List<CustomExamSummaryDTO> getPublicCustomExams();

    void updateCustomExamTitle(Long id, String newTitle);

    void customizeExistingExam(Long id, int newTimeLimit, int newQuestionCount);

    String toggleFavoriteCustomExam(Long userId, Long customExamId);

    List<CustomExamSummaryDTO> getFavoriteCustomExamsByUser(Long userId);

    List<CustomExamSummaryDTO> getCustomExamsByCategory(Long categoryId);
}
