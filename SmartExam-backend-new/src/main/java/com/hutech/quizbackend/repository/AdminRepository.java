package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AdminRepository extends JpaRepository<User, Long> {

    List<User> findByRoleNot(String role);

    // Tìm kiếm các User có email chứa chuỗi nhập vào (không phân biệt hoa thường)
    // và loại trừ những người có role là Admin
    List<User> findByEmailContainingIgnoreCaseAndRoleNot(String email, String role);

    // Thống kê lượng người dùng mới
    List<User> findByCreatedAtAfter(java.time.LocalDateTime date);
}
