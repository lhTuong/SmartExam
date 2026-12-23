// ============================================================
//  SmartExam — TỔNG HỢP API SERVICE (Hoàn chỉnh)
// ============================================================

// Thay đổi BASE_URL này nếu server Spring Boot của bạn chạy ở port khác
const BASE = "http://localhost:8080";

// ─── HÀM REQUEST GỐC (Thông minh tự xử lý Header & Blob) ────────────────────
async function request(url, options = {}) {
  const defaultHeaders = {};

  // Chỉ set Content-Type là JSON nếu body không phải là FormData (dành cho upload file)
  if (!(options.body instanceof FormData)) {
    defaultHeaders["Content-Type"] = "application/json";
  }

  const defaultOptions = {
    credentials: "include", // BẮT BUỘC để trình duyệt gửi kèm cookie đăng nhập
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(url, defaultOptions);

  // Xử lý riêng cho trường hợp tải file (Export Word)
  if (response.headers.get("Content-Type")?.includes("application/octet-stream")) {
    return response.blob();
  }

  const data = await response.text();
  let parsedData;
  try {
    parsedData = data ? JSON.parse(data) : {};
  } catch (e) {
    parsedData = data;
  }

  if (!response.ok) {
    throw new Error(parsedData?.message || parsedData || "Đã xảy ra lỗi hệ thống!");
  }

  return parsedData;
}

// ─── 1. XÁC THỰC (AUTH API) ─────────────────────────────────────────────────
export const authApi = {
  loginUrl: `${BASE}/oauth2/authorization/google`,
  logout: () => request(`${BASE}/api/auth/logout`, { method: "POST" }),
};

// ─── 2. BỘ ĐỀ GỐC (EXAM API) ────────────────────────────────────────────────
export const examApi = {
  getAll: () => request(`${BASE}/api/exams`),
  getPublic: () => request(`${BASE}/api/exams/public`),
  getPublicDetail: (id) => request(`${BASE}/api/exams/public/${id}`),
  getDetail: (id) => request(`${BASE}/api/exams/${id}/detail`),
  getByCategory: (categoryId) => request(`${BASE}/api/exams/category/${categoryId}`),
  getByUser: (userId) => request(`${BASE}/api/exams/user/${userId}`),
  getPreview: (id) => request(`${BASE}/api/exams/${id}/preview`),

  saveFull: (examData) =>
    request(`${BASE}/api/exams/save-full`, {
      method: "POST",
      body: JSON.stringify(examData),
    }),

  updateStatus: (id, status) =>
    request(`${BASE}/api/exams/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  updateTitle: (id, title) =>
    request(`${BASE}/api/exams/${id}/title`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }),

  practiceSubmit: (submitData) =>
    request(`${BASE}/api/exams/practice-submit`, {
      method: "POST",
      body: JSON.stringify(submitData),
    }),

  deleteMany: (ids) =>
    request(`${BASE}/api/exams`, {
      method: "DELETE",
      body: JSON.stringify(ids),
    }),

  // Tự động tải file Word về máy
  exportWord: async (id, filename = `DeThi_${id}.docx`) => {
    const blob = await request(`${BASE}/api/exams/${id}/export`);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  toggleFavorite: (id, userId) =>
    request(`${BASE}/api/exams/${id}/favorite?userId=${userId}`, { method: "POST" }),
  getFavorites: (userId) => request(`${BASE}/api/exams/favorites/user/${userId}`),
};

// ─── 3. ĐỀ THI TÙY CHỈNH (CUSTOM EXAM API) ─────────────────────────────────
export const customExamApi = {
  create: (config) =>
    request(`${BASE}/api/exams/custom-exams`, {
      method: "POST",
      body: JSON.stringify(config),
    }),

  getPublic: () => request(`${BASE}/api/exams/custom-exams/public`),
  getByUser: (userId) => request(`${BASE}/api/exams/custom-exams/user/${userId}`),
  getByCategory: (categoryId) => request(`${BASE}/api/exams/custom-exams/category/${categoryId}`),
  getPreview: (id) => request(`${BASE}/api/exams/custom-exams/${id}/preview`),
  getTakeDetail: (id) => request(`${BASE}/api/exams/custom-exams/${id}/take`),
  getResultDetails: (resultId) => request(`${BASE}/api/exams/custom-exams/results/${resultId}/details`),

  updateTitle: (id, title) =>
    request(`${BASE}/api/exams/custom-exams/${id}/title`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }),

  customize: (id, timeLimit, questionCount) =>
    request(`${BASE}/api/exams/custom-exams/${id}/customize`, {
      method: "PATCH",
      body: JSON.stringify({ timeLimit, questionCount }),
    }),

  updateStatus: (id, status) =>
    request(`${BASE}/api/exams/custom-exams/${id}/status?status=${status}`, { method: "PUT" }),

  submit: (submitData) =>
    request(`${BASE}/api/exams/custom-exams/submit`, {
      method: "POST",
      body: JSON.stringify(submitData),
    }),

  deleteMany: (ids) =>
    request(`${BASE}/api/exams/custom-exams`, {
      method: "DELETE",
      body: JSON.stringify(ids),
    }),

  // Tự động tải file Word về máy
  exportWord: async (id, filename = `DeThi_TuyChinh_${id}.docx`) => {
    const blob = await request(`${BASE}/api/exams/custom-exams/${id}/export`);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  toggleFavorite: (id, userId) =>
    request(`${BASE}/api/exams/custom-exams/${id}/favorite?userId=${userId}`, { method: "POST" }),
  getFavorites: (userId) => request(`${BASE}/api/exams/custom-exams/favorites/user/${userId}`),
};

// ─── 4. CÂU HỎI (QUESTION API) ──────────────────────────────────────────────
export const questionApi = {
  update: (id, updateData) =>
    request(`${BASE}/api/questions/${id}`, {
      method: "PUT",
      body: JSON.stringify(updateData),
    }),
};

// ─── 5. DANH MỤC (CATEGORY API) ─────────────────────────────────────────────
export const categoryApi = {
  getAll: () => request(`${BASE}/api/categories`),
  create: (categoryData) =>
    request(`${BASE}/api/categories`, {
      method: "POST",
      body: JSON.stringify(categoryData),
    }),
  update: (id, categoryData) =>
    request(`${BASE}/api/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(categoryData),
    }),
  delete: (id) => request(`${BASE}/api/categories/${id}`, { method: "DELETE" }),
};

