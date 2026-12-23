package com.hutech.quizbackend.repository;

import com.hutech.quizbackend.entity.Result;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface ResultRepository extends JpaRepository<Result, Long> {

    // Tự động sinh SQL: Tìm theo UserId và sắp xếp thời gian giảm dần (mới nhất lên đầu)
    List<Result> findByUserIdAndActiveTrueOrderByCompletedAtDesc(Long userId);

    // Lấy bài thi gần nhất của user để AI phân tích hành vi
    java.util.Optional<Result> findFirstByUserIdAndActiveTrueOrderByCompletedAtDesc(Long userId);

    // Câu lệnh Xóa mềm (Đổi active = false)
    @Modifying
    @Transactional
    @Query("UPDATE Result r SET r.active = false WHERE r.id IN :ids")
    void softDeleteByIds(@Param("ids") List<Long> ids);

    // Thống kê số lượng lượt làm bài
    List<Result> findByCompletedAtAfter(java.time.LocalDateTime date);
}