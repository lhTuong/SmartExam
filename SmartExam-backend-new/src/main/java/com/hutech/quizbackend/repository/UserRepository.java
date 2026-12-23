package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    // Hàm này tự động sinh ra câu lệnh SQL tìm user theo email
    Optional<User> findByEmail(String email);

    // Kiểm tra xem số điện thoại đã tồn tại chưa (nhưng bỏ qua ID của chính user đang cập nhật)
    boolean existsByPhonenumberAndIdNot(String phonenumber, Long id);
}