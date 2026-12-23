package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
    // Chỉ lấy các danh mục chưa bị xóa mềm
    List<Category> findByActiveTrue();
}