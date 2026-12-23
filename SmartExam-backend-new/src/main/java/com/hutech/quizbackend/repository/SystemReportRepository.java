package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.SystemReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SystemReportRepository extends JpaRepository<SystemReport, Long> {

    // Tự động lấy danh sách và sắp xếp mới nhất lên đầu
    List<SystemReport> findAllByOrderByCreatedAtDesc();
}