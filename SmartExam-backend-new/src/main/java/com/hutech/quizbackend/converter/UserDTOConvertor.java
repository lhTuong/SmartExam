package com.hutech.quizbackend.converter;

import java.time.format.DateTimeFormatter;

import org.springframework.stereotype.Component;

import com.hutech.quizbackend.entity.User;
import com.hutech.quizbackend.model.dto.UserDTO;

@Component
public class UserDTOConvertor {

    public UserDTO toUserDTO(User userEntity) {

        UserDTO userDTO = new UserDTO();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy");

        userDTO.setId(userEntity.getId());
        userDTO.setEmail(userEntity.getEmail());
        userDTO.setName(userEntity.getName());
        if(userEntity.getDayOfBirth()!=null && !userEntity.getDayOfBirth().equals("")){
            userDTO.setDateOfBirth(userEntity.getDayOfBirth().format(formatter));
        }

        if(userEntity.getPhonenumber()!=null && !userEntity.getPhonenumber().equals("")){
            userDTO.setPhoneNumber(userEntity.getPhonenumber());
        }
        userDTO.setRole(userEntity.getRole());
        userDTO.setAvatarUrl(userEntity.getAvatarUrl());
        userDTO.setIsLocked(userEntity.getIsLocked());

        return userDTO;
    }
}
