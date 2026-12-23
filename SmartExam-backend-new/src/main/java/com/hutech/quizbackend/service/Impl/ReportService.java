package com.hutech.quizbackend.service.Impl;

import com.hutech.quizbackend.entity.*;
import com.hutech.quizbackend.model.dto.SystemReportResponseDTO;
import com.hutech.quizbackend.model.response.ReportResponseDTO;
import com.hutech.quizbackend.model.request.ReportRequestDTO;
import com.hutech.quizbackend.repository.*;
import com.hutech.quizbackend.service.IReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReportService implements IReportService {

    @Autowired private ExamReportRepository examReportRepo;
    @Autowired private CustomExamReportRepository customExamReportRepo;
    @Autowired private UserRepository userRepository;
    @Autowired private ExamRepository examRepository;
    @Autowired private CustomExamRepository customExamRepository;
    @Autowired private SystemReportRepository systemReportRepo;

    // 1. Lưu báo cáo sự cố Bộ đề gốc
    public void createExamReport(Long examId, ReportRequestDTO request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy User!"));
        Exam exam = examRepository.findById(examId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Bộ đề!"));

        ExamReport report = new ExamReport();
        report.setUser(user);
        report.setExam(exam);
        report.setDescription(request.getDescription());
        examReportRepo.save(report);
    }

    // 2. Lưu báo cáo sự cố Đề thi tùy chỉnh
    public void createCustomExamReport(Long customExamId, ReportRequestDTO request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy User!"));
        CustomExam customExam = customExamRepository.findById(customExamId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Đề thi!"));

        CustomExamReport report = new CustomExamReport();
        report.setUser(user);
        report.setCustomExam(customExam);
        report.setDescription(request.getDescription());
        customExamReportRepo.save(report);
    }

    // 3. Lấy TẤT CẢ báo cáo (Gộp chung để Admin xem trên 1 bảng)
    public List<ReportResponseDTO> getAllReportsForAdmin() {
        List<ReportResponseDTO> allReports = new ArrayList<>();

        // Lấy báo cáo Exam
        for (ExamReport er : examReportRepo.findAll()) {
            ReportResponseDTO dto = new ReportResponseDTO();
            dto.setReportId(er.getId());
            dto.setReportType("BỘ ĐỀ GỐC");
            dto.setTargetId(er.getExam().getId());
            dto.setTargetTitle(er.getExam().getTitle());
            if (er.getExam().getUser() != null) {
                dto.setTargetCreatorId(er.getExam().getUser().getId());
                dto.setTargetCreatorName(er.getExam().getUser().getName());
                dto.setTargetCreatorEmail(er.getExam().getUser().getEmail());
            } else {
                dto.setTargetCreatorName("Ẩn danh");
            }
            dto.setReporterName(er.getUser().getName());
            dto.setReporterEmail(er.getUser().getEmail());
            dto.setDescription(er.getDescription());
            dto.setStatus(er.getStatus());
            dto.setCreatedAt(er.getCreatedAt());
            allReports.add(dto);
        }

        // Lấy báo cáo CustomExam
        for (CustomExamReport cer : customExamReportRepo.findAll()) {
            ReportResponseDTO dto = new ReportResponseDTO();
            dto.setReportId(cer.getId());
            dto.setReportType("ĐỀ THI TÙY CHỈNH");
            dto.setTargetId(cer.getCustomExam().getId());
            dto.setTargetTitle(cer.getCustomExam().getTitle());
            if (cer.getCustomExam().getOriginExam() != null && cer.getCustomExam().getOriginExam().getUser() != null) {
                dto.setTargetCreatorId(cer.getCustomExam().getOriginExam().getUser().getId());
                dto.setTargetCreatorName(cer.getCustomExam().getOriginExam().getUser().getName());
                dto.setTargetCreatorEmail(cer.getCustomExam().getOriginExam().getUser().getEmail());
            } else {
                dto.setTargetCreatorName("Ẩn danh");
            }
            dto.setReporterName(cer.getUser().getName());
            dto.setReporterEmail(cer.getUser().getEmail());
            dto.setDescription(cer.getDescription());
            dto.setStatus(cer.getStatus());
            dto.setCreatedAt(cer.getCreatedAt());
            allReports.add(dto);
        }

        // Sắp xếp báo cáo mới nhất lên đầu
        allReports.sort(Comparator.comparing(ReportResponseDTO::getCreatedAt).reversed());
        return allReports;
    }

    // 4. Lưu báo cáo sự cố Web (Hệ thống)
    public void createSystemReport(ReportRequestDTO request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy User!"));

        SystemReport report = new SystemReport();
        report.setUser(user);
        report.setDescription(request.getDescription());
        systemReportRepo.save(report);
    }

    // 5. Lấy danh sách sự cố Web cho Admin
    public List<SystemReportResponseDTO> getAllSystemReportsForAdmin() {
        return systemReportRepo.findAllByOrderByCreatedAtDesc().stream().map(report -> {
            SystemReportResponseDTO dto = new SystemReportResponseDTO();
            dto.setId(report.getId());
            dto.setReporterId(report.getUser().getId());
            dto.setReporterName(report.getUser().getName());
            dto.setReporterEmail(report.getUser().getEmail());
            dto.setDescription(report.getDescription());
            dto.setStatus(report.getStatus());
            dto.setCreatedAt(report.getCreatedAt());
            return dto;
        }).collect(Collectors.toList());
    }

    // 6. Cập nhật trạng thái báo cáo
    public void updateReportStatus(String type, Long id, String status) {
        if ("EXAM".equalsIgnoreCase(type) || "BỘ ĐỀ GỐC".equalsIgnoreCase(type)) {
            ExamReport report = examReportRepo.findById(id).orElseThrow(() -> new RuntimeException("Không tìm thấy sự cố"));
            report.setStatus(status);
            examReportRepo.save(report);
        } else if ("CUSTOM".equalsIgnoreCase(type) || "ĐỀ THI TÙY CHỈNH".equalsIgnoreCase(type)) {
            CustomExamReport report = customExamReportRepo.findById(id).orElseThrow(() -> new RuntimeException("Không tìm thấy sự cố"));
            report.setStatus(status);
            customExamReportRepo.save(report);
        } else if ("SYSTEM".equalsIgnoreCase(type) || "WEB".equalsIgnoreCase(type)) {
            SystemReport report = systemReportRepo.findById(id).orElseThrow(() -> new RuntimeException("Không tìm thấy sự cố"));
            report.setStatus(status);
            systemReportRepo.save(report);
        } else {
            throw new RuntimeException("Loại báo cáo không hợp lệ!");
        }
    }
}