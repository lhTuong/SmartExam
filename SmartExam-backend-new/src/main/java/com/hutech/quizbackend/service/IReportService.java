package com.hutech.quizbackend.service;

import com.hutech.quizbackend.model.dto.SystemReportResponseDTO;
import com.hutech.quizbackend.model.request.ReportRequestDTO;
import com.hutech.quizbackend.model.response.ReportResponseDTO;

import java.util.List;

public interface IReportService {

    void createExamReport(Long examId, ReportRequestDTO request);

    void createCustomExamReport(Long customExamId, ReportRequestDTO request);

    List<ReportResponseDTO> getAllReportsForAdmin();

    void createSystemReport(ReportRequestDTO request);

    List<SystemReportResponseDTO> getAllSystemReportsForAdmin();
    
    void updateReportStatus(String type, Long id, String status);
}
