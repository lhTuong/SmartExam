package com.hutech.quizbackend.service;

import com.hutech.quizbackend.model.dto.ResultHistoryDTO;
import com.hutech.quizbackend.model.dto.UserDTO;
import com.hutech.quizbackend.model.dto.UserUpdateProfileDTO;

import java.util.List;

public interface IUserService {

    List<ResultHistoryDTO> getUserResultHistory(Long userId);

    void softDeleteResults(List<Long> resultIds);

    UserDTO getUserById(Long userId);

    UserDTO updateUserProfile(Long userId, UserUpdateProfileDTO request);

    UserDTO updateAvatar(Long userId, org.springframework.web.multipart.MultipartFile file) throws java.io.IOException;
}
