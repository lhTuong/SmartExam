import { useState, useEffect } from "react";
import { Icons, Icon } from "../constants.jsx";
import { customExamApi } from "../api.js";
import { ExamGrid } from "../components/ExamCard.jsx";
import SettingModal from "../components/SettingModal.jsx";

// ─── STATUS MODAL & TITLE MODAL ────────────────────────────────
function StatusModal({ exam, onClose, onSave }) {
  const isExamPublic = exam.status === "public";
  const [selected, setSelected] = useState(isExamPublic);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(exam, selected ? "public" : "private");
    setSaving(false);
    onClose();
  };

  return (
    <div onClick={onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[2000] p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl p-8 w-full max-w-[420px] relative shadow-2xl animate-[fadeInUp_0.2s_ease-out]">
        <h3 className="text-lg font-bold text-slate-800 mb-2">Trạng thái đề thi</h3>
        <p className="text-xs text-slate-500 mb-6 truncate">{exam.title}</p>
        <div className="flex flex-col gap-3 mb-8">
          {[
            { val: true, icon: "🌐", label: "Công khai (Public)", desc: "Hiển thị trong Ngân hàng đề thi", accent: "border-green-500 bg-green-50", text: "text-green-600", iconBg: "bg-green-100 text-green-600" },
            { val: false, icon: "🔒", label: "Riêng tư (Private)", desc: "Chỉ mình bạn có thể xem", accent: "border-purple-500 bg-purple-50", text: "text-purple-600", iconBg: "bg-purple-100 text-purple-600" },
          ].map((opt) => {
            const isDisabled = (isExamPublic && opt.val === true) || (!isExamPublic && opt.val === false);
            return (
              <button key={String(opt.val)} onClick={() => !isDisabled && setSelected(opt.val)} disabled={isDisabled} className={`flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all ${isDisabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"} ${selected === opt.val ? opt.accent : "border-slate-200 bg-slate-50"}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${selected === opt.val ? opt.iconBg : "bg-slate-200"}`}>{opt.icon}</div>
                <div className="flex-1"><div className={`font-bold text-sm ${selected === opt.val ? opt.text : "text-slate-700"}`}>{opt.label}</div><div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div></div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selected === opt.val ? opt.accent : "border-slate-300"}`}>{selected === opt.val && <div className="w-2.5 h-2.5 rounded-full bg-white" />}</div>
              </button>
            );
          })}
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 font-bold hover:bg-slate-100 transition-colors">Thoát</button>
          <button onClick={handleSave} disabled={saving || selected === isExamPublic} className={`flex-[2] py-3.5 rounded-xl text-white font-bold transition-all ${saving || selected === isExamPublic ? "bg-slate-300 cursor-not-allowed" : selected ? "bg-green-500 hover:bg-green-600" : "bg-purple-500 hover:bg-purple-600"}`}>{saving ? "Đang lưu..." : "💾 Lưu thay đổi"}</button>
        </div>
      </div>
    </div>
  );
}

function TitleModal({ exam, examsList, onClose, onSave }) {
  const [title, setTitle] = useState(exam.title);
  const [saving, setSaving] = useState(false);
  const isDuplicate = examsList.some(e => e.id !== exam.id && e.title.trim().toLowerCase() === title.trim().toLowerCase());

  const handleSave = async () => {
    if (!title.trim() || isDuplicate) return;
    setSaving(true);
    await onSave(exam.id, title.trim());
    setSaving(false);
    onClose();
  };

  return (
    <div onClick={onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[2000] p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl p-8 w-full max-w-[400px] shadow-2xl animate-[fadeInUp_0.2s_ease-out]">
        <h3 className="text-xl font-bold text-slate-800 mb-2">✏️ Chỉnh sửa tên đề thi</h3>
        <p className="text-sm text-slate-500 mb-6">Nhập tên mới cho đề thi của bạn dưới đây.</p>
        <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nhập tên đề thi..." onKeyDown={(e) => { if (e.key === "Enter") handleSave(); }} className={`w-full px-4 py-3 rounded-xl border-2 outline-none text-sm font-bold transition-colors mb-2 ${isDuplicate ? "border-red-500 bg-red-50 text-red-600" : "border-slate-200 bg-slate-50 focus:border-blue-500 text-slate-800"}`} />
        {isDuplicate && <div className="text-xs font-bold text-red-500 mb-6">⚠️ Tên bộ đề này đã tồn tại!</div>}
        <div className="flex gap-3 mt-4">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 font-bold hover:bg-slate-100 transition-colors">Đóng</button>
          <button onClick={handleSave} disabled={saving || title.trim() === exam.title} className={`flex-1 py-3 rounded-xl text-white font-bold transition-all ${saving || title.trim() === exam.title ? "bg-slate-300 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"}`}>{saving ? "Đang lưu..." : "Chỉnh sửa"}</button>
        </div>
      </div>
    </div>
  );
}

// ─── TRANG CHÍNH ────────────────────────────────────────────────────────
function CreatedExamsPage({ onPractice, onGoMyExams, currentUser }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [exams, setExams] = useState([]);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isDeleteMode, setIsDeleteMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  
  const [statusModalExam, setStatusModalExam] = useState(null);
  const [editTitleExam, setEditTitleExam] = useState(null);
  const [settingModalExam, setSettingModalExam] = useState(null);

  const handleToggleSelect = (id) => setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) { alert("Vui lòng chọn ít nhất 1 đề thi để xóa!"); return; }
    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedIds.length} đề thi này không? Hành động này không thể hoàn tác.`)) return;

    try {
      await customExamApi.deleteMany(selectedIds);
      setExams((prev) => prev.filter((e) => !selectedIds.includes(e.id)));
      setIsDeleteMode(false);
      setSelectedIds([]);
    } catch (err) { alert("Lỗi xóa đề thi: " + err.message); }
  };

  useEffect(() => {
    if (!currentUser?.id) return;
    customExamApi.getByUser(currentUser.id).then((data) => {
      setExams((data || []).map((dto) => ({
        id: dto.id, title: dto.title, questions: dto.questionCount, time: dto.timeLimit || 30, subject: dto.subject || "Chung", status: dto.status ? dto.status.toLowerCase() : "private", attempts: 0, rating: 0, createdAt: dto.createdAt || "25/03/2026", source: "Tạo đề thi", isCustom: true,
      })));
    }).catch(console.error);
  }, [currentUser]);

  const handleToggleStatus = async (exam) => { setStatusModalExam(exam); };
  const confirmToggleStatus = async (exam, newStatus) => {
    try {
      await customExamApi.updateStatus(exam.id, newStatus);
      setExams((prev) => prev.map((e) => e.id === exam.id ? { ...e, status: newStatus.toLowerCase() } : e));
    } catch (err) { alert("Lỗi đổi trạng thái: " + err.message); }
  };

  const handleUpdateTitle = async (id, newTitle) => {
    try {
      await customExamApi.updateTitle(id, newTitle);
      setExams((prev) => prev.map((e) => (e.id === id ? { ...e, title: newTitle } : e)));
    } catch (err) { alert("Lỗi đổi tên đề thi: " + err.message); }
  };

  const handleCustomizeExam = async ({ time, questions }) => {
    try {
      await customExamApi.customize(settingModalExam.id, time, questions);
      setExams((prev) => prev.map((e) => e.id === settingModalExam.id ? { ...e, time: time, questions: questions } : e));
      setSettingModalExam(null);
      alert("Đã cập nhật đề thi thành công!");
    } catch (err) { alert("Lỗi tùy chỉnh đề thi: " + err.message); }
  };

  const filtered = exams.filter((e) => {
    const matchText = e.title.toLowerCase().includes(search.toLowerCase()) || (e.subject || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || e.status === statusFilter;
    return matchText && matchStatus;
  });

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-12 min-h-screen">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8">
        <div>
          <h1 className="text-[28px] font-black text-slate-800 tracking-tight flex items-center gap-2 mb-1">
             Đề thi đã tạo
          </h1>
          <p className="text-sm font-medium text-slate-500">
            {filtered.length} đề thi · Được tạo tự động bởi AI từ tài liệu của bạn
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-1 md:w-[240px]">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
              <Icon path={Icons.search} size={15} color="currentColor" />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm đề thi..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-blue-500 outline-none text-[13px] font-medium transition-colors shadow-sm"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <Icon path={Icons.close} size={14} color="currentColor" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {[ { id: "all", label: "Tất cả" }, { id: "public", label: "Công khai" }, { id: "private", label: "Riêng tư" } ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${statusFilter === f.id ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 mb-8 flex flex-col md:flex-row md:items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-sm">
          <Icon path={Icons.upload} size={20} color="#fff" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold text-blue-700 mb-1">Đề thi được tạo từ tài liệu của bạn</h3>
          <p className="text-xs text-blue-600/80 font-medium">
            Tất cả đề thi ở đây được AI tự động trích xuất. Bạn có thể thay đổi trạng thái công khai/riêng tư bất kỳ lúc nào.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isDeleteMode ? (
            <>
              <button onClick={() => { setIsDeleteMode(false); setSelectedIds([]); }} className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-sm font-bold hover:bg-slate-50 transition-colors">
                Hủy
              </button>
              <button onClick={handleBulkDelete} className="px-5 py-2.5 rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-colors shadow-sm">
                Xóa ({selectedIds.length})
              </button>
            </>
          ) : (
            <button onClick={() => setIsDeleteMode(true)} className="px-5 py-2.5 rounded-xl bg-red-50 text-red-600 border border-red-100 text-sm font-bold hover:bg-red-100 transition-colors">
              Xóa nhiều
            </button>
          )}
          <button onClick={onGoMyExams} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm">
            + Tạo thêm
          </button>
        </div>
      </div>

      {/* LƯỚI CARD ĐỀ THI (ExamGrid) */}
      {filtered.length === 0 ? (
        <div className="text-center py-24 bg-white border border-slate-100 rounded-3xl shadow-sm">
          <div className="text-6xl mb-4">{exams.length === 0 ? "" : "🔍"}</div>
          <div className="text-lg font-bold text-slate-700 mb-2">
            {exams.length === 0 ? "Chưa có đề thi nào được tạo" : "Không tìm thấy kết quả"}
          </div>
          <div className="text-sm text-slate-500 mb-6">
            {exams.length === 0 ? "Tải file lên tại Bộ đề của bạn để AI tự động tạo đề thi cho bạn" : "Thử tìm với từ khoá khác hoặc bỏ bộ lọc"}
          </div>
          {exams.length === 0 && (
            <button onClick={onGoMyExams} className="px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm shadow-md shadow-blue-500/30 hover:-translate-y-0.5 transition-all">
              📤 Tải file lên ngay
            </button>
          )}
        </div>
      ) : (
        <ExamGrid 
          exams={filtered} 
          onPractice={onPractice} 
          onEditExam={setEditTitleExam} 
          onCustomize={setSettingModalExam}
          onToggleStatus={handleToggleStatus} 
          onDelete={setDeleteConfirm} 
          isDeleteMode={isDeleteMode} 
          selectedIds={selectedIds} 
          onToggleSelect={handleToggleSelect} 
        />
      )}

      {/* Modals Delete */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[2000] p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-[400px] text-center shadow-2xl animate-[fadeInUp_0.2s_ease-out]">
            <div className="text-6xl mb-4">🗑️</div>
            <div className="text-xl font-bold text-slate-800 mb-2">Xóa đề thi?</div>
            <div className="text-sm text-slate-500 mb-6">
              Bạn có chắc muốn xóa <strong className="text-red-500">{deleteConfirm.title}</strong>? Hành động này không thể hoàn tác.
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 font-bold hover:bg-slate-100 transition-colors">
                Hủy
              </button>
              <button 
                onClick={async () => {
                  try {
                    await customExamApi.deleteMany([deleteConfirm.id]);
                    setExams((prev) => prev.filter((e) => e.id !== deleteConfirm.id));
                    setDeleteConfirm(null);
                  } catch (err) { alert("Lỗi xóa: " + err.message); }
                }}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-md shadow-red-500/20"
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {statusModalExam && <StatusModal exam={statusModalExam} onClose={() => setStatusModalExam(null)} onSave={confirmToggleStatus} />}
      {editTitleExam && <TitleModal exam={editTitleExam} examsList={exams} onClose={() => setEditTitleExam(null)} onSave={handleUpdateTitle} />}
      {settingModalExam && <SettingModal exam={settingModalExam} isEditMode={true} onClose={() => setSettingModalExam(null)} onConfirm={handleCustomizeExam} />}
    </main>
  );
}

export default CreatedExamsPage;