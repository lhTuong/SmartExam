package com.hutech.quizbackend.model.response;

import lombok.Data;
import java.util.List;

@Data
public class ResultDetailResponseDTO {

    private Long questionId;
    private String questionContent;
    private List<String> options; // Trả về danh sách A,B,C,D để FE vẽ lại
    private String correctAnswer; // Đáp án đúng của hệ thống
    private String selectedAnswerContent; // Đáp án user đã chọn
    private Boolean isCorrect; // Để FE biết tô màu xanh hay đỏ
}
