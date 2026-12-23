package com.hutech.quizbackend.service.Impl;

import com.hutech.quizbackend.converter.CategoryDTOConverter;
import com.hutech.quizbackend.entity.Category;
import com.hutech.quizbackend.model.dto.CategoryDTO;
import com.hutech.quizbackend.model.request.CategoryRequestDTO;
import com.hutech.quizbackend.repository.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class CategoryService {

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CategoryDTOConverter categoryDTOConverter;

    // 1. Lấy tất cả danh mục (đang active)
    public List<CategoryDTO> getAllCategories() {
        return categoryRepository.findByActiveTrue().stream()
                .map(categoryDTOConverter::toCategoryDTO)
                .collect(Collectors.toList());
    }

    // 2. Thêm mới danh mục
    public CategoryDTO createCategory(CategoryRequestDTO request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new RuntimeException("Tên danh mục không được để trống!");
        }

        Category category = new Category();
        category.setName(request.getName().trim());
        category.setDescription(request.getDescription());
        category.setActive(true); // Đảm bảo trạng thái active

        Category savedCategory = categoryRepository.save(category);
        return categoryDTOConverter.toCategoryDTO(savedCategory);
    }

    // 3. Sửa danh mục
    public CategoryDTO updateCategory(Long id, CategoryRequestDTO request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy danh mục!"));

        if (!category.getActive()) {
            throw new RuntimeException("Danh mục này đã bị xóa!");
        }

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            category.setName(request.getName().trim());
        }
        category.setDescription(request.getDescription());

        Category updatedCategory = categoryRepository.save(category);
        return categoryDTOConverter.toCategoryDTO(updatedCategory);
    }

    // 4. Xóa mềm (Soft Delete)
    public void deleteCategory(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy danh mục!"));

        category.setActive(false); // Xóa mềm
        categoryRepository.save(category);
    }
}