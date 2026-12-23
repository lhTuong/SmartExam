package com.hutech.quizbackend.converter;

import com.hutech.quizbackend.entity.Category;
import com.hutech.quizbackend.model.dto.CategoryDTO;
import org.springframework.stereotype.Component;

@Component
public class CategoryDTOConverter {

    public CategoryDTO toCategoryDTO(Category category){

        CategoryDTO dto = new CategoryDTO();
        dto.setId(category.getId());
        dto.setName(category.getName());
        dto.setDescription(category.getDescription());
        return dto;
    }
}
