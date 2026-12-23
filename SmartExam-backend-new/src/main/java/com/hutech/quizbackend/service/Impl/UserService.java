package com.hutech.quizbackend.service.Impl;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

import com.hutech.quizbackend.converter.UserDTOConvertor;
import com.hutech.quizbackend.entity.Result;
import com.hutech.quizbackend.entity.User;
import com.hutech.quizbackend.model.dto.ResultHistoryDTO;
import com.hutech.quizbackend.model.dto.UserDTO;
import com.hutech.quizbackend.model.dto.UserUpdateProfileDTO;
import com.hutech.quizbackend.repository.ResultRepository;
import com.hutech.quizbackend.repository.UserRepository;
import com.hutech.quizbackend.service.IUserService;

import lombok.Data;
import lombok.RequiredArgsConstructor;

@Service
@Data
@RequiredArgsConstructor
public class UserService implements IUserService {

    private final ResultRepository resultRepository;

    private final UserRepository userRepository;

    private final UserDTOConvertor userDTOConvertor;

    @Override
    public List<ResultHistoryDTO> getUserResultHistory(Long userId) {

        // 1. Lấy danh sách kết quả từ Database
        List<Result> results = resultRepository.findByUserIdAndActiveTrueOrderByCompletedAtDesc(userId);

        // 2. Map (Chuyển đổi) từ Entity sang DTO
        List<ResultHistoryDTO> historyList = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");

        for (Result r : results) {
            ResultHistoryDTO dto = new ResultHistoryDTO();
            dto.setResultId(r.getId());

            // Lấy ID và Title từ bảng CustomExam thay vì Exam gốc
            if (r.getCustomExam() != null) {
                dto.setExamId(r.getCustomExam().getId());
                dto.setExamTitle(r.getCustomExam().getTitle());
            }

            dto.setScore(r.getScore());
            dto.setCorrectAnswers(r.getCorrectAnswers());
            dto.setTotalQuestions(r.getTotalQuestions());

            // Format ngày giờ cho đẹp mắt
            if (r.getCompletedAt() != null) {
                dto.setCompletedAt(r.getCompletedAt().format(formatter));
            }

            historyList.add(dto);
        }

        return historyList;
    }

    @Override
    @Transactional
    public void softDeleteResults(List<Long> resultIds) {
        List<Result> results = resultRepository.findAllById(resultIds);

        if (results.isEmpty()) {
            throw new RuntimeException("Không tìm thấy kết quả nào để xóa!");
        }

        results.forEach(result -> result.setActive(false));
        resultRepository.saveAll(results);
    }

    @Override
    public UserDTO getUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng!"));

        UserDTO dto = userDTOConvertor.toUserDTO(user);

        return dto;
    }

    @Override
    @Transactional
    public UserDTO updateUserProfile(Long userId, UserUpdateProfileDTO request) {
        // 1. Tìm user trong DB
        com.hutech.quizbackend.entity.User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng!"));

        // 2. Kiểm tra trùng lặp số điện thoại (nếu user có gửi lên số mới)
        if (request.getPhonenumber() != null && !request.getPhonenumber().trim().isEmpty()) {
            String newPhone = request.getPhonenumber().trim();
            if (userRepository.existsByPhonenumberAndIdNot(newPhone, userId)) {
                throw new RuntimeException("Số điện thoại này đã được liên kết với một tài khoản khác!");
            }
            user.setPhonenumber(newPhone);
        }

        // 3. Cập nhật các trường còn lại (nếu có gửi)
        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            user.setName(request.getName().trim());
        }
        if (request.getDayOfBirth() != null) {
            user.setDayOfBirth(request.getDayOfBirth());
        }

        // 4. Lưu vào Database
        userRepository.save(user);

        // 5. Trả về DTO cho Frontend (Giả sử bạn đã có hàm convertToUserDTO)
        // Nếu bạn đang dùng UserDTOConvertor thì gọi convertor tương ứng nhé
        return userDTOConvertor.toUserDTO(user);
    }

    @Override
    @Transactional
    public UserDTO updateAvatar(Long userId, MultipartFile file) throws java.io.IOException {
        com.hutech.quizbackend.entity.User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng!"));
                
        String originalFilename = file.getOriginalFilename();
        String extension = "";
        if (originalFilename != null && originalFilename.lastIndexOf(".") > 0) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        }
        String newFilename = UUID.randomUUID().toString() + extension;
        Path path = Paths.get("uploads/avatars/" + newFilename);
        Files.createDirectories(path.getParent());
        Files.write(path, file.getBytes());
        
        String avatarUrl = "/uploads/avatars/" + newFilename;
        user.setAvatarUrl(avatarUrl);
        userRepository.save(user);
        
        return userDTOConvertor.toUserDTO(user);
    }
}
