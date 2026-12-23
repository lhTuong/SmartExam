package com.hutech.quizbackend.controller;

import com.hutech.quizbackend.service.IResultService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/results")
@RequiredArgsConstructor
public class ResultController {

    private final IResultService resultService;

    // 1. API: Xóa mềm nhiều kết quả bài thi cùng lúc
    @PutMapping("/soft-delete")
    public ResponseEntity<?> softDeleteResults(@RequestBody List<Long> ids) {
        try {
            resultService.softDeleteResults(ids);
            return ResponseEntity.ok("Đã xóa lịch sử thành công!");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Lỗi khi xóa lịch sử: " + e.getMessage());
        }
    }
}
