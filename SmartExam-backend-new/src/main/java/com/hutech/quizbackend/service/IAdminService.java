package com.hutech.quizbackend.service;

import com.hutech.quizbackend.model.dto.UserDTO;

import java.util.List;
import java.util.Map;

public interface IAdminService {

    List<UserDTO> getAllUsersForAdmin();

    UserDTO getUserDetailForAdmin(Long userId);

    Map<String, Object> toggleUserLockStatus(Long userId);

    List<UserDTO> searchUsersByEmail(String email);

    List<Map<String, Object>> getChartDataForLast7Days();

    List<Map<String, Object>> getChartDataForLast6Months();
}
