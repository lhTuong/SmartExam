package com.hutech.quizbackend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.ToString;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "users")
@Data
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String email;

    private String name;

    private String role; // "ROLE_USER" hoặc "ROLE_ADMIN"

    private String provider; // Ghi chú: GOOGLE

    @Column(name = "dayofbirth")
    private LocalDate dayOfBirth;

    @Column(name = "phonenumber", unique = true)
    private String phonenumber;

    @Column(name = "is_locked")
    private Boolean isLocked = false; // Mặc định khi tạo tài khoản là false (Không bị khóa)

    @Column(name = "avatar_url")
    private String avatarUrl;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() { this.createdAt = LocalDateTime.now(); }

    // Quan hệ 1-N: 1 User có thể tạo nhiều Exam
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonIgnore // Không in danh sách này ra JSON để tránh lặp
    @ToString.Exclude // Tránh lỗi lặp vô tận của Lombok
    private List<Exam> exams;

    // Quan hệ 1-N: 1 User có thể có nhiều Kết quả (Result)
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonIgnore
    @ToString.Exclude
    private List<Result> results;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @ManyToMany
    @JoinTable(
            name = "user_favorite_exams",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "exam_id")
    )
    private Set<Exam> favoriteExams = new HashSet<>();

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @ManyToMany
    @JoinTable(
            name = "user_favorite_custom_exams",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "custom_exam_id")
    )
    private Set<CustomExam> favoriteCustomExams = new HashSet<>();
}