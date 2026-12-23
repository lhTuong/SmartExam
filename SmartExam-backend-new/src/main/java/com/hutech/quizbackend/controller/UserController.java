package com.hutech.quizbackend.controller;

import com.hutech.quizbackend.model.dto.ResultHistoryDTO;
import com.hutech.quizbackend.model.dto.UserDTO;
import com.hutech.quizbackend.model.dto.UserUpdateProfileDTO;
import com.hutech.quizbackend.service.Impl.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class UserController {

    @Autowired
    private UserService userService;

    // 1. API: Lấy lịch sử làm bài của 1 User
    @GetMapping("/{userId}/results")
    public ResponseEntity<?> getUserResults(@PathVariable Long userId) {

        try {
            List<ResultHistoryDTO> history = userService.getUserResultHistory(userId);
            return ResponseEntity.ok(history);
        }
        catch (Exception ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    // 2. API: Người dùng xóa NHIỀU lịch sử làm bài cùng lúc
    @DeleteMapping("/results")
    public ResponseEntity<String> deleteUserResults(@RequestBody List<Long> resultIds) {
        try {
            userService.softDeleteResults(resultIds);
            return ResponseEntity.ok("Đã xóa " + resultIds.size() + " lịch sử làm bài thành công!");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 3. API: Lấy thông tin User
    @GetMapping("/{userId}")
    public ResponseEntity<UserDTO> getUserInfo(@PathVariable Long userId) {
        try {
            return ResponseEntity.ok(userService.getUserById(userId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(null);
        }
    }

    // 4. API: Cập nhật thông tin Profile người dùng
    @PutMapping("/{userId}/profile")
    public ResponseEntity<?> updateUserProfile(
            @PathVariable Long userId,
            @RequestBody UserUpdateProfileDTO request) {
        try {
            UserDTO updatedUser = userService.updateUserProfile(userId, request);
            return ResponseEntity.ok(updatedUser);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 5. API: Upload Avatar
    @PostMapping("/{userId}/avatar")
    public ResponseEntity<?> uploadAvatar(@PathVariable Long userId, @RequestParam("file") MultipartFile file) {
        try {
            UserDTO updatedUser = userService.updateAvatar(userId, file);
            return ResponseEntity.ok(updatedUser);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}