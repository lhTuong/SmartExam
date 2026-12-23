import { useState, useEffect } from "react";
import { authApi, notificationApi } from "../api.js";
import { useMobile } from "../hooks/useMobile.js";

function Header({ activePage, setPage, isLoggedIn, setIsLoggedIn, currentUser }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const isMobile = useMobile(900);

  useEffect(() => {
    if (isLoggedIn && currentUser?.id) {
      notificationApi.getUserNotifications(currentUser.id)
        .then(res => setNotifications(res || []))
        .catch(e => console.error("Lỗi lấy thông báo:", e));
    }
  }, [isLoggedIn, currentUser?.id]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleMarkAsRead = async (id) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (e) { console.error(e); }
  };

  const nav = [
    { id: "home",     label: "Trang chủ" },
    { id: "my-exams", label: "Bộ đề của bạn" },
    { id: "created",  label: "Đề đã tạo" },
    { id: "history",  label: "Lịch sử" },
    { id: "bank",     label: "Ngân hàng đề" },
  ];

  const handleLogout = async () => {
    try { await authApi.logout(); } catch(e) {}
    localStorage.removeItem("smartexam_userId");
    sessionStorage.removeItem("adminTab");
    setIsLoggedIn(false);
    setMenuOpen(false);
    setPage("home"); // Về trang chủ khi đăng xuất
  };

  return (
    <header className="sticky top-0 z-[100] bg-blue-500 border-b border-blue-600 shadow-md transition-all duration-300">
      <div className="max-w-[1400px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between">

        {/* --- TRÁI: LOGO --- */}
        <button 
          onClick={() => { setPage("home"); setMenuOpen(false); }} 
          className="flex items-center gap-2.5 group focus:outline-none flex-1 md:flex-none"
        >
          <div className="relative w-10 h-10 flex items-center justify-center transform group-hover:scale-105 transition-transform duration-300">
            <svg width="36" height="36" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <clipPath id="topHalfHeader">
                  <polygon points="0,0 40,0 40,17 0,29" />
                </clipPath>
                <clipPath id="bottomHalfHeader">
                  <polygon points="0,33 40,21 40,40 0,40" />
                </clipPath>
              </defs>
              <path d="M28 13C28 8.5 24.5 5 20 5C15.5 5 12 8.5 12 14C12 21 28 19 28 26C28 31.5 24.5 35 20 35C15.5 35 12 31.5 12 27" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" clipPath="url(#topHalfHeader)" />
              <path d="M28 13C28 8.5 24.5 5 20 5C15.5 5 12 8.5 12 14C12 21 28 19 28 26C28 31.5 24.5 35 20 35C15.5 35 12 31.5 12 27" stroke="#93c5fd" strokeWidth="7" strokeLinecap="round" clipPath="url(#bottomHalfHeader)" />
            </svg>
          </div>
          <div className="flex items-center ml-0.5">
            <span className="text-[22px] font-black text-white tracking-tight">Smart</span>
            <span className="text-[22px] font-medium text-blue-400 tracking-tight">Exam</span>
          </div>
        </button>

        {/* --- GIỮA: MENU ĐIỀU HƯỚNG --- */}
        {!isMobile && (
          <nav className="flex items-center justify-center gap-10 lg:gap-12 flex-1">
            {nav.map(n => {
              const isActive = activePage === n.id;
              return (
                <button 
                  key={n.id} 
                  onClick={() => setPage(n.id)} 
                  className={`group relative py-2 text-[16px] font-bold transition-all duration-300 hover:-translate-y-1 ${
                    isActive ? "text-white" : "text-blue-100 hover:text-white"
                  }`}
                >
                  {n.label}
                  <span className={`absolute left-1/2 -bottom-1 h-[2.5px] bg-white transition-all duration-300 -translate-x-1/2 rounded-full ${
                    isActive ? "w-full" : "w-0 group-hover:w-full"
                  }`}></span>
                </button>
              );
            })}
          </nav>
        )}

        {/* --- PHẢI: USER ACTIONS --- */}
        <div className="flex items-center justify-end gap-3 flex-1 md:flex-none">
          {!isMobile && isLoggedIn && (
            <div className="flex items-center gap-4">
              
              {/* Nút Thông Báo */}
              <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2.5 rounded-full border border-white/20 text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                  </svg>
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2 w-2 h-2 bg-red-400 rounded-full border border-blue-500"></span>
                  )}
                </button>

                {/* Dropdown Thông Báo */}
                {showNotifications && (
                  <div className="absolute top-full right-0 mt-3 w-80 bg-white rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] border border-slate-100 overflow-hidden z-50 animate-[slideDown_0.2s_ease-out]">
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                      <h3 className="font-bold text-slate-800">Thông báo</h3>
                      {unreadCount > 0 && (
                        <span className="bg-blue-100 text-blue-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          {unreadCount} mới
                        </span>
                      )}
                    </div>
                    <div className="max-h-[360px] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 text-sm">
                          Không có thông báo nào.
                        </div>
                      ) : (
                        notifications.map(notif => (
                          <div 
                            key={notif.id} 
                            className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3 ${!notif.isRead ? 'bg-blue-50/30' : ''}`}
                            onClick={() => !notif.isRead && handleMarkAsRead(notif.id)}
                          >
                            <div className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${!notif.isRead ? 'bg-blue-500' : 'bg-transparent'}`} />
                            <div>
                              <div className={`text-[13px] ${!notif.isRead ? 'font-bold text-slate-800' : 'font-medium text-slate-600'}`}>
                                {notif.title}
                              </div>
                              <div className="text-[12px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                                {notif.message}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-1.5 font-medium">
                                {new Date(notif.createdAt).toLocaleDateString("vi-VN", { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 🌟 NÚT CHUYỂN SANG TRANG PROFILE */}
              <button 
                onClick={() => setPage("profile")}
                className={`flex items-center gap-2.5 pl-4 border-l border-blue-400 text-left group transition-opacity ${activePage === "profile" ? "opacity-100" : "hover:opacity-80"}`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm group-hover:scale-105 transition-transform overflow-hidden ${activePage === "profile" ? "bg-white text-blue-600 shadow-inner" : "bg-white/20 border border-white/30"}`}>
                  {currentUser?.avatarUrl ? (
                    <img src={`http://localhost:8080${currentUser.avatarUrl}`} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    (currentUser?.name || "P")[0].toUpperCase()
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold text-white leading-tight max-w-[110px] truncate">
                    {currentUser?.name || "Người dùng"}
                  </span>
                  <span className="text-[11px] text-blue-100 font-medium mt-0.5 uppercase tracking-wider">
                    {currentUser?.role || "Học sinh"}
                  </span>
                </div>
              </button>
              
              {currentUser?.role === "ADMIN" && (
                <button onClick={() => setPage("admin")} className="p-2 rounded-lg border border-white/20 bg-white/10 text-white text-xs font-bold hover:bg-white/20 transition-colors">
                  ⚙️
                </button>
              )}

              <button onClick={handleLogout} className="px-6 py-2.5 rounded-xl bg-white text-blue-500 text-[14px] font-bold hover:bg-blue-50 transition-colors shadow-sm ml-2">
                Đăng xuất
              </button>
            </div>
          )}

          {!isMobile && !isLoggedIn && (
            <button onClick={() => setPage("login")} className="px-6 py-2.5 rounded-xl bg-white text-blue-500 text-[14px] font-bold hover:bg-blue-50 transition-colors shadow-sm">
              Đăng nhập
            </button>
          )}

          {isMobile && (
            <button 
              onClick={() => setMenuOpen(p => !p)} 
              className={`p-2 rounded-xl flex flex-col gap-1.5 transition-colors ${menuOpen ? 'bg-white/20' : 'hover:bg-white/10'}`}
            >
              <div className={`w-5 h-0.5 bg-white rounded-full transition-transform duration-300 ${menuOpen ? "rotate-45 translate-y-2" : ""}`} />
              <div className={`w-5 h-0.5 bg-white rounded-full transition-opacity duration-300 ${menuOpen ? "opacity-0" : ""}`} />
              <div className={`w-5 h-0.5 bg-white rounded-full transition-transform duration-300 ${menuOpen ? "-rotate-45 -translate-y-2" : ""}`} />
            </button>
          )}
        </div>
      </div>

      {isMobile && menuOpen && (
        <div className="bg-blue-600 border-t border-blue-500 px-4 pt-3 pb-5 shadow-2xl animate-[slideDown_0.2s_ease-out]">
          <div className="grid grid-cols-2 gap-2 mb-4">
            {nav.map(n => {
              const isActive = activePage === n.id;
              return (
                <button key={n.id} onClick={() => { setPage(n.id); setMenuOpen(false); }} className={`flex items-center justify-center p-3 rounded-xl text-[14px] font-bold transition-colors ${isActive ? "bg-white text-blue-500 shadow-sm" : "bg-blue-500 text-white border border-blue-400/50"}`}>
                  {n.label}
                </button>
              );
            })}
          </div>
          <div className="pt-4 border-t border-blue-400">
            {isLoggedIn ? (
              <div className="flex items-center justify-between">
                <button onClick={() => { setPage("profile"); setMenuOpen(false); }} className="flex items-center gap-3 text-left">
                  <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center text-white font-bold text-sm shadow-sm overflow-hidden">
                    {currentUser?.avatarUrl ? (
                      <img src={`http://localhost:8080${currentUser.avatarUrl}`} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      (currentUser?.name || "P")[0].toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{currentUser?.name || "Người dùng"}</div>
                    <div className="text-xs text-blue-100 font-medium">{currentUser?.email || ""}</div>
                  </div>
                </button>
                <button onClick={handleLogout} className="px-4 py-2.5 rounded-lg bg-white text-blue-500 text-xs font-bold shadow-sm">Thoát</button>
              </div>
            ) : (
              <button onClick={() => { setPage("login"); setMenuOpen(false); }} className="w-full py-3.5 rounded-xl bg-white text-blue-500 text-sm font-bold shadow-sm">🔑 Đăng nhập ngay</button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Header;