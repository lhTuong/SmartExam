package com.hutech.quizbackend.service;

import com.hutech.quizbackend.model.dto.CategoryDTO;
import com.hutech.quizbackend.model.request.CategoryRequestDTO;

import java.util.List;

public interface ICategoryService {

    List<CategoryDTO> getAllCategories();

    CategoryDTO createCategory(CategoryRequestDTO request);

    CategoryDTO updateCategory(Long id, CategoryRequestDTO request);

    void deleteCategory(Long id);
}
