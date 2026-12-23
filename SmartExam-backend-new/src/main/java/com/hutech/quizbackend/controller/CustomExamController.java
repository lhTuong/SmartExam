package com.hutech.quizbackend.controller;

import com.hutech.quizbackend.model.dto.*;
import com.hutech.quizbackend.model.request.CustomExamRequestDTO;
import com.hutech.quizbackend.model.request.SubmitCustomExamRequestDTO;
import com.hutech.quizbackend.model.response.CustomExamResponseDTO;
import com.hutech.quizbackend.model.response.ResultDetailResponseDTO;
import com.hutech.quizbackend.service.Impl.CustomExamService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/exams")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class CustomExamController {

    @Autowired
    private CustomExamService customExamService;

    // 1. API: Tạo đề thi tùy chỉnh
    @PostMapping("/custom-exams")
    public ResponseEntity<?> createCustomExam(@RequestBody CustomExamRequestDTO request) {
        try {
            CustomExamResponseDTO response = customExamService.createCustomExam(request);
            return ResponseEntity.ok(response);
        }
        catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 2. API: Lấy chi tiết đề thi tùy chỉnh để bắt đầu làm bài
    @GetMapping("/custom-exams/{id}/take")
    public ResponseEntity<?> takeCustomExam(@PathVariable Long id) {
        try {
            CustomExamTakeDTO examInfo = customExamService.getCustomExamForTake(id);
            return ResponseEntity.ok(examInfo);
        }
        catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 3. API: Nộp bài thi tùy chỉnh (Thi thật) và lưu điểm (Result)
    @PostMapping("/custom-exams/submit")
    public ResponseEntity<?> submitCustomExam(@RequestBody SubmitCustomExamRequestDTO request) {
        try {
            CustomExamResultDTO result = customExamService.submitCustomExam(request);
            return ResponseEntity.ok(result);
        }
        catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 4. API: Xóa mềm nhiều đề thi tùy chỉnh
    @DeleteMapping("/custom-exams")
    public ResponseEntity<String> deleteCustomExams(@RequestBody List<Long> ids) {
        try {
            customExamService.softDeleteCustomExams(ids);
            return ResponseEntity.ok("Đã xóa " + ids.size() + " đề thi tùy chỉnh thành công!");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 5. API: Xuất file Word cho đề thi tùy chỉnh
    @GetMapping("/custom-exams/{id}/export")
    public ResponseEntity<byte[]> exportCustomExam(@PathVariable Long id) {
        try {
            // Service xử lý toàn bộ logic phức tạp
            byte[] documentBytes = customExamService.exportCustomExamToWord(id);
            // Controller chỉ làm nhiệm vụ giao tiếp HTTP
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
            // Thiết lập tên file tải về
            headers.setContentDispositionFormData("attachment", "DeThi_Custom_" + id + ".docx");

            return new ResponseEntity<>(documentBytes, headers, HttpStatus.OK);

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(null);
        }
    }

    // 6. API: Lấy danh sách đề thi tùy chỉnh của User
    @GetMapping("/custom-exams/user/{userId}")
    public ResponseEntity<List<CustomExamSummaryDTO>> getUserCustomExams(@PathVariable Long userId) {
        try {
            return ResponseEntity.ok(customExamService.getUserCustomExams(userId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(null);
        }
    }

    // 7. API: Xem chi tiết lịch sử từng câu hỏi của một bài thi đã nộp
    @GetMapping("/custom-exams/results/{resultId}/details")
    public ResponseEntity<?> getResultDetails(@PathVariable Long resultId) {
        try {
            List<ResultDetailResponseDTO> response = customExamService.getResultDetails(resultId);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Lỗi khi tải chi tiết bài thi: " + e.getMessage());
        }
    }

    // 8. API: Điều chỉnh trạng thái đề thi tùy chỉnh (Public / Private)
    @PutMapping("/custom-exams/{id}/status")
    public ResponseEntity<?> updateCustomExamStatus(@PathVariable Long id, @RequestParam String status) {
        try {
            customExamService.updateCustomExamStatus(id, status);
            return ResponseEntity.ok("Cập nhật trạng thái thành công!");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Lỗi: " + e.getMessage());
        }
    }

    // 9. API: Lấy danh sách đề thi tùy chỉnh Public (Cho Ngân hàng đề thi)
    @GetMapping("/custom-exams/public")
    public ResponseEntity<?> getPublicCustomExams() {
        try {
            return ResponseEntity.ok(customExamService.getPublicCustomExams());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Lỗi khi lấy danh sách đề thi: " + e.getMessage());
        }
    }

    // 10. API: Lấy 5 câu hỏi xem trước của Đề thi tùy chỉnh (Giấu đáp án)
    @GetMapping("/custom-exams/{id}/preview")
    public ResponseEntity<?> getCustomExamPreview(@PathVariable Long id) {
        try {
            CustomExamTakeDTO detail = customExamService.getCustomExamForTake(id);
            // Lấy tối đa 5 câu và xóa đáp án
            List<QuestionClientDTO> previewQuestions = detail.getQuestions().stream()
                    .limit(5)
                    .map(q -> {
                        q.setAnswer(null); // Giấu đáp án
                        return q;
                    }).toList();
            detail.setQuestions(previewQuestions);
            return ResponseEntity.ok(detail);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 11. API: Đổi tên đề thi tùy chỉnh
    @PatchMapping("/custom-exams/{id}/title")
    public ResponseEntity<?> updateCustomExamTitle(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        try {
            String newTitle = body.get("title");
            if (newTitle == null || newTitle.trim().isEmpty()) {
                return ResponseEntity.badRequest().body("Tên đề thi không được để trống!");
            }
            customExamService.updateCustomExamTitle(id, newTitle);
            return ResponseEntity.ok(Map.of("message", "Đã cập nhật tên đề thi thành công!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 12. API: Chỉnh sửa thời gian và số câu hỏi của đề thi tùy chỉnh
    @PatchMapping("/custom-exams/{id}/customize")
    public ResponseEntity<?> customizeExistingExam(
            @PathVariable Long id,
            @RequestBody Map<String, Integer> body) {
        try {
            int timeLimit = body.get("timeLimit");
            int questionCount = body.get("questionCount");
            customExamService.customizeExistingExam(id, timeLimit, questionCount);
            return ResponseEntity.ok(Map.of("message", "Đã cập nhật đề thi thành công!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 13. API: Lưu / Bỏ lưu đề thi tùy chỉnh yêu thích (Toggle)
    @PostMapping("/custom-exams/{id}/favorite")
    public ResponseEntity<?> toggleFavoriteCustomExam(@PathVariable Long id, @RequestParam Long userId) {
        try {
            String message = customExamService.toggleFavoriteCustomExam(userId, id);
            return ResponseEntity.ok(java.util.Map.of("message", message));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 14. API: Lấy danh sách đề thi tùy chỉnh yêu thích của User
    @GetMapping("/custom-exams/favorites/user/{userId}")
    public ResponseEntity<?> getFavoriteCustomExams(@PathVariable Long userId) {
        try {
            return ResponseEntity.ok(customExamService.getFavoriteCustomExamsByUser(userId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 15. API: Lấy danh sách đề thi tùy chỉnh theo Danh mục
    @GetMapping("/custom-exams/category/{categoryId}")
    public ResponseEntity<?> getCustomExamsByCategory(@PathVariable Long categoryId) {
        try {
            return ResponseEntity.ok(customExamService.getCustomExamsByCategory(categoryId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
