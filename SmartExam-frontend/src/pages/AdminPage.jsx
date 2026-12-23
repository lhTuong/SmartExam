import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Icon, Icons } from "../constants.jsx";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

// 🌟 IMPORT TRỰC TIẾP CÁC API TỪ FILE api.js
import { 
  examApi, 
  adminApi, 
  categoryApi, 
  reportApi, 
  notificationApi, 
  aiApi 
} from "../api.js";

// ==================== CUSTOM HOOK TỔNG HỢP DỮ LIỆU ====================
function useAdminData() {
  const [stats, setStats] = useState({});
  const [exams, setExams] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const [systemReports, setSystemReports] = useState([]);

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [examsRes, statsRes, catRes, usersRes, reportsRes, systemRes] = await Promise.allSettled([
        examApi.getPublic(),
        adminApi.getStats(),
        categoryApi.getAll(),
        adminApi.getAllUsers(),
        reportApi.getAllForAdmin(),
        reportApi.getSystemReportsForAdmin()
      ]);

      if (examsRes.status === "fulfilled") setExams(examsRes.value || []);
      if (statsRes.status === "fulfilled") setStats(statsRes.value || {});
      if (catRes.status === "fulfilled") setCategories(catRes.value || []);
      if (usersRes.status === "fulfilled") setUsers(usersRes.value || []);
      if (reportsRes.status === "fulfilled") setReports(reportsRes.value || []);
      if (systemRes.status === "fulfilled") setSystemReports(systemRes.value || []);
    } catch (e) {
      console.error("Lỗi khi kéo dữ liệu Admin:", e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const deleteExam = async (exam) => {
    try {
      await examApi.deleteMany([exam.id]);
      setExams(prev => prev.filter(e => e.id !== exam.id));
    } catch (error) {
      console.error("Lỗi xóa đề:", error);
    }
  };

  // 🌟 NÂNG CẤP: Nhận thêm biến selectedCategory
  const handleUpload = async (file, selectedCategory, onProgress, showToast) => {
    if (!file) return;
    onProgress(10);
    try {
      const aiRawJson = await aiApi.uploadFile(file);
      onProgress(55);

      let questions = [];
      try {
        if (typeof aiRawJson === "string") {
          questions = JSON.parse(aiRawJson.replace(/```json|```/g, "").trim());
        } else if (Array.isArray(aiRawJson)) {
          questions = aiRawJson;
        }
      } catch {}

      if (!Array.isArray(questions) || questions.length === 0) {
        throw new Error("AI không trích xuất được câu hỏi.");
      }

    // Sửa subject thành categoryId
const saved = await examApi.saveFull({
  title: file.name.replace(/\.[^/.]+$/, ""),
  categoryId: parseInt(selectedCategory), // Gắn ID danh mục
  questions,
  userId: null,
});

      onProgress(80);
      await examApi.updateStatus(saved.id, "Public");
      onProgress(100);
      
      return saved;
    } catch (err) {
      showToast("❌ Lỗi: " + err.message);
      throw err;
    }
  };

  return { 
    stats, exams, categories, users, reports, systemReports,
    loading, loadData, deleteExam, handleUpload 
  };
}

// ==================== MAIN COMPONENT ====================
export default function AdminPage({ currentUser }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(() => sessionStorage.getItem("adminTab") || "stats");
  const [search, setSearch] = useState("");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  const { 
    stats, exams, categories, users, reports, systemReports,
    loading, loadData, deleteExam, handleUpload 
  } = useAdminData();

  const handleSetTab = useCallback((tab) => {
    sessionStorage.setItem("adminTab", tab);
    setActiveTab(tab);
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  const filteredExams = exams.filter(e => {
    const s = search.toLowerCase();
    return e.title?.toLowerCase().includes(s) || String(e.id) === s || String(e.id).includes(s);
  });

  return (
    <div className="flex h-screen w-screen bg-slate-100 font-sans overflow-hidden">
      <Sidebar activeTab={activeTab} onTabChange={handleSetTab} currentUser={currentUser} onNavigate={navigate} reports={reports} systemReports={systemReports} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopNav onNavigate={navigate} search={search} onSearchChange={setSearch} />
        
        <main className="flex-1 overflow-y-auto p-8">
          {loading ? (
            <LoadingState />
          ) : (
            <>
              {activeTab === "stats" && <StatsView stats={stats} exams={exams} users={users} reports={reports} systemReports={systemReports} onTabChange={handleSetTab} />}
              {activeTab === "exams" && <ExamTableView exams={filteredExams} onDelete={setDeleteConfirm} onUploadClick={() => setShowUploadModal(true)} showToast={showToast} />}
              {activeTab === "categories" && <CategoriesView categories={categories} loadData={loadData} showToast={showToast} />}
              {activeTab === "reports" && <ReportsView stats={stats} />}
              {activeTab === "users" && <UsersView users={users} showToast={showToast} loadData={loadData} />}
              {activeTab === "notifications" && <NotificationsView users={users} showToast={showToast} />}
              {activeTab === "issues" && <IssuesView reports={reports} systemReports={systemReports} loadData={loadData} showToast={showToast} />}
            </>
          )}
        </main>
      </div>

      {showUploadModal && (
        <UploadModal 
          onClose={() => setShowUploadModal(false)} 
          categories={categories} // Truyền danh mục xuống Modal
          onUploadComplete={(exam) => {
            showToast(`✅ Đã thêm đề thi: ${exam.title}`);
            setShowUploadModal(false);
            loadData();
          }}
          handleUpload={handleUpload}
          showToast={showToast}
        />
      )}

      {deleteConfirm && (
        <DeleteConfirmModal 
          exam={deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={async () => {
            await deleteExam(deleteConfirm);
            setDeleteConfirm(null);
            showToast(`✅ Đã xóa đề thi: ${deleteConfirm.title}`);
          }}
        />
      )}

      {toast && <Toast message={toast} />}
    </div>
  );
}

// ==================== SIDEBAR ====================
function Sidebar({ activeTab, onTabChange, currentUser, onNavigate, reports, systemReports }) {
  const menuItems = [
    { id: "stats", label: "Dashboard", icon: Icons.book, enabled: true },
    { id: "exams", label: "Quản lý đề thi", icon: Icons.history, enabled: true },
    { id: "categories", label: "Quản lý danh mục", icon: Icons.settings, enabled: true },
    { id: "reports", label: "Báo cáo thống kê", icon: Icons.history, enabled: true },
    { id: "users", label: "Người dùng", icon: Icons.users, enabled: true },
    { id: "notifications", label: "Gửi thông báo", icon: Icons.users, enabled: true },
    { id: "issues", label: "Báo cáo sự cố", icon: Icons.close, enabled: true },
  ];

  const pendingReports = reports && reports.length > 0 
    ? reports.filter(r => {
        const s = (r.status || "").toUpperCase();
        return s === "CHƯA GIẢI QUYẾT" || s === "CHỜ XỬ LÝ" || s === "ĐANG XỬ LÝ";
      })
    : [];
  
  const pendingSystemReports = systemReports && systemReports.length > 0 
    ? systemReports.filter(r => {
        const s = (r.status || "").toUpperCase();
        return s === "CHƯA GIẢI QUYẾT" || s === "CHỜ XỬ LÝ" || s === "ĐANG XỬ LÝ";
      })
    : [];

  const hasPendingIssues = pendingReports.length > 0 || pendingSystemReports.length > 0;

  return (
    <aside className="w-72 bg-[#143d7a] text-white flex flex-col flex-shrink-0 z-50 border-r border-white/5 backdrop-blur-xl shadow-[4px_0_24px_rgba(0,0,0,0.08)]">
      <div className="py-2.5 flex justify-center border-b border-white/5 mt-4">
        <button onClick={() => onNavigate("/")} className="flex items-center gap-2.5 bg-transparent border-none cursor-pointer text-white">
          <SmartExamLogo />
          <span className="text-[24px] font-black tracking-tight">Smart<span className="font-medium text-[#93c5fd]">Exam</span></span>
        </button>
      </div>

      <div className="flex justify-center py-4 px-4 border-b border-white/5">
        <button
          onClick={() => onNavigate("/")}
          className="w-full max-w-[220px] flex items-center justify-center gap-2.5 px-4.5 py-3 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 border-none text-white text-sm font-bold cursor-pointer shadow-[0_4px_12px_rgba(37,99,235,0.25)] transition-all duration-200 hover:-translate-y-0.5"
        >
          <Icon path={Icons.arrowLeft} size={16} color="currentColor" /> Giao Diện Người Dùng
        </button>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto custom-scrollbar">
        {menuItems.map(item => (
          <button
            key={item.id}
            onClick={() => item.enabled && onTabChange(item.id)}
            className={`w-full px-7 py-3.5 flex items-center gap-3.5 text-left text-[15px] font-medium transition-all duration-200 ${
              activeTab === item.id 
                ? "bg-blue-500/20 border-l-4 border-blue-400 text-white font-bold" 
                : "bg-transparent border-l-4 border-transparent text-slate-300"
            } ${!item.enabled ? "cursor-not-allowed opacity-40" : "cursor-pointer hover:bg-white/5"}`}
          >
            <span className={activeTab === item.id ? "opacity-100" : "opacity-70"}>
               <Icon path={item.icon} size={18} color="currentColor" />
            </span>
            {item.label}
            {item.id === "issues" && hasPendingIssues && (
              <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse ml-auto shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span>
            )}
          </button>
        ))}
      </nav>

    </aside>
  );
}

// ==================== TOP NAVBAR ====================
function TopNav({ onNavigate, search, onSearchChange }) {
  const handleLogout = () => {
    localStorage.removeItem("smartexam_userId");
    sessionStorage.removeItem("adminTab");
    window.location.href = "/";
  };

  return (
    <header className="h-16 bg-[#143d7a] border-b border-white/5 flex items-center justify-between px-8 flex-shrink-0 z-40 shadow-sm">
      <div className="flex items-center gap-6">
        <div className="flex items-center bg-black/20 border border-white/10 rounded-lg px-4 py-2 w-[320px] transition-all focus-within:border-blue-400/50 focus-within:bg-black/30">
          <input 
            placeholder="Tìm Kiếm hệ thống..." 
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="border-none bg-transparent outline-none text-white text-[13.5px] w-full font-medium placeholder-slate-400" 
          />
          <Icon path={Icons.search} size={14} color="#94a3b8" />
        </div>
      </div>

      <div className="flex items-center gap-7">
        <div className="relative group cursor-pointer">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white/20 flex items-center justify-center overflow-hidden transition-transform group-hover:scale-105">
              <UserAvatarIcon small />
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2" className="transition-transform group-hover:rotate-180">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </div>
          
          <div className="absolute right-0 top-full mt-3 w-48 bg-white rounded-xl shadow-xl border border-slate-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 overflow-hidden transform origin-top-right scale-95 group-hover:scale-100">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
              <p className="text-xs text-slate-500 font-medium">Đăng nhập dưới tên</p>
              <p className="text-sm font-bold text-slate-800 truncate">Admin</p>
            </div>
            <div className="p-1.5">
              <button onClick={() => onNavigate("/profile")} className="w-full text-left px-3 py-2.5 text-[13px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-blue-600 rounded-lg transition-colors flex items-center gap-2">
                Hồ sơ cá nhân
              </button>
              <button onClick={handleLogout} className="w-full text-left px-3 py-2.5 text-[13px] font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors flex items-center gap-2 mt-1">
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

// ==================== CÁC VIEW DỮ LIỆU ====================

// 🌟 VIEW: QUẢN LÝ DANH MỤC ĐÃ ĐƯỢC NÂNG CẤP THÊM CHỨC NĂNG
function CategoriesView({ categories, loadData, showToast }) {
  const [showAddModal, setShowAddModal] = useState(false);

  // Xử lý Xóa danh mục
  const handleDelete = async (id) => {
    if(window.confirm("Bạn có chắc chắn muốn xóa danh mục này?")) {
      try {
        await categoryApi.delete(id);
        showToast("✅ Đã xóa danh mục thành công!");
        loadData();
      } catch(e) {
        showToast("❌ Không thể xóa danh mục này.");
      }
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 animate-[fadeIn_0.3s_ease]">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg text-slate-800 font-black">Danh Mục Môn Học</h3>
        <button 
          onClick={() => setShowAddModal(true)} 
          className="px-4 py-2 bg-blue-500 text-white text-[13px] font-bold rounded-lg shadow-sm hover:bg-blue-600 transition"
        >
          + Thêm Danh Mục
        </button>
      </div>

      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b-2 border-slate-100 text-slate-400 text-[12px] uppercase tracking-wider">
            <th className="py-3 px-4 font-bold">Mã DM</th>
            <th className="py-3 px-4 font-bold">Tên Danh Mục</th>
            <th className="py-3 px-4 font-bold">Trạng Thái</th>
            <th className="py-3 px-4 font-bold text-right">Thao Tác</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((c, i) => (
            <tr key={c.id || i} className="border-b border-slate-50 text-sm hover:bg-slate-50 transition-colors">
              <td className="py-4 px-4 font-bold text-slate-500">{c.id}</td>
              <td className="py-4 px-4 font-bold text-slate-800 flex items-center gap-2">{c.name}</td>
              <td className="py-4 px-4">
                <span className={`px-2.5 py-1 text-[11px] font-bold rounded-md uppercase tracking-wide ${c.active !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>
                  {c.active !== false ? 'Hoạt động' : 'Bảo trì'}
                </span>
              </td>
              <td className="py-4 px-4 text-right">
                <button onClick={() => handleDelete(c.id)} className="text-red-500 font-semibold text-[13px] hover:underline">Xóa</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {categories.length === 0 && <div className="text-center py-10 text-slate-400 font-medium">Chưa có danh mục nào.</div>}

      {/* Modal Thêm Danh Mục */}
      {showAddModal && (
        <AddCategoryModal 
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            showToast("✅ Đã thêm danh mục mới thành công!");
            loadData();
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
}

// 🌟 MODAL: THÊM DANH MỤC
function AddCategoryModal({ onClose, onSuccess, showToast }) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return alert("Vui lòng nhập tên danh mục!");
    setSaving(true);
    try {
      await categoryApi.create({ name, description: desc, active: true });
      onSuccess();
    } catch (e) {
      showToast("❌ Lỗi khi thêm danh mục: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[1000] backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-[400px] shadow-2xl animate-[fadeInUp_0.2s_ease-out]" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-black text-slate-800 mb-4">Thêm Danh Mục Mới</h3>
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-[13px] font-bold text-slate-600 mb-2">Tên danh mục</label>
            <input value={name} onChange={e => setName(e.target.value)} type="text" placeholder="VD: Lập trình Java..." className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 focus:border-blue-500 outline-none text-sm font-medium" />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-slate-600 mb-2">Mô tả (Tùy chọn)</label>
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows="3" placeholder="Nhập mô tả..." className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 focus:border-blue-500 outline-none text-sm font-medium resize-none"></textarea>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50">Hủy</button>
          <button onClick={handleSubmit} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-blue-500 font-bold text-white hover:bg-blue-600 disabled:opacity-50">
            {saving ? "Đang lưu..." : "Lưu danh mục"}
          </button>
        </div>
      </div>
    </div>
  );
}

// 🌟 MODAL: UPLOAD FILE ĐÃ CÓ CHỌN DANH MỤC (LƯU THEO ID)
function UploadModal({ onClose, onUploadComplete, handleUpload, showToast, categories }) {
  const [file, setFile] = useState(null);
  // 🌟 Dùng ID mặc định là "1" (Kiến thức chung) hoặc ID của danh mục đầu tiên
  const [selectedCategoryId, setSelectedCategoryId] = useState(categories?.[0]?.id || "1");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleConfirm = async () => {
    if (!file) return;
    setUploading(true);
    try {
      // 🌟 Truyền thẳng ID của danh mục (selectedCategoryId) xuống hàm xử lý
      const saved = await handleUpload(file, selectedCategoryId, setProgress, showToast);
      setTimeout(() => {
        setUploading(false);
        setProgress(0);
        onUploadComplete(saved);
      }, 400);
    } catch {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/75 flex items-center justify-center z-[1000] backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-3xl p-8 w-[460px] shadow-2xl animate-[fadeInUp_0.2s_ease-out]" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-black text-slate-900 mb-2">Tạo Đề Thi Mới (AI)</h2>
        <p className="text-sm text-slate-500 mb-4 font-medium">Tải lên tệp tài liệu, AI sẽ tự động phân tích và trích xuất câu hỏi.</p>
        
        <div onClick={() => document.getElementById("file-input").click()} className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer mb-5 transition-colors ${file ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-slate-50 hover:bg-slate-100"}`}>
          <input id="file-input" type="file" accept=".pdf,.docx,.doc,.txt" className="hidden" onChange={e => e.target.files[0] && setFile(e.target.files[0])} />
          {!file ? (
            <>
              <div className="text-4xl mb-2">📤</div>
              <div className="text-[14px] font-bold text-slate-800 mb-1">Bấm vào đây để tải file</div>
              <div className="text-xs text-slate-500 font-medium">Hỗ trợ PDF, DOCX, TXT (Tối đa 20MB)</div>
            </>
          ) : (
            <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-blue-200 shadow-sm">
              <span className="text-2xl">📄</span>
              <div className="text-left flex-1 min-w-0">
                <div className="text-[14px] font-bold text-slate-800 truncate">{file.name}</div>
                <div className="text-[12px] text-slate-500 font-medium">{(file.size / 1024).toFixed(0)} KB</div>
              </div>
            </div>
          )}
        </div>

        {/* 🌟 FORM CHỌN DANH MỤC TRƯỚC KHI TẢI LÊN */}
        <div className="mb-6">
          <label className="block text-[13px] font-bold text-slate-700 mb-2">Môn học / Lĩnh vực</label>
          <div className="relative">
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full appearance-none px-4 py-3 rounded-[14px] border-2 border-slate-100 bg-white text-[14px] font-bold text-slate-700 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all cursor-pointer shadow-sm"
            >
              <option value="1">Kiến thức chung</option>
              {/* 🌟 Hiển thị tên nhưng LƯU LẠI GIÁ TRỊ LÀ ID (c.id) */}
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
            </div>
          </div>
        </div>

        {uploading && (
          <div className="mb-6">
            <div className="flex justify-between mb-2">
              <span className="text-[13px] text-slate-600 font-bold">AI đang phân tích...</span>
              <span className="text-[13px] font-black text-blue-600">{progress}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border-2 border-slate-100 bg-white text-slate-600 font-bold hover:bg-slate-50 transition">Hủy bỏ</button>
          <button onClick={handleConfirm} disabled={!file || uploading} className="flex-[2] py-3 rounded-xl bg-blue-600 text-white font-black disabled:bg-slate-300 disabled:cursor-not-allowed hover:bg-blue-700 transition shadow-md shadow-blue-500/20">
            {uploading ? "Đang xử lý..." : " Bắt Đầu Tạo Đề"}
          </button>
        </div>
      </div>
    </div>
  );
}
function ReportsView({ stats }) {
  // Lấy dữ liệu biểu đồ 7 ngày gần nhất từ API
  const chartData = stats?.chartData || [];

  return (
    <div className="space-y-6 animate-[fadeIn_0.3s_ease]">
      <h2 className="text-2xl font-black text-slate-800">Báo Cáo Thống Kê Nâng Cao</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-500 text-2xl">👥</div>
          <div><div className="text-[13px] font-bold text-slate-400 uppercase tracking-wide mb-1">Tổng Người Dùng</div><div className="text-3xl font-black text-slate-800">{stats?.totalUsers || 0}</div></div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-500 text-2xl">📚</div>
          <div><div className="text-[13px] font-bold text-slate-400 uppercase tracking-wide mb-1">Tổng Đề Thi</div><div className="text-3xl font-black text-slate-800">{stats?.totalExams || 0}</div></div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-500 text-2xl">✍️</div>
          <div><div className="text-[13px] font-bold text-slate-400 uppercase tracking-wide mb-1">Lượt Làm Bài</div><div className="text-3xl font-black text-slate-800">{stats?.totalResults || 0}</div></div>
        </div>
      </div>
      
      <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
        <h3 className="text-[15px] font-black text-slate-800 mb-6 flex items-center gap-2">
           Biểu Đồ Tương Tác Trong Tuần 
        </h3>
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorResults" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dx={-10} />
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }}
                cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              <Area type="monotone" dataKey="users" name="Người dùng mới" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" />
              <Area type="monotone" dataKey="results" name="Lượt làm bài" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorResults)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function NotificationsView({ users, showToast }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState(["all"]);
  const [searchQuery, setSearchQuery] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    notificationApi.adminGetAll().then(res => {
      setHistory(res || []);
      setLoadingHistory(false);
    }).catch(err => {
      console.error(err);
      setLoadingHistory(false);
    });
  }, []);

  const displayUsers = users?.length > 0 ? users : [
    { id: "u1", name: "Nguyễn Văn A", email: "nguyenvana@gmail.com" },
    { id: "u2", name: "Trần Thị B", email: "tranthib@gmail.com" },
  ];
  
  const allUsersOption = { id: "all", name: " Tất cả người dùng hệ thống", email: "" };
  const combinedUsers = [allUsersOption, ...displayUsers];

  const filteredUsers = combinedUsers.filter(user => {
    if (user.id === "all") return true;
    const searchLower = searchQuery.toLowerCase();
    return (
      user.name.toLowerCase().includes(searchLower) ||
      (user.email && user.email.toLowerCase().includes(searchLower))
    );
  });

  const toggleUser = (id) => {
    if (id === "all") {
      setSelectedUsers(["all"]);
      setSearchQuery("");
    } else {
      let newSelections = selectedUsers.filter(u => u !== "all");
      if (newSelections.includes(id)) {
        newSelections = newSelections.filter(u => u !== id);
      } else {
        newSelections.push(id);
      }
      setSelectedUsers(newSelections.length > 0 ? newSelections : []);
    }
  };

  const getUserDisplayName = (user) => {
    if (user.id === "all") return user.name;
    return `${user.name} (${user.email || 'Chưa có email'})`;
  };

  const handleSend = async () => {
    if (!title || !content) return alert("Vui lòng nhập đầy đủ tiêu đề và nội dung!");
    if (selectedUsers.length === 0) return alert("Vui lòng chọn người nhận!");
    try {
      const targetIds = selectedUsers.includes("all") ? [] : selectedUsers.map(id => parseInt(id));
      await notificationApi.send({ title, message: content, userIds: targetIds });
      showToast(" Đã gửi thông báo thành công!");
      setTitle(""); setContent("");
      // Refresh history
      notificationApi.adminGetAll().then(res => setHistory(res || []));
    } catch (err) {
      showToast("⚠️ Đã xảy ra lỗi khi gửi.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-[fadeIn_0.3s_ease]">
      <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
        <h3 className="text-lg font-black text-slate-800 mb-6">Soạn Thông Báo Mới</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-[13px] font-bold text-slate-600 mb-2">Tiêu đề thông báo</label>
            <input value={title} onChange={e => setTitle(e.target.value)} type="text" placeholder="Nhập tiêu đề..." className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 focus:border-blue-500 focus:bg-white outline-none transition text-sm font-medium" />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-slate-600 mb-2">Nội dung chi tiết</label>
            <textarea value={content} onChange={e => setContent(e.target.value)} rows="4" placeholder="Nhập nội dung thông báo gửi đến người dùng..." className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 focus:border-blue-500 focus:bg-white outline-none transition text-sm font-medium resize-none"></textarea>
          </div>

          <div className="relative">
            <label className="block text-[13px] font-bold text-slate-600 mb-2">Đối tượng nhận thông báo</label>
            <div 
              onClick={() => setShowDropdown(!showDropdown)}
              className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer flex justify-between items-center transition"
            >
              <span className="text-sm font-medium text-slate-700">
                {selectedUsers.length === 0 ? "Chưa chọn người nhận..." : selectedUsers.includes("all") ? "Gửi cho tất cả người dùng" : `Đã chọn ${selectedUsers.length} người nhận`}
              </span>
              <span className={`text-slate-400 text-xs transition-transform ${showDropdown ? "rotate-180" : ""}`}>▼</span>
            </div>

            {showDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-80 overflow-hidden flex flex-col">
                <div className="p-3 border-b border-slate-200 bg-slate-50">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="🔍 Tìm theo tên hoặc email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition text-sm"
                    />
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  </div>
                </div>

                <div className="overflow-y-auto max-h-56">
                  {filteredUsers.map(user => (
                    <label key={user.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 cursor-pointer border-b border-slate-50 last:border-0">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 text-blue-600 rounded border-slate-300"
                        checked={selectedUsers.includes(user.id)}
                        onChange={() => toggleUser(user.id)}
                      />
                      <span className={`text-sm flex-1 ${user.id === 'all' ? 'font-bold text-slate-800' : 'font-medium text-slate-600'}`}>{getUserDisplayName(user)}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button onClick={handleSend} className="w-full py-3.5 bg-blue-500 text-white font-bold rounded-lg shadow-md shadow-blue-500/30 hover:bg-blue-600 transition mt-2">
             Gửi Thông Báo
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm flex flex-col h-[520px]">
        <h3 className="text-lg font-black text-slate-800 mb-4">Lịch Sử Thông Báo</h3>
        <div className="flex-1 overflow-y-auto pr-2 space-y-4">
          {loadingHistory ? (
            <div className="text-center py-10 text-slate-400 font-medium text-sm">Đang tải lịch sử...</div>
          ) : history.length === 0 ? (
            <div className="text-center py-10 text-slate-400 font-medium text-sm">Chưa có thông báo nào được gửi đi.</div>
          ) : (
            history.map((noti, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-white hover:shadow-md transition">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-slate-800 text-[14px]">{noti.title}</h4>
                  <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap bg-white px-2 py-1 rounded-md border border-slate-100">
                    {new Date(noti.createdAt).toLocaleString('vi-VN')}
                  </span>
                </div>
                <p className="text-[13px] text-slate-600 mb-3 leading-relaxed">{noti.message}</p>
                <div className="flex justify-between items-center text-[11px] font-bold border-t border-slate-200/60 pt-3">
                  <span className="text-blue-500 flex items-center gap-1">👤 Người gửi: Admin</span>
                  <span className="text-slate-500 bg-slate-200/50 px-2.5 py-1 rounded-md">
                    Đối tượng: {noti.global ? "Tất cả" : "Chọn lọc"}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function IssuesView({ reports, systemReports, loadData, showToast }) {
  const [issueTab, setIssueTab] = useState("web");
  const [updating, setUpdating] = useState(null);
  
  const displayReports = reports && reports.length > 0 ? reports : [];
  const displaySystemReports = systemReports && systemReports.length > 0 ? systemReports : [];

  const currentData = issueTab === "web" ? displaySystemReports : displayReports;

  const hasPendingWeb = displaySystemReports.some(r => {
    const s = (r.status || "CHƯA GIẢI QUYẾT").toUpperCase();
    return s === "CHƯA GIẢI QUYẾT" || s === "ĐANG XỬ LÝ";
  });
  const hasPendingExam = displayReports.some(r => {
    const s = (r.status || "CHƯA GIẢI QUYẾT").toUpperCase();
    return s === "CHƯA GIẢI QUYẾT" || s === "ĐANG XỬ LÝ";
  });

  const handleStatusChange = async (issue, newStatus) => {
    setUpdating(issue.reportId || issue.id);
    try {
      const type = issueTab === "web" ? "WEB" : issue.reportType;
      await reportApi.updateStatus(type, issue.reportId || issue.id, newStatus);
      if (showToast) showToast("✅ Cập nhật trạng thái thành công!");
      if (loadData) loadData(true);
    } catch (e) {
      if (showToast) showToast("❌ Lỗi: " + (e.message || "Không thể cập nhật"));
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 animate-[fadeIn_0.3s_ease]">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h3 className="text-lg font-black text-slate-800 flex items-center gap-2"> Danh Sách Sự Cố</h3>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button 
            onClick={() => setIssueTab("web")}
            className={`relative px-4 py-2 rounded-md text-[13px] font-bold transition-all ${issueTab === "web" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
          >
            Sự Cố Web
            {hasPendingWeb && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>}
          </button>
          <button 
            onClick={() => setIssueTab("exam")}
            className={`relative px-4 py-2 rounded-md text-[13px] font-bold transition-all ${issueTab === "exam" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
          >
            Sự Cố Bộ Đề
            {hasPendingExam && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-100 text-slate-400 text-[12px] uppercase tracking-wider">
              <th className="py-3 px-4 font-bold">Mã Lỗi</th>
              <th className="py-3 px-4 font-bold">Nội Dung Báo Cáo</th>
              <th className="py-3 px-4 font-bold">Thời Gian</th>
              <th className="py-3 px-4 font-bold">Trạng Thái</th>
            </tr>
          </thead>
          <tbody>
            {currentData.map((issue, i) => {
              const status = (issue.status || "CHƯA GIẢI QUYẾT").toUpperCase();
              let badgeColors = "bg-rose-100 text-rose-700";
              if (status === "ĐANG XỬ LÝ") badgeColors = "bg-orange-100 text-orange-700";
              if (status === "ĐÃ KHẮC PHỤC" || status === "RESOLVED") badgeColors = "bg-emerald-100 text-emerald-700";

              return (
                <tr key={i} className="border-b border-slate-50 text-sm hover:bg-slate-50 transition-colors">
                  <td className="py-4 px-4 font-bold text-slate-500">{issue.reportId || issue.id || `RP-${i}`}</td>
                  <td className="py-4 px-4">
                    <div className="font-bold text-slate-800 mb-0.5">{issue.description || issue.issueDescription || issue.reason}</div>
                    <div className="text-[12px] text-slate-400 mb-1.5">
                      Báo cáo bởi: {issue.reporterName || issue.user?.name || issue.reportedBy || "Ẩn danh"} 
                      {(issue.reporterEmail || issue.user?.email || issue.email) ? ` (${issue.reporterEmail || issue.user?.email || issue.email})` : ""}
                    </div>
                    {issue.targetId && (
                      <div className="text-[12px] text-blue-600 bg-blue-50 inline-block px-2 py-1.5 rounded-md border border-blue-100">
                        <span className="font-bold">Mã đề: #{issue.targetId}</span> • {issue.targetTitle}
                        <div className="mt-0.5 text-slate-500">Tác giả đề: <span className="font-bold text-slate-700">{issue.targetCreatorName || "Ẩn danh"} {issue.targetCreatorEmail ? `(${issue.targetCreatorEmail})` : (issue.targetCreatorId ? `(ID: ${issue.targetCreatorId})` : "")}</span></div>
                      </div>
                    )}
                  </td>
                  <td className="py-4 px-4 font-medium text-slate-500">{new Date(issue.createdAt || issue.date).toLocaleString('vi-VN')}</td>
                  <td className="py-4 px-4">
                    <select 
                      value={status}
                      disabled={updating === (issue.reportId || issue.id)}
                      onChange={(e) => handleStatusChange(issue, e.target.value)}
                      className={`px-2 py-1.5 text-[11px] font-bold rounded-md uppercase tracking-wide border-0 outline-none cursor-pointer appearance-none ${badgeColors} ${updating === (issue.reportId || issue.id) ? 'opacity-50' : ''}`}
                    >
                      <option value="CHƯA GIẢI QUYẾT" className="bg-white text-slate-800">CHƯA GIẢI QUYẾT</option>
                      <option value="ĐANG XỬ LÝ" className="bg-white text-slate-800">ĐANG XỬ LÝ</option>
                      <option value="ĐÃ KHẮC PHỤC" className="bg-white text-slate-800">ĐÃ KHẮC PHỤC</option>
                    </select>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {currentData.length === 0 && (
          <div className="text-center py-10 text-slate-400 font-medium text-sm">Tuyệt vời! Không có sự cố nào.</div>
        )}
      </div>
    </div>
  );
}

function StatsView({ stats, exams, users, reports, systemReports, onTabChange }) {
  const totalExams = stats?.totalExams ?? exams.length ?? 0;
  const totalUsers = stats?.totalUsers ?? users.length ?? 0;
  const totalUploads = stats?.totalUploads ?? exams.length ?? 0;
  const totalResults = stats?.totalResults ?? 0;

  const cards = [
    { label: "Tổng Đề Thi", value: totalExams, icon: Icons.book, gradient: "from-indigo-500 to-blue-500", targetTab: "exams" },
    { label: "Người Dùng", value: totalUsers, icon: Icons.users, gradient: "from-rose-500 to-orange-500", targetTab: "users" },
    { label: "Đề Thi Khởi Tạo", value: totalUploads, icon: Icons.upload, gradient: "from-teal-500 to-green-500", targetTab: "exams" },
    { label: "Lượt Làm Bài", value: totalResults, icon: Icons.history, gradient: "from-violet-500 to-blue-500", targetTab: "reports" },
  ];

  const latestUsers = users && users.length > 0 ? users.slice(-5).reverse() : [];
  
  const pendingExamReports = reports && reports.length > 0 
    ? reports.filter(r => {
        const s = (r.status || "").toUpperCase();
        return s === "CHƯA GIẢI QUYẾT" || s === "CHỜ XỬ LÝ" || s === "ĐANG XỬ LÝ";
      })
    : [];

  const pendingWebReports = systemReports && systemReports.length > 0 
    ? systemReports.filter(r => {
        const s = (r.status || "").toUpperCase();
        return s === "CHƯA GIẢI QUYẾT" || s === "CHỜ XỬ LÝ" || s === "ĐANG XỬ LÝ";
      })
    : [];

  const pendingReports = [...pendingWebReports, ...pendingExamReports].slice(0, 5);

  const monthlyData = stats?.monthlyChartData || [];

  return (
    <div className="animate-[fadeIn_0.3s_ease]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {cards.map((card, idx) => (
          <div key={idx} onClick={() => onTabChange && onTabChange(card.targetTab)} className={`bg-gradient-to-br ${card.gradient} rounded-xl p-6 text-white relative shadow-sm hover:-translate-y-1 transition-transform cursor-pointer`}>
            <div className="text-sm font-medium mb-2 opacity-90">{card.label}</div>
            <div className="text-3xl font-bold leading-tight">{card.value}</div>
            <div className="absolute bottom-5 right-6 opacity-30">
              <Icon path={card.icon} size={48} color="#fff" />
            </div>
          </div>
        ))}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Bảng Học Viên Mới Nhất */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <h3 className="text-base text-slate-800 mb-4 font-black flex items-center gap-2"> Học Viên Mới Nhất</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-100 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-2">Họ & Tên</th>
                  <th className="py-3 px-2">Email</th>
                  <th className="py-3 px-2 text-right">Quyền</th>
                </tr>
              </thead>
              <tbody>
                {latestUsers.length > 0 ? latestUsers.map((u, i) => (
                  <tr key={i} className="border-b border-slate-50 text-[13px] text-slate-600">
                    <td className="py-3 px-2 font-bold text-slate-800">{u.name || u.fullName}</td>
                    <td className="py-3 px-2 text-slate-500">{u.email}</td>
                    <td className="py-3 px-2 text-right">
                      <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold uppercase">{u.role === "ADMIN" ? "Admin" : "User"}</span>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="3" className="py-4 text-center text-slate-400">Không có dữ liệu</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bảng Sự Cố Chờ Xử Lý */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <h3 className="text-base text-slate-800 mb-4 font-black flex items-center gap-2"> Sự Cố Cần Xử Lý</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-100 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-2">Mã Lỗi</th>
                  <th className="py-3 px-2">Nội Dung</th>
                  <th className="py-3 px-2 text-right">Trạng Thái</th>
                </tr>
              </thead>
              <tbody>
                {pendingReports.length > 0 ? pendingReports.map((r, i) => (
                  <tr key={i} className="border-b border-slate-50 text-[13px] text-slate-600">
                    <td className="py-3 px-2 font-bold text-rose-500">{r.reportId || r.id}</td>
                    <td className="py-3 px-2 text-slate-700 truncate max-w-[150px]">{r.description || r.desc || r.reason || r.issueDescription}</td>
                    <td className="py-3 px-2 text-right">
                      <span className="px-2 py-1 bg-orange-100 text-orange-600 rounded text-[10px] font-bold uppercase">{r.status}</span>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="3" className="py-8 text-center text-slate-400">✅ Tuyệt vời! Không có sự cố nào cần xử lý.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm mb-4">
        <h3 className="text-[15px] font-black text-slate-800 mb-6 flex items-center gap-2">
           Biểu Đồ Tăng Trưởng Theo Tháng
        </h3>
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={monthlyData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorUsersMonth" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorExamsMonth" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dx={-10} />
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }}
                cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              <Area type="monotone" dataKey="users" name="Người Dùng Mới" stroke="#f97316" strokeWidth={3} fillOpacity={1} fill="url(#colorUsersMonth)" />
              <Area type="monotone" dataKey="exams" name="Đề Thi Khởi Tạo" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorExamsMonth)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function ExamTableView({ exams, onDelete, onUploadClick, showToast }) {
  const [localSearch, setLocalSearch] = useState("");
  const [detailExam, setDetailExam] = useState(null);
  const [loadingDetailId, setLoadingDetailId] = useState(null);

  const displayExams = exams.filter(e => {
    const s = localSearch.toLowerCase();
    return e.title?.toLowerCase().includes(s) || String(e.id) === s || String(e.id).includes(s);
  });

  const handleViewDetail = async (exam) => {
    setLoadingDetailId(exam.id);
    try {
      const detail = await examApi.getDetail(exam.id);
      setDetailExam(detail);
    } catch (e) {
      if (showToast) showToast("❌ Lỗi tải chi tiết đề thi: " + e.message);
      else alert("❌ Lỗi tải chi tiết đề thi: " + e.message);
    } finally {
      setLoadingDetailId(null);
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg text-slate-800 font-black">Danh sách đề thi ({displayExams.length})</h3>
        <div className="flex gap-3">
          <input 
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Tìm đề thi (Tên hoặc ID)..." 
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm bg-slate-50 outline-none focus:ring-2 focus:ring-blue-500/20 w-60 font-medium" 
          />
          <button onClick={onUploadClick} className="px-4 py-2 rounded-lg bg-blue-500 text-white text-[13px] font-bold shadow-sm shadow-blue-500/30 hover:bg-blue-600 transition">
            + Thêm Đề Thi Mới
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-full text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-100 text-slate-400 text-[12px] uppercase tracking-wider">
              {["ID Đề thi", "Tên Bộ Đề", "Số Câu Hỏi", "Trạng Thái", "Thao Tác"].map((th, i) => (
                <th key={i} className={`py-3 px-4 font-bold ${i === 4 ? 'text-right' : ''}`}>{th}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayExams.map((exam, index) => (
              <tr key={exam.id} className={`border-b border-slate-50 text-sm transition-colors hover:bg-slate-50`}>
                <td className="py-4 px-4 text-slate-400 font-bold">#{exam.id}</td>
                <td className="py-4 px-4 text-slate-800 font-bold">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center">
                      <Icon path={Icons.book} size={16} />
                    </div>
                    {exam.title}
                  </div>
                </td>
                <td className="py-4 px-4 text-slate-600 font-medium">{exam.totalQuestions || exam.questions || "?"} câu</td>
                <td className="py-4 px-4">
                  <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wide ${exam.status === "Public" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}>
                    {exam.status || "Public"}
                  </span>
                </td>
                <td className="py-4 px-4 text-right flex justify-end gap-3 items-center">
                  <button onClick={() => handleViewDetail(exam)} disabled={loadingDetailId === exam.id} className="text-blue-500 font-bold text-[13px] hover:underline transition disabled:opacity-50">
                    {loadingDetailId === exam.id ? "Đang tải..." : "Xem chi tiết"}
                  </button>
                  <button onClick={() => onDelete(exam)} className="text-red-500 font-bold text-[13px] hover:underline transition">
                    Xóa bỏ
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {displayExams.length === 0 && <div className="text-center py-16 text-slate-400 font-medium">Không tìm thấy dữ liệu.</div>}
      </div>

      {detailExam && <ExamDetailModal exam={detailExam} onClose={() => setDetailExam(null)} />}
    </div>
  );
}

function ExamDetailModal({ exam, onClose }) {
  if (!exam) return null;
  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[1000] backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[85vh] shadow-2xl flex flex-col animate-[fadeInUp_0.2s_ease-out] m-4" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center p-6 border-b border-slate-100 shrink-0">
          <div>
            <h3 className="text-xl font-black text-slate-800">{exam.title}</h3>
            <p className="text-sm text-slate-500 font-medium mt-1">
              ID: #{exam.id} • {exam.questions?.length || 0} câu hỏi • {exam.timeLimit || 30} phút • Danh mục: {exam.categoryName || exam.subject || "Chung"}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition">✕</button>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
          {exam.questions && exam.questions.length > 0 ? (
            <div className="space-y-6">
              {exam.questions.map((q, i) => {
                const correctIndex = ["A", "B", "C", "D"].indexOf(q.answer?.trim().toUpperCase());
                return (
                  <div key={i} className="bg-slate-50 p-5 rounded-xl border border-slate-100">
                    <div className="flex gap-3 mb-4">
                      <span className="w-8 h-8 shrink-0 flex items-center justify-center bg-blue-100 text-blue-600 font-black rounded-lg text-sm">{i + 1}</span>
                      <p className="text-[15px] font-bold text-slate-800 leading-relaxed mt-1">{q.questionContent}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-11">
                      {q.options && q.options.map((opt, optIdx) => {
                        const isCorrect = optIdx === correctIndex;
                        return (
                          <div key={optIdx} className={`p-3 rounded-lg border-2 text-[14px] font-medium flex items-start gap-3 ${isCorrect ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-600'}`}>
                            <span className={`w-5 h-5 shrink-0 flex items-center justify-center rounded-full text-[11px] font-bold mt-0.5 ${isCorrect ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                              {["A", "B", "C", "D"][optIdx]}
                            </span>
                            <span className="flex-1">{opt}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-400 font-medium">Không có dữ liệu câu hỏi.</div>
          )}
        </div>
        
        <div className="p-4 border-t border-slate-100 flex justify-end bg-slate-50 rounded-b-2xl shrink-0">
          <button onClick={onClose} className="px-6 py-2.5 rounded-xl bg-blue-500 font-bold text-white hover:bg-blue-600 transition shadow-sm">Đóng lại</button>
        </div>
      </div>
    </div>
  );
}

function DeleteConfirmModal({ exam, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 bg-slate-900/75 flex items-center justify-center z-[1000] backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-3xl p-8 w-[400px] text-center shadow-2xl animate-[fadeInUp_0.2s_ease-out]" onClick={e => e.stopPropagation()}>
        <div className="w-16 h-16 bg-red-50 text-red-500 border-4 border-red-100 rounded-full flex items-center justify-center text-2xl mx-auto mb-5">🗑️</div>
        <h3 className="text-xl font-black text-slate-900 mb-2">Xác nhận xóa?</h3>
        <p className="text-[14px] text-slate-500 mb-8 font-medium">Đề thi <b className="text-red-500">{exam.title}</b> sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể khôi phục.</p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border-2 border-slate-100 bg-white text-slate-600 font-bold hover:bg-slate-50 transition">Hủy</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 transition shadow-md shadow-red-500/20">Xóa ngay</button>
        </div>
      </div>
    </div>
  );
}

function Toast({ message }) {
  return (
    <div className="fixed bottom-8 right-8 bg-slate-800 text-white px-6 py-4 rounded-xl text-[14px] font-bold shadow-2xl z-[9999] border-l-4 border-blue-500 animate-[fadeInUp_0.3s_ease-out]">
      {message}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="text-center py-32">
      <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
      <p className="text-slate-500 text-[14px] font-bold">Đang tải dữ liệu hệ thống...</p>
    </div>
  );
}

function SmartExamLogo() {
  return (
    <svg width="36" height="36" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="topHalf"><polygon points="0,0 40,0 40,17 0,29" /></clipPath>
        <clipPath id="bottomHalf"><polygon points="0,33 40,21 40,40 0,40" /></clipPath>
      </defs>
      <path d="M28 13C28 8.5 24.5 5 20 5C15.5 5 12 8.5 12 14C12 21 28 19 28 26C28 31.5 24.5 35 20 35C15.5 35 12 31.5 12 27" stroke="#fff" strokeWidth="7" strokeLinecap="round" clipPath="url(#topHalf)" />
      <path d="M28 13C28 8.5 24.5 5 20 5C15.5 5 12 8.5 12 14C12 21 28 19 28 26C28 31.5 24.5 35 20 35C15.5 35 12 31.5 12 27" stroke="#5395e6" strokeWidth="7" strokeLinecap="round" clipPath="url(#bottomHalf)" />
    </svg>
  );
}

function UserAvatarIcon({ small = false }) {
  const size = small ? 18 : 36;
  const strokeWidth = small ? 2 : 1.5;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
      <circle cx="12" cy="7" r="4"></circle>
    </svg>
  );
}function UsersView({ users, showToast, loadData }) {
  const [searchEmail, setSearchEmail] = useState("");
  const [displayUsers, setDisplayUsers] = useState(users);
  const [isSearching, setIsSearching] = useState(false);
  const [detailUser, setDetailUser] = useState(null);

  const handleSearch = async () => {
    if (!searchEmail.trim()) {
      setDisplayUsers(users);
      return;
    }
    setIsSearching(true);
    try {
      const res = await adminApi.searchUsersByEmail(searchEmail);
      setDisplayUsers(res);
    } catch (e) {
      showToast("❌ Lỗi tìm kiếm: " + e.message);
    } finally {
      setIsSearching(false);
    }
  };

  const handleToggleLock = async (id, currentIsLocked) => {
    const actionStr = currentIsLocked ? "MỞ KHÓA" : "KHÓA";
    if (window.confirm(`Bạn có chắc chắn muốn ${actionStr} người dùng này?`)) {
      try {
        const res = await adminApi.toggleUserLock(id);
        showToast(`✅ ${res.message || "Thao tác thành công!"}`);
        setDisplayUsers(prev => prev.map(u => (u.id === id ? { ...u, isLocked: res.isLocked } : u)));
      } catch (e) {
        showToast("❌ Lỗi: " + e.message);
      }
    }
  };

  const handleViewDetail = async (id) => {
    try {
      const userDetail = await adminApi.getUserDetail(id);
      const localData = displayUsers.find(u => u.id === id);
      setDetailUser({ ...userDetail, isLocked: localData?.isLocked });
    } catch (e) {
      showToast("❌ Lỗi tải chi tiết: " + e.message);
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 animate-[fadeIn_0.3s_ease]">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h3 className="text-lg text-slate-800 font-black flex items-center gap-2"> Quản Lý Người Dùng ({displayUsers.length})</h3>
        <div className="flex gap-2 w-full sm:w-auto">
          <input 
            type="text" 
            placeholder="Nhập email..." 
            value={searchEmail} 
            onChange={(e) => setSearchEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="flex-1 sm:w-64 px-4 py-2 rounded-lg border border-slate-200 text-[13px] bg-slate-50 outline-none focus:border-blue-500 focus:bg-white transition-all"
          />
          <button 
            onClick={handleSearch}
            disabled={isSearching}
            className="px-4 py-2 rounded-lg bg-blue-50 text-blue-600 font-bold text-[13px] hover:bg-blue-100 transition whitespace-nowrap disabled:opacity-50"
          >
            {isSearching ? "Đang tìm..." : "Tìm Kiếm"}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-100 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <th className="py-3 px-2">Họ & Tên</th>
              <th className="py-3 px-2">Email</th>
              <th className="py-3 px-2 text-center">Vai Trò</th>
              <th className="py-3 px-2 text-center">Trạng Thái</th>
              <th className="py-3 px-2 text-right">Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            {displayUsers.map((u, i) => (
              <tr key={i} className="border-b border-slate-50 text-[13px] text-slate-600 hover:bg-slate-50 transition-colors">
                <td className="py-3 px-2 font-bold text-slate-800">{u.name || u.fullName}</td>
                <td className="py-3 px-2 text-slate-500">{u.email}</td>
                <td className="py-3 px-2 text-center">
                  <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold uppercase tracking-wider">{u.role === "ROLE_ADMIN" ? "Admin" : "User"}</span>
                </td>
                <td className="py-3 px-2 text-center">
                  <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${u.isLocked ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"}`}>
                    {u.isLocked ? "Đã Khóa" : "Hoạt Động"}
                  </span>
                </td>
                <td className="py-3 px-2 text-right flex justify-end gap-2">
                  <button onClick={() => handleViewDetail(u.id)} className="px-3 py-1.5 rounded-md bg-blue-50 text-blue-600 font-bold text-[11px] hover:bg-blue-100 transition">Chi Tiết</button>
                  {u.role !== "ROLE_ADMIN" && (
                    <button onClick={() => handleToggleLock(u.id, u.isLocked)} className={`px-3 py-1.5 rounded-md font-bold text-[11px] transition ${u.isLocked ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" : "bg-red-50 text-red-600 hover:bg-red-100"}`}>
                      {u.isLocked ? "Mở Khóa" : "Khóa"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {displayUsers.length === 0 && <div className="text-center py-10 text-slate-400 font-medium">Không tìm thấy người dùng nào.</div>}
      </div>

      {detailUser && <UserDetailModal user={detailUser} onClose={() => setDetailUser(null)} />}
    </div>
  );
}

function UserDetailModal({ user, onClose }) {
  if (!user) return null;
  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[1000] backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-[450px] shadow-2xl animate-[fadeInUp_0.2s_ease-out]" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-6">
          <h3 className="text-lg font-black text-slate-800">Chi Tiết Người Dùng</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt="avatar" className="w-16 h-16 rounded-full object-cover border border-slate-200" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-blue-500 text-2xl font-bold">
              {(user.name || user.fullName || "U").charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <div className="text-[16px] font-bold text-slate-800">{user.name || user.fullName}</div>
            <div className="text-[13px] text-slate-500">{user.email}</div>
          </div>
        </div>

        <div className="space-y-4 mb-6">
          <div className="flex justify-between text-[13px]">
            <span className="text-slate-500 font-medium">Vai trò:</span>
            <span className="font-bold text-slate-800">{user.role === "ROLE_ADMIN" || user.role === "ADMIN" ? "Admin" : "Học Viên"}</span>
          </div>
          <div className="flex justify-between text-[13px]">
            <span className="text-slate-500 font-medium">Số điện thoại:</span>
            <span className="font-bold text-slate-800">{user.phoneNumber || "Chưa cập nhật"}</span>
          </div>
          <div className="flex justify-between text-[13px]">
            <span className="text-slate-500 font-medium">Ngày sinh:</span>
            <span className="font-bold text-slate-800">{user.dateOfBirth || "Chưa cập nhật"}</span>
          </div>
          <div className="flex justify-between text-[13px]">
            <span className="text-slate-500 font-medium">Trạng thái:</span>
            <span className={`font-bold ${user.isLocked ? "text-red-500" : "text-emerald-500"}`}>{user.isLocked ? "Đã khóa" : "Đang hoạt động"}</span>
          </div>
        </div>
        
        <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-slate-100 font-bold text-slate-600 hover:bg-slate-200 transition">Đóng</button>
      </div>
    </div>
  );
}
