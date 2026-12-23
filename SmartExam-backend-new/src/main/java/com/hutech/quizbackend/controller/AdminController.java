package com.hutech.quizbackend.controller;

import com.hutech.quizbackend.entity.User;
import com.hutech.quizbackend.model.dto.UserDTO;
import com.hutech.quizbackend.repository.ExamRepository;
import com.hutech.quizbackend.repository.ResultRepository;
import com.hutech.quizbackend.repository.UserRepository;
import com.hutech.quizbackend.service.Impl.AdminService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AdminController {

    @Autowired private UserRepository userRepository;
    @Autowired private ExamRepository examRepository;
    @Autowired private ResultRepository resultRepository;
    @Autowired private AdminService adminService;

    // 1. API: GET /api/admin/stats — Thống kê tổng quan
    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats() {
        long totalUsers   = userRepository.count();
        long totalExams   = examRepository.countByActiveTrue();
        long totalUploads = examRepository.countByActiveTrue(); // mỗi đề = 1 lượt tải lên
        long totalResults = resultRepository.count();

        List<Map<String, Object>> chartData = adminService.getChartDataForLast7Days();
        List<Map<String, Object>> monthlyChartData = adminService.getChartDataForLast6Months();

        return ResponseEntity.ok(Map.of(
            "totalUsers",   totalUsers,
            "totalExams",   totalExams,
            "totalUploads", totalUploads,
            "totalResults", totalResults,
            "chartData",    chartData,
            "monthlyChartData", monthlyChartData
        ));
    }

    // 2. API: Xem danh sách toàn bộ người dùng
    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers() {
        try {
            // 🌟 Chuẩn Best Practice: Trả về danh sách DTO thay vì Entity
            return ResponseEntity.ok(adminService.getAllUsersForAdmin());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 3. API: Xem chi tiết 1 người dùng cụ thể
    @GetMapping("/users/{id}")
    public ResponseEntity<?> getUserDetail(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(adminService.getUserDetailForAdmin(id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 4. API: Khóa / Mở khóa tài khoản (Toggle Lock Status)
    @PatchMapping("/users/{id}/lock")
    public ResponseEntity<?> toggleUserLock(@PathVariable Long id) {
        try {
            Map<String, Object> response = adminService.toggleUserLockStatus(id);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 5. API: Tìm kiếm người dùng theo Email (Chỉ lấy USER, bỏ ADMIN)
    // Đường dẫn khi gọi sẽ là: GET /api/admin/users/search?email=abc
    @GetMapping("/users/search")
    public ResponseEntity<?> searchUsersByEmail(@RequestParam String email) {
        try {
            return ResponseEntity.ok(adminService.searchUsersByEmail(email));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
