package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.ResultDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ResultDetailRepository extends JpaRepository<ResultDetail, Long> {

    // Lấy toàn bộ chi tiết câu hỏi dựa vào ID của lần làm bài (resultId)
    List<ResultDetail> findByResultIdOrderByQuestionIndexAsc(Long resultId);
}