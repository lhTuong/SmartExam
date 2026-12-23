package com.hutech.quizbackend.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "result_detail")
@Data
public class ResultDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "result_id", nullable = false)
    private Result result;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    // 🧠 FIX LỖI TRỘN ĐỀ: Lưu thẳng nội dung Text của đáp án thay vì "A, B, C, D"
    // Nếu rỗng (không làm) thì lưu chuỗi rỗng "" hoặc null
    @Column(name = "selected_answer_content", columnDefinition = "TEXT")
    private String selectedAnswerContent;

    // Trạng thái câu này User làm đúng (true) hay sai (false)
    @Column(name = "is_correct")
    private Boolean isCorrect;

    @Column(name = "question_index")
    private Integer questionIndex;
}