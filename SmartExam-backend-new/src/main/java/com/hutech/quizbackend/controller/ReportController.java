package com.hutech.quizbackend.controller;

import com.hutech.quizbackend.model.request.ReportRequestDTO;
import com.hutech.quizbackend.service.Impl.ReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class ReportController {

    @Autowired
    private ReportService reportService;

    // 1. API: Người dùng gửi báo cáo Bộ đề gốc
    @PostMapping("/exams/{examId}")
    public ResponseEntity<?> reportExam(@PathVariable Long examId, @RequestBody ReportRequestDTO request) {
        try {
            reportService.createExamReport(examId, request);
            return ResponseEntity.ok(Map.of("message", "Cảm ơn bạn đã báo cáo sự cố. Quản trị viên sẽ kiểm tra sớm nhất!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 2. API: Người dùng gửi báo cáo Đề thi tùy chỉnh
    @PostMapping("/custom-exams/{customExamId}")
    public ResponseEntity<?> reportCustomExam(@PathVariable Long customExamId, @RequestBody ReportRequestDTO request) {
        try {
            reportService.createCustomExamReport(customExamId, request);
            return ResponseEntity.ok(Map.of("message", "Cảm ơn bạn đã báo cáo sự cố!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 3. API: Dành cho Admin lấy toàn bộ báo cáo
    @GetMapping("/admin")
    public ResponseEntity<?> getAllReportsForAdmin() {
        try {
            return ResponseEntity.ok(reportService.getAllReportsForAdmin());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(e.getMessage());
        }
    }

    // 4. API: Người dùng báo cáo sự cố hệ thống/web
    @PostMapping("/system")
    public ResponseEntity<?> reportSystemIssue(@RequestBody ReportRequestDTO request) {
        try {
            reportService.createSystemReport(request);
            return ResponseEntity.ok(Map.of("message", "Cảm ơn bạn! Báo cáo sự cố hệ thống đã được ghi nhận."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 5. API: Dành cho Admin lấy danh sách sự cố hệ thống
    @GetMapping("/system/admin")
    public ResponseEntity<?> getSystemReportsForAdmin() {
        try {
            return ResponseEntity.ok(reportService.getAllSystemReportsForAdmin());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(e.getMessage());
        }
    }

    // 6. API: Admin cập nhật trạng thái sự cố
    @PutMapping("/{type}/{id}/status")
    public ResponseEntity<?> updateReportStatus(@PathVariable String type, @PathVariable Long id, @RequestBody Map<String, String> body) {
        try {
            reportService.updateReportStatus(type, id, body.get("status"));
            return ResponseEntity.ok(Map.of("message", "Cập nhật trạng thái thành công!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}