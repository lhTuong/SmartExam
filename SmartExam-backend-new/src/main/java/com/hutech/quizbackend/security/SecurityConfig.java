package com.hutech.quizbackend.security;

import java.util.Arrays;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired
    private OAuth2SuccessHandler oAuth2SuccessHandler;

    @Bean
 public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth
                        // =========================================================
                        // 1. CÁC ĐƯỜNG DẪN PUBLIC (Không cần đăng nhập vẫn xem được)
                        // LƯU Ý: Đã gỡ bỏ "/api/**" khỏi permitAll để tránh lủng bảo mật
                        .requestMatchers("/api/ai/**").permitAll()
                        .requestMatchers("/", "/login**", "/error**", "/api/auth/**").permitAll()

                        // API cho Ngân hàng đề thi (Lấy danh sách public, theo danh mục)
                        .requestMatchers(HttpMethod.GET, "/api/exams/public/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/exams/custom-exams/public").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/exams/category/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/exams/custom-exams/category/**").permitAll()

                        // API Xem trước 5 câu hỏi (Giấu đáp án)
                        .requestMatchers(HttpMethod.GET, "/api/exams/*/preview").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/exams/custom-exams/*/preview").permitAll()

                        // API lấy danh sách Danh mục (Để hiện lên thẻ Select/Dropdown)
                        .requestMatchers(HttpMethod.GET, "/api/categories").permitAll()


                       // 2. CÁC ĐƯỜNG DẪN ADMIN (Tạm thời hạ xuống authenticated để test)
                       // =========================================================
                        .requestMatchers("/api/admin/**").authenticated()

                       // Quản lý báo cáo sự cố (Lấy danh sách cho Admin)
                        .requestMatchers(HttpMethod.GET, "/api/reports/admin").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/reports/system/admin").authenticated()

                       // Quản lý thông báo (Gửi thông báo)
                        .requestMatchers(HttpMethod.POST, "/api/notifications/send").authenticated()
 
                       // Quản lý Danh mục (Thêm, Sửa, Xóa) - Cái này bạn đã sửa rồi
                        .requestMatchers(HttpMethod.POST, "/api/categories/**").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/categories/**").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/api/categories/**").authenticated()

                        // =========================================================
                        // 3. CÁC ĐƯỜNG DẪN CÒN LẠI (Bắt buộc phải đăng nhập - Authenticated)
                        // =========================================================
                        // Bao gồm: Tạo đề thi, Làm bài thi, Nộp bài, Gọi AI Gemini,
                        // Sửa profile, Thả tim, Gửi báo cáo sự cố...
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/exams/favorites/**"
                        ).authenticated()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/exams/custom-exams/favorites/**"
                        ).authenticated()

                        .anyRequest().authenticated()
                )
                .oauth2Login(oauth2 -> oauth2
                        .successHandler(oAuth2SuccessHandler)
                );

        return http.build();
    }
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.asList("http://localhost:5173"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}