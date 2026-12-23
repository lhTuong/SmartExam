package com.hutech.quizbackend.service.Impl;

import com.hutech.quizbackend.converter.UserDTOConvertor;
import com.hutech.quizbackend.entity.User;
import com.hutech.quizbackend.model.dto.UserDTO;
import com.hutech.quizbackend.repository.AdminRepository;
import com.hutech.quizbackend.service.IAdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import com.hutech.quizbackend.repository.ResultRepository;
import com.hutech.quizbackend.entity.Result;

@Service
@RequiredArgsConstructor
public class AdminService implements IAdminService {

    private final AdminRepository adminRepository;
    private final UserDTOConvertor userDTOConvertor;
    private final ResultRepository resultRepository;
    private final com.hutech.quizbackend.repository.ExamRepository examRepository;

    // 1. Xem danh sách tất cả User (Dành cho Admin)
    @Override
    public List<UserDTO> getAllUsersForAdmin() {
        return adminRepository.findByRoleNot("ADMIN").stream()
                .map(userDTOConvertor::toUserDTO)
                .collect(Collectors.toList());
    }

    // 2. Xem chi tiết 1 User (Dành cho Admin)
    @Override
    public UserDTO getUserDetailForAdmin(Long userId) {
        com.hutech.quizbackend.entity.User user = adminRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng!"));
        return userDTOConvertor.toUserDTO(user);
    }

    // 3. Khóa / Mở khóa tài khoản User
    @Override
    @Transactional
    public Map<String, Object> toggleUserLockStatus(Long userId) {
        User user = adminRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng!"));

        // 🌟 BẢO MẬT: Ngăn chặn Admin khóa nhầm tài khoản của Admin khác (hoặc của chính mình)
        if ("ROLE_ADMIN".equals(user.getRole())) {
            throw new RuntimeException("Lỗi: Không được phép khóa tài khoản Quản trị viên (Admin)!");
        }

        // Đảo ngược trạng thái: Nếu đang true -> false, đang false -> true
        boolean newStatus = (user.getIsLocked() != null && user.getIsLocked()) ? false : true;
        user.setIsLocked(newStatus);

        adminRepository.save(user);

        String message = newStatus ? "Đã KHÓA tài khoản người dùng!" : "Đã MỞ KHÓA tài khoản người dùng!";
        return java.util.Map.of(
                "message", message,
                "isLocked", newStatus
        );
    }

    // 4. Khóa / Mở khóa tài khoản User
    @Override
    public List<UserDTO> searchUsersByEmail(String email) {
        // Nếu Admin bấm tìm kiếm nhưng ô nhập bị trống, trả về danh sách trống hoặc danh sách tất cả tùy bạn
        if (email == null || email.trim().isEmpty()) {
            return Collections.emptyList();
        }

        // Tìm kiếm từ DB, loại bỏ role ADMIN
        return adminRepository.findByEmailContainingIgnoreCaseAndRoleNot(email.trim(), "ADMIN").stream()
                .map(userDTOConvertor::toUserDTO)
                .collect(Collectors.toList());
    }

    // 5. Thống kê biểu đồ 7 ngày
    @Override
    public List<Map<String, Object>> getChartDataForLast7Days() {
        LocalDateTime sevenDaysAgo = LocalDate.now().minusDays(6).atStartOfDay();

        List<User> newUsers = adminRepository.findByCreatedAtAfter(sevenDaysAgo);
        List<Result> newResults = resultRepository.findByCompletedAtAfter(sevenDaysAgo);

        Map<String, Map<String, Object>> dataMap = new LinkedHashMap<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM");
        String[] dayNames = {"CN", "T2", "T3", "T4", "T5", "T6", "T7"};

        for (int i = 6; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            String dateString = date.format(formatter);
            String dayOfWeek = dayNames[date.getDayOfWeek().getValue() % 7];
            String name = dayOfWeek + " (" + dateString + ")";

            Map<String, Object> dayData = new HashMap<>();
            dayData.put("name", name);
            dayData.put("dateKey", date); // Hidden key for grouping
            dayData.put("users", 0);
            dayData.put("results", 0);
            dataMap.put(date.toString(), dayData);
        }

        for (User u : newUsers) {
            if (u.getCreatedAt() != null) {
                String key = u.getCreatedAt().toLocalDate().toString();
                if (dataMap.containsKey(key)) {
                    Map<String, Object> dayData = dataMap.get(key);
                    dayData.put("users", (int) dayData.get("users") + 1);
                }
            }
        }

        for (Result r : newResults) {
            if (r.getCompletedAt() != null) {
                String key = r.getCompletedAt().toLocalDate().toString();
                if (dataMap.containsKey(key)) {
                    Map<String, Object> dayData = dataMap.get(key);
                    dayData.put("results", (int) dayData.get("results") + 1);
                }
            }
        }

        return new ArrayList<>(dataMap.values());
    }

    // 6. Thống kê biểu đồ 6 tháng gần nhất
    @Override
    public List<Map<String, Object>> getChartDataForLast6Months() {
        LocalDateTime sixMonthsAgo = LocalDate.now().minusMonths(5).withDayOfMonth(1).atStartOfDay();

        List<User> newUsers = adminRepository.findByCreatedAtAfter(sixMonthsAgo);
        List<com.hutech.quizbackend.entity.Exam> newExams = examRepository.findByCreatedAtAfter(sixMonthsAgo);

        Map<String, Map<String, Object>> dataMap = new LinkedHashMap<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MM/yyyy");

        for (int i = 5; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusMonths(i);
            String monthString = "Tháng " + date.getMonthValue();
            String key = date.format(formatter);

            Map<String, Object> monthData = new HashMap<>();
            monthData.put("name", monthString);
            monthData.put("users", 0);
            monthData.put("exams", 0);
            dataMap.put(key, monthData);
        }

        for (User u : newUsers) {
            if (u.getCreatedAt() != null) {
                String key = u.getCreatedAt().format(formatter);
                if (dataMap.containsKey(key)) {
                    Map<String, Object> monthData = dataMap.get(key);
                    monthData.put("users", (int) monthData.get("users") + 1);
                }
            }
        }

        for (com.hutech.quizbackend.entity.Exam e : newExams) {
            if (e.getCreatedAt() != null) {
                String key = e.getCreatedAt().format(formatter);
                if (dataMap.containsKey(key)) {
                    Map<String, Object> monthData = dataMap.get(key);
                    monthData.put("exams", (int) monthData.get("exams") + 1);
                }
            }
        }

        return new ArrayList<>(dataMap.values());
    }
}
