import { useState, useEffect, useRef } from "react";
import { authApi, examApi, customExamApi, userApi } from "../api.js";

function ProfilePage({ currentUser, setIsLoggedIn, setPage }) {
  const [profileTab, setProfileTab] = useState("about");
  
  // 🌟 Các state lưu trữ dữ liệu từ API
  const [createdCount, setCreatedCount] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [favorites, setFavorites] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);

  // 🌟 State cho chỉnh sửa hồ sơ
  const [userData, setUserData] = useState(currentUser || {});
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", phonenumber: "", dayOfBirth: "" });
  const [updating, setUpdating] = useState(false);
  
  // 🌟 State & Ref cho Upload Avatar
  const fileInputRef = useRef(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);

  // 🌟 Xử lý đổi Avatar
  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const updatedUser = await userApi.uploadAvatar(currentUser.id, file);
      setUserData(updatedUser);
      alert("✅ Cập nhật ảnh đại diện thành công!");
    } catch (err) {
      alert("❌ Lỗi khi tải ảnh lên: " + err.message);
    } finally {
      setUploadingAvatar(false);
      e.target.value = null; // reset input
    }
  };

  // 🌟 Hàm gọi API lấy dữ liệu thống kê
  useEffect(() => {
    if (!currentUser?.id) return;

    const fetchProfileData = async () => {
      setLoadingStats(true);
      try {
        // Lấy thông tin user đầy đủ từ DB
        const fullUser = await userApi.getById(currentUser.id).catch(() => null);
        if (fullUser) setUserData(fullUser);

        // 1. Tổng đề đã tạo (Gộp cả đề gốc và đề tùy chỉnh)
        const [customCreated, originalCreated] = await Promise.all([
          customExamApi.getByUser(currentUser.id).catch(() => []),
          examApi.getByUser(currentUser.id).catch(() => [])
        ]);
        setCreatedCount((customCreated?.length || 0) + (originalCreated?.length || 0));

        // 2. Tổng số lần thi
        const results = await userApi.getResults(currentUser.id).catch(() => []);
        setAttemptsCount(results?.length || 0);

        // 3. Kéo dữ liệu thả tim THẬT từ 2 bảng DB
        const [favPublic, favCustom] = await Promise.all([
          examApi.getFavorites(currentUser.id).catch(() => []),
          customExamApi.getFavorites(currentUser.id).catch(() => [])
        ]);
        
        // 🌟 DÁN NHÃN ĐỂ PHÂN BIỆT RÕ RÀNG TRÁNH TRÙNG ID
        const publicExams = (favPublic || []).map(e => ({ ...e, examType: 'PUBLIC' }));
        const customExams = (favCustom || []).map(e => ({ ...e, examType: 'CUSTOM' }));
        
        // Gộp mảng từ DB trả về
        setFavorites([...publicExams, ...customExams]);

      } catch (error) {
        console.error("Lỗi khi kết nối DB:", error);
      } finally {
        setLoadingStats(false);
      }
    };

    fetchProfileData();
  }, [currentUser, profileTab]); 

  // 🌟 HÀM HỦY TIM ĐÃ ĐƯỢC NÂNG CẤP
  const handleUnlike = async (examToUnlike) => {
    const targetId = examToUnlike.customExamId || examToUnlike.examId || examToUnlike.id;
    const previousFavorites = [...favorites]; 

    // Nhận diện đây là đề Custom hay Public dựa vào dữ liệu có sẵn
    const isCustomExam = examToUnlike.customExamId || examToUnlike.creatorName || examToUnlike.isCustom || examToUnlike.examType === 'CUSTOM';

    // Ẩn khỏi giao diện ngay lập tức
    setFavorites(prev => prev.filter(e => {
      const currentId = e.customExamId || e.examId || e.id;
      // Chỉ giữ lại những đề thi KHÁC id HOẶC KHÁC loại với cái vừa bấm
      return !(currentId === targetId && (
        (isCustomExam && e.examType === 'CUSTOM') || 
        (!isCustomExam && e.examType === 'PUBLIC')
      ));
    })); 

    try {
      // Gọi đúng API tương ứng để xóa trong Database
      if (isCustomExam) {
        await customExamApi.toggleFavorite(targetId, currentUser.id);
      } else {
        await examApi.toggleFavorite(targetId, currentUser.id);
      }
    } catch (error) { 
      console.error("Lỗi xóa tim:", error); 
      setFavorites(previousFavorites); // Trả lại giao diện nếu lỗi
      alert("Không thể gỡ thả tim lúc này. Vui lòng thử lại!");
    }
  };

  const handleLogout = async () => {
    try { await authApi.logout(); } catch(e) {}
    localStorage.removeItem("smartexam_userId");
    setIsLoggedIn(false);
    setPage("home");
  };

  const handleEditClick = () => {
    // Chuyển đổi dateOfBirth từ dd/MM/yyyy (Backend) sang yyyy-MM-dd (Input date)
    let formattedDobForInput = "";
    if (userData.dateOfBirth) {
      const parts = userData.dateOfBirth.split("/");
      if (parts.length === 3) {
        formattedDobForInput = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    }

    setEditForm({
      name: userData.name || "",
      phonenumber: userData.phoneNumber || "",
      dayOfBirth: formattedDobForInput
    });
    setShowEditModal(true);
  };

  const handleSaveProfile = async () => {
    if (!editForm.name.trim()) {
      alert("Tên không được để trống!");
      return;
    }
    setUpdating(true);

    // Chuyển đổi dayOfBirth từ yyyy-MM-dd (Input date) sang dd/MM/yyyy (Backend)
    let formattedDobForApi = editForm.dayOfBirth;
    if (formattedDobForApi && formattedDobForApi.includes("-")) {
      const parts = formattedDobForApi.split("-");
      if (parts.length === 3) {
         formattedDobForApi = `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
    }

    const payload = {
      name: editForm.name,
      phonenumber: editForm.phonenumber,
      dayOfBirth: formattedDobForApi
    };

    try {
      // Gọi API cập nhật
      const updatedUser = await userApi.updateProfile(currentUser.id, payload);
      setUserData(updatedUser);
      alert("✅ Cập nhật hồ sơ thành công!");
      setShowEditModal(false);
    } catch (e) {
      alert("❌ Lỗi khi cập nhật hồ sơ: " + e.message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f8faff] pb-12 animate-[fadeIn_0.3s_ease-out]">
      
      {/* --- PROFILE CONTAINER --- */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 relative pt-28 md:pt-32 z-10">
        <div className="bg-white rounded-[32px] shadow-sm border border-slate-100 p-6 md:p-10 mb-8 mt-4">

          {/* Phần Avatar & Action Buttons */}
          <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 mb-8">
            <div className="flex flex-col items-center md:items-start gap-4">
              
              <div className="relative">
                <div 
                  className="w-[120px] h-[120px] md:w-[140px] md:h-[140px] rounded-full bg-white border-4 border-white shadow-md relative -mt-24 md:-mt-28 cursor-pointer group flex items-center justify-center"
                  onClick={() => setShowAvatarMenu(!showAvatarMenu)}
                >
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-5xl md:text-6xl text-white font-black shadow-inner overflow-hidden relative">
                    {uploadingAvatar && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    )}
                    {userData.avatarUrl ? (
                      <img src={`http://localhost:8080${userData.avatarUrl}`} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span>{(userData?.name || currentUser?.name || "P")[0].toUpperCase()}</span>
                    )}
                    
                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                    </div>
                  </div>
                  
                  {/* Small camera icon at bottom right */}
                  <div className="absolute bottom-1 right-1 w-10 h-10 bg-slate-100 border-2 border-white rounded-full flex items-center justify-center text-slate-500 shadow-sm cursor-pointer z-20 hover:text-blue-500 hover:bg-slate-200 transition-colors">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                  </div>
                </div>

                <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleAvatarChange} />

                {/* Avatar Menu */}
                {showAvatarMenu && (
                  <div className="absolute top-10 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-[110%] w-56 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50 animate-[fadeIn_0.2s_ease-out]">
                    <button 
                      onClick={() => { setShowAvatarModal(true); setShowAvatarMenu(false); }}
                      className="w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-slate-50 transition-colors"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-500"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
                      <span className="text-sm font-bold text-slate-700">Xem ảnh đại diện</span>
                    </button>
                    <button 
                      onClick={() => { fileInputRef.current?.click(); setShowAvatarMenu(false); }}
                      className="w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-slate-50 transition-colors"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-500"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                      <span className="text-sm font-bold text-slate-700">Cập nhật ảnh đại diện</span>
                    </button>
                  </div>
                )}
                
                {/* Backdrop for closing menu */}
                {showAvatarMenu && (
                  <div className="fixed inset-0 z-40" onClick={() => setShowAvatarMenu(false)}></div>
                )}
              </div>

              <div className="text-center md:text-left mt-2">
                <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center justify-center md:justify-start gap-2 mb-1">
                  {userData.name || "Người dùng"}
                  <svg className="w-6 h-6 text-blue-500" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-1.9 14.7L6 12.6l1.5-1.5 2.6 2.6 6.4-6.4 1.5 1.5-7.9 7.9z"/></svg>
                </h1>
                <p className="text-[15px] text-slate-500 font-medium">{userData.email || "Chưa cập nhật email"}</p>
              </div>
            </div>

            <div className="flex justify-center md:justify-end gap-3 w-full md:w-auto">
              <button onClick={handleLogout} className="px-6 py-2.5 rounded-xl bg-slate-100 text-[14px] font-bold text-slate-600 hover:bg-slate-200 transition-colors">
                Đăng xuất
              </button>
              <button onClick={handleEditClick} className="px-6 py-2.5 rounded-xl bg-blue-50 text-[14px] font-bold text-blue-600 hover:bg-blue-100 transition-colors shadow-sm">
                Chỉnh sửa hồ sơ
              </button>
            </div>
          </div>

          {/* 🌟 CÁC CHỈ SỐ (STATS) */}
          <div className="flex justify-center md:justify-start gap-12 mb-10 pb-10 border-b border-slate-100">
            <div className="flex flex-col items-center md:items-start">
              <span className="text-3xl font-black text-slate-800 tracking-tight">
                {loadingStats ? "..." : createdCount}
              </span>
              <span className="text-[12px] font-bold text-slate-400 uppercase tracking-wider mt-1">Đề đã tạo</span>
            </div>
            <div className="flex flex-col items-center md:items-start">
              <span className="text-3xl font-black text-slate-800 tracking-tight">
                {loadingStats ? "..." : attemptsCount}
              </span>
              <span className="text-[12px] font-bold text-slate-400 uppercase tracking-wider mt-1">Lần thi</span>
            </div>
            <div className="flex flex-col items-center md:items-start">
              <span className="text-3xl font-black text-slate-800 tracking-tight text-rose-500">
                {loadingStats ? "..." : favorites.length}
              </span>
              <span className="text-[12px] font-bold text-slate-400 uppercase tracking-wider mt-1">Đã thả tim</span>
            </div>
          </div>

          <div className="flex gap-8 border-b border-slate-100 mb-6 px-2">
            <button onClick={() => setProfileTab("about")} className={`pb-4 border-b-4 text-[15px] font-bold transition-colors ${profileTab === 'about' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600 hover:border-slate-200'}`}>
              Giới thiệu chung
            </button>
            <button onClick={() => setProfileTab("likes")} className={`pb-4 border-b-4 text-[15px] font-bold transition-colors ${profileTab === 'likes' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600 hover:border-slate-200'}`}>
              Đề thi đã thả tim ({favorites.length})
            </button>
          </div>

          <div className="px-2 min-h-[300px]">
            
            {/* 🌟 TAB LIKES */}
            {profileTab === "likes" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {loadingStats ? (
                  <div className="col-span-2 text-center py-10 text-slate-400 font-medium">Đang tải danh sách...</div>
                ) : favorites.length === 0 ? (
                  <div className="col-span-2 text-center py-10 text-slate-400 font-medium">Bạn chưa thả tim đề thi nào.</div>
                ) : (
                  favorites.map((exam, index) => {
                    const colors = [
                      { bg: "bg-blue-50", text: "text-blue-500", hover: "group-hover:bg-blue-500", icon: "🚀" },
                      { bg: "bg-purple-50", text: "text-purple-500", hover: "group-hover:bg-purple-500", icon: "🏛️" },
                      { bg: "bg-emerald-50", text: "text-emerald-500", hover: "group-hover:bg-emerald-500", icon: "💻" },
                      { bg: "bg-orange-50", text: "text-orange-500", hover: "group-hover:bg-orange-500", icon: "📚" },
                    ];
                    const theme = colors[index % colors.length];
                    
                    // 🌟 CẬP NHẬT TẠO KEY CHUẨN
                    const isCustomExam = exam.customExamId || exam.creatorName || exam.isCustom || exam.examType === 'CUSTOM';
                    const uniqueKey = `fav-${isCustomExam ? 'custom' : 'public'}-${exam.customExamId || exam.examId || exam.id}-${index}`;
                    
                    return (
                      <div key={uniqueKey} className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-slate-100 hover:border-blue-200 hover:shadow-md transition-all cursor-pointer group">
                        <div className={`w-14 h-14 rounded-[16px] flex items-center justify-center text-2xl transition-colors ${theme.bg} ${theme.text} ${theme.hover} group-hover:text-white`}>
                          {theme.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-[15px] font-black text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                            {exam.title || exam.examTitle || "Đề thi không có tiêu đề"}
                          </h4>
                          <p className="text-[13px] text-slate-500 font-medium mt-0.5">
                            {exam.subject || "Kiến thức chung"} • {exam.totalQuestions || exam.questions || 0} câu
                          </p>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleUnlike(exam); }} 
                          className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 hover:bg-rose-100 transition-colors"
                        >
                          <svg className="w-5 h-5 fill-current stroke-current" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB ABOUT */}
            {profileTab === "about" && (
              <div className="max-w-3xl space-y-6 animate-[fadeIn_0.2s_ease-out]">
                <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100">
                   <p className="text-[15px] text-slate-700 leading-relaxed font-medium">
                      Chào mừng bạn đến với trang cá nhân. Tại đây bạn có thể theo dõi tiến độ luyện thi, các đề thi đã tạo và xem lại những đề thi hay mà bạn đã lưu (thả tim) trên hệ thống SmartExam.
                   </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                  <div>
                    <h5 className="text-[13px] font-black text-slate-400 uppercase tracking-widest mb-4">Thông tin liên hệ</h5>
                    <div className="space-y-4">
                       <div className="flex items-center gap-4 text-[14.5px] text-slate-700 font-medium">
                          <span className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 text-slate-500 flex items-center justify-center shadow-sm">✉️</span> 
                          {userData.email || "Chưa cập nhật email"}
                       </div>
                       <div className="flex items-center gap-4 text-[14.5px] text-slate-700 font-medium">
                          <span className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 text-slate-500 flex items-center justify-center shadow-sm">📞</span> 
                          {userData.phoneNumber || "Chưa cập nhật số điện thoại"}
                       </div>
                       <div className="flex items-center gap-4 text-[14.5px] text-slate-700 font-medium">
                          <span className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 text-slate-500 flex items-center justify-center shadow-sm">🎂</span> 
                          {userData.dateOfBirth ? `Sinh ngày: ${userData.dateOfBirth}` : "Chưa cập nhật ngày sinh"}
                       </div>
                    </div>
                  </div>
                  
                  <div>
                    <h5 className="text-[13px] font-black text-slate-400 uppercase tracking-widest mb-4">Quyền hạn</h5>
                    <div className="flex gap-3">
                       <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-slate-600 font-bold text-sm shadow-sm">
                         {currentUser?.role === "ADMIN" ? "🛡️ Quản trị viên" : "👨‍🎓 Học sinh / Người dùng"}
                       </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* 🌟 MODAL CHỈNH SỬA HỒ SƠ */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-md overflow-hidden animate-[slideUp_0.3s_ease-out]">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Chỉnh sửa hồ sơ</h2>
              <button onClick={() => setShowEditModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-rose-100 hover:text-rose-600 transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            
            <div className="p-6 flex flex-col gap-5">
              <div>
                <label className="block text-[13px] font-bold text-slate-500 uppercase tracking-wider mb-2">Họ và tên</label>
                <input 
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:outline-none transition-colors text-slate-700 font-medium"
                  placeholder="Nhập họ tên của bạn"
                />
              </div>

              <div>
                <label className="block text-[13px] font-bold text-slate-500 uppercase tracking-wider mb-2">Số điện thoại</label>
                <input 
                  type="text"
                  value={editForm.phonenumber}
                  onChange={(e) => setEditForm({...editForm, phonenumber: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:outline-none transition-colors text-slate-700 font-medium"
                  placeholder="Ví dụ: 0987654321"
                />
              </div>

              <div>
                <label className="block text-[13px] font-bold text-slate-500 uppercase tracking-wider mb-2">Ngày sinh</label>
                <input 
                  type="date"
                  value={editForm.dayOfBirth}
                  onChange={(e) => setEditForm({...editForm, dayOfBirth: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:outline-none transition-colors text-slate-700 font-medium"
                />
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button 
                onClick={() => setShowEditModal(false)}
                className="px-6 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-200 transition-colors"
                disabled={updating}
              >
                Hủy bỏ
              </button>
              <button 
                onClick={handleSaveProfile}
                disabled={updating}
                className="flex-1 py-3.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-bold transition-all shadow-md shadow-blue-500/20 flex items-center justify-center"
              >
                {updating ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🌟 MODAL XEM ẢNH ĐẠI DIỆN */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]" onClick={() => setShowAvatarModal(false)}>
          <div className="relative max-w-5xl w-full flex justify-center items-center" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowAvatarModal(false)} className="absolute -top-12 right-0 md:-top-6 md:-right-12 w-12 h-12 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-rose-500 hover:scale-110 transition-all shadow-lg backdrop-blur-sm z-10">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            <div className="relative flex items-center justify-center w-full">
              {userData.avatarUrl ? (
                <img src={`http://localhost:8080${userData.avatarUrl}`} alt="Avatar" className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl animate-[slideUp_0.3s_ease-out]" />
              ) : (
                <div className="w-[300px] h-[300px] md:w-[400px] md:h-[400px] rounded-full overflow-hidden border-4 border-white/20 shadow-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-7xl md:text-9xl font-black text-white animate-[slideUp_0.3s_ease-out]">
                  <span>{(userData?.name || currentUser?.name || "P")[0].toUpperCase()}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default ProfilePage;