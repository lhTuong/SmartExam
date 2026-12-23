import { useState, useEffect } from "react";
import { Icons, Icon } from "../constants.jsx";
import { examApi, customExamApi, categoryApi, reportApi, mappers } from "../api.js";
import { ExamGrid } from "../components/ExamCard.jsx";

// ─── MODAL BÁO CÁO ────────────────────────────────────────────────────────────
function ReportModal({ exam, onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reasons = [
    "Nội dung sai sự thật",
    "Câu hỏi không rõ ràng",
    "Đáp án sai",
    "Nội dung vi phạm",
    "Lý do khác",
  ];

  const handleSubmit = async () => {
    if (!reason) return alert("Vui lòng chọn lý do báo cáo!");
    setSubmitting(true);
    try {
      await onSubmit(exam, { reason, detail });
      onClose();
    } catch (err) {
      alert("Gửi báo cáo thất bại: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
      <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-[17px] font-black text-slate-800"> Báo cáo đề thi</h2>
            <p className="text-[12px] text-slate-400 font-medium mt-0.5 truncate max-w-[280px]">{exam?.title}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
          >✕</button>
        </div>

        {/* Lý do */}
        <p className="text-[13px] font-bold text-slate-600 mb-2">Lý do báo cáo *</p>
        <div className="flex flex-col gap-2 mb-4">
          {reasons.map((r) => (
            <label key={r} className="flex items-center gap-3 cursor-pointer group">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${reason === r ? "border-rose-500 bg-rose-500" : "border-slate-300 group-hover:border-rose-300"}`}>
                {reason === r && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>
              <input type="radio" name="reason" value={r} onChange={() => setReason(r)} className="hidden" />
              <span className={`text-[13px] font-semibold transition-colors ${reason === r ? "text-rose-600" : "text-slate-600 group-hover:text-slate-800"}`}>{r}</span>
            </label>
          ))}
        </div>

        {/* Chi tiết */}
        <p className="text-[13px] font-bold text-slate-600 mb-2">Mô tả thêm (tuỳ chọn)</p>
        <textarea
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          rows={3}
          placeholder="Nhập mô tả chi tiết về vấn đề bạn gặp phải..."
          className="w-full border border-slate-200 rounded-[14px] px-4 py-3 text-[13px] text-slate-700 placeholder-slate-300 outline-none focus:border-rose-400 resize-none transition-colors"
        />

        {/* Actions */}
        <div className="flex gap-3 mt-5">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-[14px] border border-slate-200 text-[13px] font-bold text-slate-500 hover:bg-slate-50 transition-colors"
          >
            Huỷ
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || !reason}
            className="flex-1 py-3 rounded-[14px] bg-rose-500 text-white text-[13px] font-bold hover:bg-rose-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Đang gửi..." : "Gửi báo cáo"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── BANK PAGE ────────────────────────────────────────────────────────────────
function BankPage({ onCreateExam, onPractice, refreshKey = 0 }) {
  const userId = localStorage.getItem("smartexam_userId");

  const [search, setSearch] = useState("");
  const [filterSubject, setFilterSubject] = useState("Tất cả môn học");
  const [activeTab, setActiveTab] = useState("exams");

  const [subjects, setSubjects] = useState(["Tất cả môn học"]);
  const [exams, setExams] = useState([]);
  const [customExams, setCustomExams] = useState([]);
  const [favoriteExams, setFavoriteExams] = useState([]);

  const [loading, setLoading] = useState(true);
  const [reportTarget, setReportTarget] = useState(null); 

  // 🌟 GỌI API LẤY DỮ LIỆU BAN ĐẦU
  useEffect(() => {
    setLoading(true);
    
    const loadData = async () => {
      try {
        // 1. Kéo toàn bộ danh sách tim của user để làm đối chiếu
        let likedExamsSet = new Set();
        let likedCustomSet = new Set();
        
        if (userId) {
          const [favPub, favCus] = await Promise.all([
            examApi.getFavorites(userId).catch(() => []),
            customExamApi.getFavorites(userId).catch(() => [])
          ]);
          
          favPub.forEach(fav => likedExamsSet.add(fav.id || fav.examId));
          favCus.forEach(fav => likedCustomSet.add(fav.id || fav.customExamId));
        }

        // 2. Kéo dữ liệu đề public và custom
        const [catRes, examsRes, customRes] = await Promise.allSettled([
          categoryApi.getAll(),
          examApi.getPublic(),
          customExamApi.getPublic(),
        ]);

        if (catRes.status === "fulfilled" && Array.isArray(catRes.value)) {
          const catNames = catRes.value.map((c) => c.name);
          setSubjects(["Tất cả môn học", ...catNames]);
        }

        if (examsRes.status === "fulfilled") {
          const formatted = examsRes.value.map((item) => ({
            ...mappers.examPublic(item),
            subject: item.categoryName || item.subject || item.category || "Chung",
            isCustom: false,
            isLikedByMe: likedExamsSet.has(item.id) 
          }));
          setExams(formatted);
        }

        if (customRes.status === "fulfilled") {
          const formattedCustom = (customRes.value || []).map((dto) => ({
            id: dto.id,
            title: dto.title,
            questions: dto.questionCount || dto.questions,
            time: dto.timeLimit || 30,
            subject: dto.categoryName || dto.subject || dto.category || "Chung",
            status: "public",
            attempts: 0,
            rating: 0,
            likes: dto.likes || 0,
            createdAt: dto.createdAt,
            source: "Cộng đồng",
            isCustom: true,
            isLikedByMe: likedCustomSet.has(dto.id) 
          }));
          setCustomExams(formattedCustom);
        }

      } catch (error) {
         console.error("Lỗi tải dữ liệu BankPage:", error);
      } finally {
         setLoading(false);
      }
    };

    loadData();
  }, [refreshKey, userId]);

  // 🌟 GỌI API LẤY ĐỀ ĐÃ THẢ TIM
  useEffect(() => {
    if (activeTab === "favorites" && userId) {
      setLoading(true);
      Promise.allSettled([
        examApi.getFavorites(userId),
        customExamApi.getFavorites(userId),
      ]).then(([favPub, favCus]) => {
        let merged = [];
        if (favPub.status === "fulfilled") {
          merged = [...merged, ...(favPub.value || []).map(e => ({...e, isCustom: false}))];
        }
        if (favCus.status === "fulfilled") {
          merged = [...merged, ...(favCus.value || []).map(e => ({...e, isCustom: true}))];
        }

        setFavoriteExams(
          merged.map((item) => ({
            id: item.id || item.examId || item.customExamId,
            title: item.title || item.examTitle || "Đề thi yêu thích",
            subject: item.subject || item.category || "Chung",
            questions: item.totalQuestions || item.questions || 0,
            time: item.timeLimit || 30,
            status: "public",
            isLikedByMe: true,
            isCustom: item.isCustom, 
            likes: item.likes || 0,
          }))
        );
      }).finally(() => setLoading(false));
    }
  }, [activeTab, userId]);

  // 🌟 XỬ LÝ NÚT TIM
  const handleToggleFavorite = async (exam) => {
    if (!userId) {
      alert("Vui lòng đăng nhập để thả tim!");
      return;
    }

    const isCurrentlyLiked = exam.isLikedByMe;

    const toggleInList = (list) =>
      list.map((e) =>
        e.id === exam.id
          ? {
              ...e,
              isLikedByMe: !isCurrentlyLiked,
              likes: (e.likes || 0) + (isCurrentlyLiked ? -1 : 1),
            }
          : e
      );

    if (activeTab === "exams") setExams(toggleInList);
    else if (activeTab === "customExams") setCustomExams(toggleInList);
    else if (activeTab === "favorites") {
      setFavoriteExams((prev) => prev.filter((e) => e.id !== exam.id));
    }

    try {
      if (exam.isCustom) {
         await customExamApi.toggleFavorite(exam.id, userId);
      } else {
         await examApi.toggleFavorite(exam.id, userId);
      }
    } catch (error) {
       console.error("Lỗi toggle tim:", error);
       if (activeTab === "exams") setExams(toggleInList); 
       else if (activeTab === "customExams") setCustomExams(toggleInList);
       else if (activeTab === "favorites") {
         setFavoriteExams(prev => [...prev, exam]);
       }
       alert("Lỗi thả tim. Vui lòng thử lại!");
    }
  };

  // 🌟 XỬ LÝ BÁO CÁO
  const handleOpenReport = (exam) => {
    if (!userId) {
      alert("Bạn cần đăng nhập để báo cáo đề thi!");
      return;
    }
    setReportTarget(exam);
  };

  const handleSubmitReport = async (exam, { reason, detail }) => {
    const description = detail ? `${reason} - ${detail}` : reason;
    const reportData = { description, userId };
    if (exam.isCustom) {
      await reportApi.reportCustomExam(exam.id, reportData);
    } else {
      await reportApi.reportExam(exam.id, reportData);
    }
    alert("✅ Báo cáo đã được gửi! Cảm ơn bạn đã phản hồi.");
  };

  // LỌC DANH SÁCH
  const currentList =
    activeTab === "exams"
      ? exams
      : activeTab === "customExams"
      ? customExams
      : favoriteExams;

  const filtered = currentList.filter((e) => {
    const matchSearch =
      e.title?.toLowerCase().includes(search.toLowerCase()) ||
      (e.subject || "").toLowerCase().includes(search.toLowerCase());
    const matchSubject =
      filterSubject === "Tất cả môn học" ||
      (e.subject || "Chung") === filterSubject;
    return matchSearch && matchSubject;
  });

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-12 min-h-screen">

      {/* Modal Báo Cáo */}
      {reportTarget && (
        <ReportModal
          exam={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmit={handleSubmitReport}
        />
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8">
        <div>
          <h1 className="text-[32px] tracking-tight flex items-center gap-3 mb-2">
            <span className="font-black text-slate-800">Ngân hàng</span>
            <span className="font-medium text-blue-500">đề thi</span>
          </h1>
          <p className="text-[14px] font-medium text-slate-500 flex items-center gap-2">
            <span className="bg-blue-50 text-blue-500 px-2 py-0.5 rounded-lg font-bold">
              {currentList.length}{" "}
              {activeTab === "exams" ? "bộ đề" : activeTab === "customExams" ? "đề thi" : "đã lưu"}
            </span>
            <span className="text-slate-300">•</span>
            Từ cộng đồng giáo viên và học sinh
          </p>
        </div>

        {/* Tìm kiếm & Lọc */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-[200px]">
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="w-full appearance-none pl-4 pr-10 py-3 rounded-[14px] border border-slate-200 bg-white text-[13px] font-bold text-slate-700 focus:border-blue-500 outline-none transition-shadow shadow-sm cursor-pointer"
            >
              {subjects.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
            </div>
          </div>

          <div className="relative w-full sm:w-[260px]">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              <Icon path={Icons.search} size={15} color="currentColor" />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm theo tên đề..."
              className="w-full pl-11 pr-10 py-3 rounded-[14px] border border-slate-200 bg-white focus:border-blue-500 outline-none text-[13px] font-medium transition-shadow shadow-sm"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <Icon path={Icons.close} size={14} color="currentColor" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 bg-slate-100 p-1.5 rounded-[16px] w-fit border border-slate-200 shadow-inner">
        <button
          onClick={() => setActiveTab("exams")}
          className={`px-6 py-2.5 rounded-[12px] text-[13px] transition-all duration-200 flex items-center gap-2 ${activeTab === "exams" ? "bg-white text-blue-500 font-bold shadow-sm" : "text-slate-500 font-semibold hover:text-slate-700 hover:bg-slate-200/50"}`}
        >
           Bộ đề
        </button>
        <button
          onClick={() => setActiveTab("customExams")}
          className={`px-6 py-2.5 rounded-[12px] text-[13px] transition-all duration-200 flex items-center gap-2 ${activeTab === "customExams" ? "bg-white text-blue-500 font-bold shadow-sm" : "text-slate-500 font-semibold hover:text-slate-700 hover:bg-slate-200/50"}`}
        >
           Đề thi
        </button>
        <button
          onClick={() => {
            if (!userId) {
              alert("Bạn cần đăng nhập để xem mục này!");
              return;
            }
            setActiveTab("favorites");
          }}
          className={`px-6 py-2.5 rounded-[12px] text-[13px] transition-all duration-200 flex items-center gap-2 ${activeTab === "favorites" ? "bg-white text-rose-500 font-bold shadow-sm" : "text-slate-500 font-semibold hover:text-rose-500 hover:bg-rose-50"}`}
        >
           Đã thả tim
        </button>
      </div>

      {/* Grid hoặc Empty State */}
      {loading ? (
        <div className="text-center py-20 text-slate-400">
          <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
          <div className="font-medium text-sm">Đang tải dữ liệu...</div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-32 bg-white border border-slate-100 rounded-[32px] shadow-sm">
          <div className="text-6xl mb-5 opacity-40">🔍</div>
          <div className="text-xl font-black text-slate-800 mb-2">
            Không tìm thấy{" "}
            {activeTab === "exams" ? "bộ đề" : activeTab === "customExams" ? "đề thi" : "đề yêu thích"} nào
          </div>
          <p className="text-[14px] font-medium text-slate-500 max-w-md mx-auto leading-relaxed">
            {activeTab === "favorites"
              ? "Bạn chưa thả tim đề thi nào trong mục này."
              : "Thử tìm với từ khoá khác hoặc đổi lĩnh vực môn học để khám phá kho tài liệu khổng lồ của cộng đồng nhé."}
          </p>
        </div>
      ) : (
        <ExamGrid
          exams={filtered}
          onCreateExam={onCreateExam}
          onPractice={onPractice}
          onToggleFavorite={handleToggleFavorite}
          onReport={handleOpenReport}
        />
      )}
    </main>
  );
}

export default BankPage;