// ─── 6. NGƯỜI DÙNG (USER API) ────────────────────────────────────────────────
export const userApi = {
  getById: (userId) => request(`${BASE}/api/users/${userId}`),
  updateProfile: (userId, profileData) =>
    request(`${BASE}/api/users/${userId}/profile`, {
      method: "PUT",
      body: JSON.stringify(profileData),
    }),
  uploadAvatar: (userId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request(`${BASE}/api/users/${userId}/avatar`, { method: "POST", body: formData });
  },
  getResults: (userId) => request(`${BASE}/api/users/${userId}/results`),
  deleteResults: (resultIds) =>
    request(`${BASE}/api/users/results`, {
      method: "DELETE",
      body: JSON.stringify(resultIds),
    }),
};

// ─── 7. KẾT QUẢ THI (RESULT API) ────────────────────────────────────────────
export const resultApi = {
  softDelete: (ids) =>
    request(`${BASE}/api/results/soft-delete`, {
      method: "PUT",
      body: JSON.stringify(ids),
    }),
};

// ─── 8. BÁO CÁO SỰ CỐ (REPORT API) ─────────────────────────────────────────
export const reportApi = {
  reportExam: (examId, reportData) =>
    request(`${BASE}/api/reports/exams/${examId}`, {
      method: "POST",
      body: JSON.stringify(reportData),
    }),
  reportCustomExam: (customExamId, reportData) =>
    request(`${BASE}/api/reports/custom-exams/${customExamId}`, {
      method: "POST",
      body: JSON.stringify(reportData),
    }),
  reportSystemIssue: (reportData) =>
    request(`${BASE}/api/reports/system`, {
      method: "POST",
      body: JSON.stringify(reportData),
    }),
  getAllForAdmin: () => request(`${BASE}/api/reports/admin`),
  getSystemReportsForAdmin: () => request(`${BASE}/api/reports/system/admin`),
  updateStatus: (type, id, status) => {
    let endpointType = "SYSTEM";
    if (type === "BỘ ĐỀ GỐC") endpointType = "EXAM";
    if (type === "ĐỀ THI TÙY CHỈNH") endpointType = "CUSTOM";
    if (type === "WEB") endpointType = "SYSTEM";
    return request(`${BASE}/api/reports/${endpointType}/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
  },
};

// ─── 9. THÔNG BÁO (NOTIFICATION API) ────────────────────────────────────────
export const notificationApi = {
  send: (notificationData) =>
    request(`${BASE}/api/notifications/send`, {
      method: "POST",
      body: JSON.stringify(notificationData),
    }),
  adminGetAll: () => request(`${BASE}/api/notifications/admin`),
  getUserNotifications: (userId) => request(`${BASE}/api/notifications/user/${userId}`),
  markAsRead: (userNotificationId) =>
    request(`${BASE}/api/notifications/${userNotificationId}/read`, { method: "PATCH" }),
};

// ─── 10. TRÍ TUỆ NHÂN TẠO (AI API) ─────────────────────────────────────────
export const aiApi = {
  uploadFile: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request(`${BASE}/api/ai/upload`, { method: "POST", body: formData });
  },
  explain: (questionId, userSelectedOption) =>
    request(`${BASE}/api/ai/explain`, {
      method: "POST",
      body: JSON.stringify({ questionId, userSelectedOption }),
    }),
  parseVoice: (transcript, totalQuestions) =>
    request(`${BASE}/api/ai/parse-voice`, {
      method: "POST",
      body: JSON.stringify({ transcript, totalQuestions }),
    }),
};

// ─── 11. QUẢN TRỊ VIÊN (ADMIN API) ──────────────────────────────────────────
export const adminApi = {
  getStats: () => request(`${BASE}/api/admin/stats`),
  getAllUsers: () => request(`${BASE}/api/admin/users`),
  getUserDetail: (id) => request(`${BASE}/api/admin/users/${id}`),
  toggleUserLock: (id) =>
    request(`${BASE}/api/admin/users/${id}/lock`, { method: "PATCH" }),
  searchUsersByEmail: (email) =>
    request(`${BASE}/api/admin/users/search?email=${encodeURIComponent(email)}`),
};

// ─── HELPERS (MAPPERS CHO FRONTEND) ──────────────────────────────────────────
export const mappers = {
  examSummary: (dto) => ({
    id: dto.id,
    title: dto.title,
    questions: dto.totalQuestions,
    status: dto.status?.toLowerCase(),
    createdAt: dto.createdAt,
    subject: dto.subject || "Chung",
    time: dto.timeLimit || 30,
    attempts: dto.attempts || 0,
    rating: dto.rating || 0,
  }),

  examPublic: (dto) => ({
    id: dto.id,
    title: dto.title,
    questions: dto.totalQuestions,
    subject: dto.categoryName || dto.subject || "Chung",
    status: dto.status?.toLowerCase() || "public",
    time: dto.timeLimit || 30,
    attempts: dto.attempts || 0,
    rating: dto.rating || 0,
    creatorName: dto.creatorName,
    createdAt: dto.createdAt,
    likes: dto.likes || 0,
  }),

  resultHistory: (dto) => ({
    id: dto.examId,
    resultId: dto.resultId,
    title: dto.examTitle,
    score: Math.round(dto.score * 10),
    date: dto.completedAt,
    status: dto.score >= 5 ? "Đạt" : "Không đạt",
    questions: dto.totalQuestions,
    subject: dto.subject || "Chung",
    time: 30,
    attempts: 0,
    rating: 0,
  }),

  question: (dto) => ({
    id: dto.id,
    q: dto.questionContent,
    opts: dto.options,
    ans: dto.answer
      ? ["A", "B", "C", "D"].indexOf(dto.answer.trim().toUpperCase())
      : 0,
    explanation: "",
  }),

  answersToDTO: (answers) =>
    Object.entries(answers).map(([qId, idx]) => ({
      questionId: parseInt(qId),
      selectedOption: ["A", "B", "C", "D"][idx] ?? "",
    })),
};