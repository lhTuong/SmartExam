package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.CustomExamReport;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomExamReportRepository extends JpaRepository<CustomExamReport, Long> {
}
