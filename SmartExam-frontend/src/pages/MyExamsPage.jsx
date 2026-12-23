import { useState, useEffect } from "react";
import { Icons, Icon } from "../constants.jsx";
import { examApi, aiApi, categoryApi, mappers } from "../api.js";
import { ExamGrid } from "../components/ExamCard.jsx";

function MyExamsPage({ onCreateExam, onPractice, onEditExam, currentUser, onExamCreated }) {
  const [search, setSearch] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isPublic, setIsPublic] = useState(null);
  const [creating, setCreating] = useState(false);
  const [done, setDone] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [savedExam, setSavedExam] = useState(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState("1");
  const [categoriesList, setCategoriesList] = useState([]);

  const [exams, setExams] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isDeleteMode, setIsDeleteMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) { alert("Vui lòng chọn ít nhất 1 bộ đề để xóa!"); return; }
    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedIds.length} bộ đề này không? Hành động này không thể hoàn tác.`)) return;

    try {
      await examApi.deleteMany(selectedIds);
      setExams((prev) => prev.filter((e) => !selectedIds.includes(e.id)));
      setIsDeleteMode(false);
      setSelectedIds([]);
    } catch (err) { alert("Lỗi xóa bộ đề: " + err.message); }
  };

  useEffect(() => {
    if (!currentUser?.id) return;
    examApi.getByUser(currentUser.id)
      .then((data) => setExams(data.map(mappers.examSummary)))
      .catch(console.error)
      .finally(() => setLoadingExams(false));
      
    categoryApi.getAll()
      .then(data => {
        if (Array.isArray(data)) setCategoriesList(data);
      })
      .catch(console.error);
  }, [currentUser]);

  const handleToggleStatus = async (exam) => {
    const newStatus = exam.targetStatus ? (exam.targetStatus === "public" ? "Public" : "Private") : (exam.status === "public" ? "Private" : "Public");
    try {
      await examApi.updateStatus(exam.id, newStatus);
      setExams((prev) => prev.map((e) => e.id === exam.id ? { ...e, status: newStatus.toLowerCase() } : e));
    } catch (err) { alert("Lỗi đổi trạng thái: " + err.message); }
  };

  const handleDelete = async (exam) => {
    try {
      await examApi.deleteMany([exam.id]);
      setExams((prev) => prev.filter((e) => e.id !== exam.id));
      setDeleteConfirm(null);
    } catch (err) { alert("Lỗi xóa: " + err.message); }
  };

  const filtered = exams.filter((e) => e.title.toLowerCase().includes(search.toLowerCase()) || (e.subject || "").toLowerCase().includes(search.toLowerCase()));

  const ACCEPTED = [".pdf", ".docx", ".doc", ".txt"];
  const MAX_MB = 20;

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const ext = "." + f.name.split(".").pop().toLowerCase();
    if (!ACCEPTED.includes(ext)) { alert(`Chỉ chấp nhận: ${ACCEPTED.join(", ")}`); return; }
    if (f.size > MAX_MB * 1024 * 1024) { alert(`File tối đa ${MAX_MB}MB`); return; }
    setUploadedFile(f);
    setDone(false); setIsPublic(null); setAiProgress(0); setShowShareModal(true); setSelectedCategoryId("1");
  };

  const handleConfirmCreate = async () => {
    if (isPublic === null) return;
    setShowShareModal(false); setCreating(true); setAiProgress(10);
    try {
      const aiRawJson = await aiApi.upload(uploadedFile);
      setAiProgress(55);
      let questions;
      try { questions = JSON.parse(aiRawJson); } catch { questions = aiRawJson; }
      const saved = await examApi.saveFull({ title: uploadedFile.name.replace(/\.[^/.]+$/, ""), categoryId: parseInt(selectedCategoryId), questions: Array.isArray(questions) ? questions : [], userId: currentUser?.id });
      setAiProgress(80);
      await examApi.updateStatus(saved.id, isPublic ? "Public" : "Private");
      setAiProgress(100);
      if (currentUser?.id) examApi.getByUser(currentUser.id).then((data) => setExams(data.map(mappers.examSummary))).catch(console.error);
      setTimeout(() => {
        setCreating(false); setDone(true);
        setSavedExam({ ...saved, title: saved.title || uploadedFile.name.replace(/\.[^/.]+$/, ""), subject: saved.subject || "Chung", questions: saved.totalQuestions || 10, time: 30, attempts: 0, rating: 0 });
        if (onExamCreated) onExamCreated();
      }, 300);
    } catch (err) { console.error("Lỗi tạo đề:", err); setCreating(false); alert("Lỗi tạo đề: " + err.message); }
  };

  const fmt = (b) => b > 1024 * 1024 ? (b / 1024 / 1024).toFixed(1) + " MB" : (b / 1024).toFixed(0) + " KB";
  const getExt = (name) => name?.split(".").pop().toLowerCase();

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-12 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
        <div>
          <h1 className="text-[28px] font-black text-slate-800 tracking-tight flex items-center gap-2 mb-1">
            Bộ đề của bạn
          </h1>
          <p className="text-sm font-medium text-slate-500">
            {filtered.length} bộ đề • Cập nhật gần nhất: hôm nay
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-1 md:w-[260px]">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
              <Icon path={Icons.search} size={15} color="currentColor" />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm bộ đề..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-blue-500 outline-none text-[13px] font-medium transition-colors shadow-sm"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <Icon path={Icons.close} size={14} color="currentColor" />
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5">
            {isDeleteMode ? (
              <div className="flex gap-2">
                <button onClick={() => { setIsDeleteMode(false); setSelectedIds([]); }} className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-bold hover:bg-slate-50 transition-colors">
                  Hủy
                </button>
                <button onClick={handleBulkDelete} className="px-4 py-2.5 rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-colors shadow-sm shadow-red-500/20">
                  Xóa ({selectedIds.length})
                </button>
              </div>
            ) : (
              <button onClick={() => setIsDeleteMode(true)} className="px-4 py-2.5 rounded-xl bg-red-50 text-red-500 border border-red-100 text-sm font-bold hover:bg-red-100 transition-colors">
                Xóa bộ đề
              </button>
            )}
            
            <input id="myexams-file-input" type="file" accept=".pdf,.docx,.doc,.txt" className="hidden" onChange={handleFileChange} />
            <button onClick={() => document.getElementById("myexams-file-input").click()} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-[13px] font-bold hover:bg-blue-700 transition-colors flex items-center gap-1.5 shadow-md shadow-blue-500/30">
              <Icon path={Icons.plus} size={16} color="#fff" /> Tạo đề thi
            </button>
          </div>
        </div>
      </div>

      {/* AI Processing / Done States */}
      {creating && (
        <div className="mb-8 p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-center gap-4 max-w-md shadow-sm">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin shrink-0" />
          <div className="flex-1">
            <div className="text-sm font-bold text-blue-700 mb-2">AI đang xử lý... {Math.min(Math.round(aiProgress), 100)}%</div>
            <div className="h-1.5 bg-blue-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-300" style={{ width: `${Math.min(aiProgress, 100)}%` }} />
            </div>
          </div>
        </div>
      )}
      
      {done && (
        <div className="mb-8 p-4 bg-green-50 border border-green-200 rounded-2xl flex items-center justify-between flex-wrap gap-4 max-w-2xl shadow-sm animate-[fadeInUp_0.3s_ease]">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{isPublic ? "🌐" : "🔒"}</span>
            <div>
              <span className={`text-sm font-bold ${isPublic ? 'text-green-700' : 'text-purple-700'}`}>Đã thêm bộ đề thành công!</span>
              <button onClick={() => { setDone(false); setUploadedFile(null); setIsPublic(null); setSavedExam(null); document.getElementById("myexams-file-input").value = ""; }} className="ml-3 text-xs text-slate-500 hover:text-slate-800 underline">
                Thêm nữa
              </button>
            </div>
          </div>
          {savedExam && (
            <button onClick={() => onPractice(savedExam, "practice")} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-500 text-white font-bold text-sm shadow-md shadow-green-500/30 hover:-translate-y-0.5 transition-transform flex items-center gap-2">
              📝 Luyện đề ngay →
            </button>
          )}
        </div>
      )}

      {/* Grid or Empty State */}
      {filtered.length === 0 ? (
        <div className="text-center py-28 bg-white border border-slate-100 rounded-3xl shadow-sm">
          {/* TRẢ LẠI KÍNH LÚP 🔍 */}
          <div className="text-7xl mb-5">🔍</div>
          <div className="text-xl font-bold text-slate-700 mb-2">Không tìm thấy kết quả</div>
          <p className="text-sm text-slate-500 max-w-md mx-auto">Thử tìm với từ khoá khác hoặc tải file lên để tạo thêm bộ đề mới nhé.</p>
        </div>
      ) : (
        <ExamGrid exams={filtered} onCreateExam={onCreateExam} onPractice={onPractice} onToggleStatus={handleToggleStatus} onEditExam={onEditExam} onDelete={(exam) => setDeleteConfirm(exam)} isDeleteMode={isDeleteMode} selectedIds={selectedIds} onToggleSelect={handleToggleSelect} />
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[2000] p-4">
          <div className="bg-white rounded-[32px] p-8 w-full max-w-[440px] relative shadow-2xl animate-[fadeInUp_0.2s_ease-out]">
            <div className="absolute top-0 left-0 right-0 h-2 bg-blue-500 rounded-t-[32px]" />
            <button onClick={() => { setShowShareModal(false); setUploadedFile(null); document.getElementById("myexams-file-input").value = ""; }} className="absolute top-6 right-6 p-2 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
              <Icon path={Icons.close} size={16} color="#64748b" />
            </button>

            <div className="flex items-center gap-4 mb-6 mt-2">
              <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-xl flex items-center justify-center shadow-inner">
                <Icon path={Icons.plus} size={20} color="currentColor" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-800">Tạo đề thi</h3>
                <p className="text-[13px] text-slate-500 font-medium mt-0.5">Thiết lập thông tin đề thi</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 mb-5 bg-slate-50 border border-slate-100 rounded-xl">
              <span className="text-3xl">{getExt(uploadedFile?.name) === "pdf" ? "📄" : "📝"}</span>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold text-slate-800 truncate">{uploadedFile?.name}</div>
                <div className="text-[12px] text-slate-500 font-medium">{uploadedFile && fmt(uploadedFile.size)}</div>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-[13px] font-bold text-slate-700 mb-2">Môn học / Lĩnh vực</label>
              <div className="relative">
                <select
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  className="w-full appearance-none px-4 py-3 rounded-[14px] border-2 border-slate-100 bg-white text-[14px] font-bold text-slate-700 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all cursor-pointer shadow-sm"
                >
                  <option value="1">Kiến thức chung</option>
                  {categoriesList.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                </div>
              </div>
            </div>

            <div className="mb-8 space-y-3">
              {[
                { val: true, icon: "🌐", label: "Chia sẻ công khai", desc: "Mọi người có thể luyện tập" },
                { val: false, icon: "🔒", label: "Chỉ mình tôi", desc: "Lưu vào thư viện cá nhân" },
              ].map(opt => (
                <button 
                  key={String(opt.val)} 
                  onClick={() => setIsPublic(opt.val)} 
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all ${isPublic === opt.val ? "border-blue-500 bg-blue-50" : "border-slate-100 bg-white hover:border-slate-200"}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${isPublic === opt.val ? "bg-blue-500 text-white shadow-md shadow-blue-500/30" : "bg-slate-50 text-slate-400"}`}>
                    {opt.icon}
                  </div>
                  <div className="flex-1">
                    <div className={`font-black text-[14px] ${isPublic === opt.val ? "text-blue-600" : "text-slate-700"}`}>{opt.label}</div>
                    <div className={`text-[12px] font-medium mt-0.5 ${isPublic === opt.val ? "text-blue-500/70" : "text-slate-500"}`}>{opt.desc}</div>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isPublic === opt.val ? "border-blue-500" : "border-slate-300"}`}>
                    {isPublic === opt.val && <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button onClick={() => { setShowShareModal(false); setUploadedFile(null); document.getElementById("myexams-file-input").value = ""; }} className="flex-1 py-3.5 rounded-xl border-2 border-slate-100 bg-white text-slate-500 font-bold hover:bg-slate-50 transition-colors">
                Hủy
              </button>
              <button onClick={handleConfirmCreate} disabled={isPublic === null} className={`flex-[2] py-3.5 rounded-xl text-white font-black transition-all ${isPublic === null ? "bg-slate-200 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-600 shadow-md shadow-blue-500/30"}`}>
                {isPublic === null ? "Chọn tùy chọn" : "✨ Bắt đầu tạo đề thi"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[2000] p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-[400px] text-center shadow-2xl animate-[fadeInUp_0.2s_ease-out]">
            <div className="text-6xl mb-4">🗑️</div>
            <div className="text-xl font-bold text-slate-800 mb-2">Xóa bộ đề?</div>
            <div className="text-sm text-slate-500 mb-6">Bạn có chắc muốn xóa <strong className="text-red-500">{deleteConfirm.title}</strong>? Hành động này không thể hoàn tác.</div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 font-bold hover:bg-slate-100 transition-colors">Hủy</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-md shadow-red-500/20">Xóa ngay</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default MyExamsPage;