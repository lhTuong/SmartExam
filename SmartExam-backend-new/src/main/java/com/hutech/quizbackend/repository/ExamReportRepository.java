package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.ExamReport;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExamReportRepository extends JpaRepository<ExamReport, Long> {
}
