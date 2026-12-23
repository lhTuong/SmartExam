import { useState, useEffect } from "react";
import { Icons, Icon } from "../constants.jsx";
import { customExamApi, examApi, reportApi } from "../api.js";

const getSubjectIcon = (subject) => {
  const s = subject?.toLowerCase() || '';
  if (s.includes('hóa')) return '🛸';
  if (s.includes('chính trị') || s.includes('đảng')) return '🏛️';
  if (s.includes('luật')) return '⚖️';
  if (s.includes('kinh tế') || s.includes('tài chính')) return '📊';
  return '📖';
};

// ─── PREVIEW MODAL ────────────────────────────────────────────────────────────
function PreviewModal({ exam, onClose, onPractice, onCreateExam }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        let detail = exam.isCustom
          ? await customExamApi.getPreview(exam.id)
          : await examApi.getPreview(exam.id);
        if (detail?.questions?.length) {
          setQuestions(
            detail.questions.map((q, i) => ({
              id: q.id || i,
              q: q.questionContent || "(Câu hỏi trống)",
              opts: Array.isArray(q.options) ? q.options : [],
            }))
          );
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [exam.id, exam.isCustom]);

  const optLabels = ["A", "B", "C", "D"];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[2000] p-4 md:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[24px] w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-[fadeInUp_0.2s_ease-out]"
      >
        <div className="bg-gradient-to-r from-blue-500 to-blue-400 p-6 shrink-0">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold text-white mb-2">{exam.title}</h2>
              <div className="flex gap-4 text-white/90 text-sm font-medium">
                <span>📄 {exam.questions} câu</span>
                <span>⏱ {exam.time} phút</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="bg-white/20 hover:bg-white/30 p-2 rounded-xl transition-colors"
            >
              <Icon path={Icons.close} size={20} color="#fff" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          {loading ? (
            <div className="text-center py-10">
              <div className="w-10 h-10 border-4 border-blue-300 border-t-blue-500 rounded-full animate-spin mx-auto mb-3" />
              <div className="text-slate-500 font-medium">Đang tải câu hỏi...</div>
            </div>
          ) : questions.length === 0 ? (
            <div className="text-center py-10 text-slate-400">
              <div className="text-5xl mb-3">📭</div>
              <div className="font-medium">Không có câu hỏi để xem trước</div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {questions.slice(0, 5).map((q, qi) => (
                <div key={q.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                  <div className="flex gap-3 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-500 flex items-center justify-center font-bold shrink-0">
                      {qi + 1}
                    </div>
                    <p className="font-semibold text-slate-800 leading-relaxed m-0">{q.q}</p>
                  </div>
                  <div className="flex flex-col gap-2 pl-11">
                    {q.opts.map((opt, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-100 bg-slate-50"
                      >
                        <span className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0">
                          {optLabels[idx]}
                        </span>
                        <span className="text-sm text-slate-600">{opt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {exam.questions > 5 && (
                <div className="text-center py-3 text-slate-500 text-sm font-medium">
                  ... và <b className="text-blue-500">{exam.questions - 5}</b> câu hỏi khác
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-5 bg-white border-t border-slate-100 flex gap-3 shrink-0">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 font-bold hover:bg-slate-100 transition-colors"
          >
            Đóng
          </button>
          {exam.isCustom ? (
            <button
              onClick={() => { onClose(); onPractice(exam, "exam"); }}
              className="flex-[2] py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-bold flex items-center justify-center gap-2 transition-colors"
            >
              ▶ Làm bài ngay
            </button>
          ) : (
            <>
              <button
                onClick={() => { onClose(); onPractice(exam, "practice"); }}
                className="flex-[2] py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-bold flex items-center justify-center gap-2 transition-colors"
              >
                ▶ Luyện đề ngay
              </button>
              <button
                onClick={() => { onClose(); onCreateExam(exam); }}
                className="flex-[2] py-3 rounded-xl border-2 border-blue-200 text-blue-500 hover:bg-blue-50 font-bold flex items-center justify-center gap-2 transition-colors"
              >
                + Tạo đề thi
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── EXAM CARD ────────────────────────────────────────────────────────────────
function ExamCard({
  exam,
  isHistory = false,
  onCreateExam,
  onPractice,
  onCustomize,
  onToggleStatus,
  onEditExam,
  onDelete,
  onReview,
  onToggleFavorite, // 🌟 Từ BankPage truyền xuống (nếu có)
  onReport,         // 🌟 Từ BankPage truyền xuống (nếu có)
  isDeleteMode = false,
  isSelected = false,
  onToggleSelect,
}) {
  const [showPreview, setShowPreview] = useState(false);
  const subjectIcon = getSubjectIcon(exam.subject);
  const isPublic = exam.status === "public";

  // State tim — đồng bộ với prop isLikedByMe từ server
  const [liked, setLiked] = useState(exam.isLikedByMe || false);
  const [likeCount, setLikeCount] = useState(exam.likes || exam.rating || 0);

  // Sync lại khi prop thay đổi (ví dụ sau khi reload tab favorites)
  useEffect(() => {
    setLiked(exam.isLikedByMe || false);
    setLikeCount(exam.likes || exam.rating || 0);
  }, [exam.isLikedByMe, exam.likes, exam.rating]);

  const rawScore = Number(exam.score) || 0;
  const diemHe10 = rawScore / 10;
  const isPassed = diemHe10 >= 5.0;

  const userId = localStorage.getItem("smartexam_userId");

  // ─── XỬ LÝ NÚT TIM ──────────────────────────────────────────────────────────
  const handleToggleLike = async (e) => {
    e.stopPropagation();
    if (!isPublic) return;
    if (!userId) {
      alert("Bạn cần đăng nhập để thực hiện tính năng này!");
      return;
    }

    // 1. Optimistic update UI ngay lập tức (mọi trường hợp)
    const newLiked = !liked;
    setLiked(newLiked);
    setLikeCount((prev) => (newLiked ? prev + 1 : prev - 1));

    try {
      if (onToggleFavorite) {
        // Nếu BankPage truyền handler (để sync state danh sách bên ngoài)
        await onToggleFavorite(exam);
      } else {
        // Fallback: tự gọi API trong card (MyExamsPage, HomePage, v.v.)
        if (exam.isCustom || exam.creatorName) {
          await customExamApi.toggleFavorite(exam.id, userId);
        } else {
          await examApi.toggleFavorite(exam.id, userId);
        }
      }
    } catch (err) {
      console.error("Lỗi lưu DB thả tim:", err);
      // Hoàn tác UI nếu API lỗi
      setLiked(liked);
      setLikeCount((prev) => (newLiked ? prev - 1 : prev + 1));
    }
  };

  // ─── XỬ LÝ NÚT BÁO CÁO ──────────────────────────────────────────────────────
  const handleReport = async (e) => {
    e.stopPropagation();

    // Nếu BankPage truyền handler (modal đẹp) thì dùng
    if (onReport) {
      onReport(exam);
      return;
    }

    // Fallback: dùng prompt đơn giản cho các trang khác
    if (!userId) {
      alert("Bạn cần đăng nhập để báo cáo!");
      return;
    }
    const reason = window.prompt("Nhập nội dung báo cáo lỗi cho đề thi này:");
    if (!reason) return;
    try {
      const payload = { description: reason, userId };
      if (exam.isCustom) await reportApi.reportCustomExam(exam.id, payload);
      else await reportApi.reportExam(exam.id, payload);
      alert("Đã gửi báo cáo thành công!");
    } catch (err) {
      alert("Lỗi: " + err.message);
    }
  };

  // ─── XỬ LÝ NÚT EXPORT WORD ───────────────────────────────────────────────────
  const handleExportWord = async (e) => {
    e.stopPropagation();
    try {
      if (exam.isCustom) {
        await customExamApi.exportWord(exam.id, `${exam.title || "DeThi_TuyChinh"}.docx`);
      } else {
        await examApi.exportWord(exam.id, `${exam.title || "DeThi"}.docx`);
      }
    } catch (err) {
      alert("Lỗi xuất file: " + err.message);
    }
  };

  return (
    <>
      <div
        onClick={() => {
          if (isDeleteMode) {
            if (onToggleSelect) onToggleSelect(exam.resultId || exam.id);
            return;
          }
          if (!isHistory) setShowPreview(true);
          else if (onReview) onReview(exam);
        }}
        className={`group bg-white rounded-[28px] p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-slate-100/80 hover:border-blue-300 hover:shadow-[0_24px_48px_-12px_rgba(59,130,246,0.25)] hover:-translate-y-2 transition-all duration-500 cursor-pointer relative flex flex-col min-h-[300px] overflow-hidden z-0 ${
          isDeleteMode && isSelected ? "ring-2 ring-red-500 bg-red-50/20" : ""
        }`}
      >
        {/* Line màu trên cùng */}
        <div className="absolute top-0 left-0 w-full h-[5px] bg-gradient-to-r from-blue-600 via-blue-400 to-sky-300 opacity-80 group-hover:opacity-100 transition-opacity duration-500" />

        {/* Vân chìm trang trí */}
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-gradient-to-br from-blue-100 to-indigo-50 rounded-full blur-3xl -z-10 group-hover:scale-[1.8] group-hover:from-blue-200/60 transition-transform duration-700 pointer-events-none" />
        <div className="absolute -bottom-4 -right-4 text-[110px] opacity-[0.03] text-blue-900 -z-10 group-hover:scale-110 group-hover:opacity-[0.05] transition-all duration-500 pointer-events-none transform -rotate-12 select-none">
          {subjectIcon}
        </div>

        {/* Checkbox chế độ xóa */}
        {isDeleteMode && (
          <div className="absolute top-5 right-5 z-10">
            <div
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                isSelected ? "border-red-500 bg-red-500 shadow-md shadow-red-500/30" : "border-slate-300 bg-white"
              }`}
            >
              {isSelected && <Icon path={Icons.check} size={14} color="#fff" />}
            </div>
          </div>
        )}

        {/* ── HEADER: TAG & ACTIONS ── */}
        <div className="flex justify-between items-start mb-6 relative z-10">
          {/* Tag trạng thái */}
          <div className="flex items-center gap-2">
            {!isHistory ? (
              <>
                <button
                  onClick={
                    onToggleStatus
                      ? (e) => { e.stopPropagation(); onToggleStatus(exam); }
                      : undefined
                  }
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border flex items-center gap-1.5 transition-colors ${
                    isPublic
                      ? "bg-blue-50 text-blue-500 border-blue-200"
                      : "bg-slate-50 text-slate-500 border-slate-200"
                  } ${onToggleStatus ? "hover:opacity-70" : "cursor-default"}`}
                  title={onToggleStatus ? "Click để đổi trạng thái" : ""}
                >
                  <div className={`w-1.5 h-1.5 rounded-full ${isPublic ? "bg-blue-400 animate-pulse" : "bg-slate-400"}`} />
                  {isPublic ? "Public" : "Private"}
                </button>
                {/* Nút Edit (di chuyển sang trái cạnh Public/Private) */}
                {onEditExam && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onEditExam(exam); }}
                    className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Sửa tên đề thi"
                  >
                    <Icon path={Icons.edit} size={14} color="currentColor" />
                  </button>
                )}
              </>
            ) : (
              <span
                className={`px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider border shadow-sm flex items-center gap-1.5 ${
                  isPassed
                    ? "bg-blue-500 text-white border-blue-500"
                    : "bg-white text-slate-400 border-slate-200"
                }`}
              >
                {isPassed && <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
                {diemHe10.toFixed(1)}/10 · {isPassed ? "Đạt" : "Không đạt"}
              </span>
            )}
          </div>

          {/* Nút actions bên phải */}
          <div className="flex items-center gap-1.5">
            {/* Nút Tim (chỉ hiện khi không phải lịch sử và không phải chế độ edit) */}
            {!isHistory && !onEditExam && (
              <button
                onClick={handleToggleLike}
                title={
                  !isPublic
                    ? "Chỉ đề Public mới được thả tim"
                    : liked
                    ? "Bỏ tim"
                    : "Thả tim đề này"
                }
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all duration-300 ${
                  !isPublic
                    ? "bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed"
                    : liked
                    ? "bg-rose-50 border-rose-200 text-rose-500"
                    : "bg-white border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-400 hover:border-rose-200"
                }`}
              >
                <svg
                  className={`w-3.5 h-3.5 transition-all ${liked && isPublic ? "fill-current scale-110" : "fill-none scale-100"} stroke-current stroke-2`}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span className="text-xs font-bold">{likeCount}</span>
              </button>
            )}

            {/* Nút Báo cáo (chỉ hiện khi không phải lịch sử và không phải chế độ edit) */}
            {!isHistory && !onEditExam && (
              <button
                onClick={handleReport}
                title="Báo cáo lỗi đề thi"
                className="p-1.5 text-slate-300 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
              >
                ⚠️
              </button>
            )}
          </div>
        </div>

        {/* ── NỘI DUNG CHÍNH: ICON & TITLE ── */}
        <div className="flex gap-4 items-center mb-6 relative z-10">
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            <div className="w-16 h-16 rounded-[22px] bg-gradient-to-br from-blue-500 via-blue-400 to-sky-400 flex items-center justify-center text-3xl shadow-[0_8px_24px_rgba(59,130,246,0.35)] text-white group-hover:shadow-[0_12px_28px_rgba(59,130,246,0.45)] group-hover:scale-105 transition-all duration-300">
              {subjectIcon}
            </div>
            {exam.creatorName && !isHistory && !onEditExam && (
              <span className="text-[11px] text-slate-500 font-semibold truncate max-w-[64px] text-center bg-slate-100 px-2 py-0.5 rounded-full" title={exam.creatorName}>
                {exam.creatorName}
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0 relative">
            <h3 className="font-extrabold text-slate-800 text-[17px] tracking-tight leading-snug mb-1 truncate group-hover:text-blue-600 transition-colors">
              {exam.title}
            </h3>
            <div className="relative h-5 overflow-hidden">
              <p className="absolute left-0 top-0 w-full h-full text-[13px] text-slate-400 font-medium transition-all duration-300 group-hover:-translate-y-full group-hover:opacity-0 flex items-center gap-1.5">
                {exam.subject || "Chung"}
              </p>
              <p className="absolute left-0 top-full w-full h-full text-[12px] font-bold flex items-center gap-1.5 transition-all duration-300 group-hover:-translate-y-full group-hover:opacity-100 text-blue-500">
                <Icon path={Icons.search} size={12} color="currentColor" /> Click xem trước
              </p>
            </div>
          </div>
        </div>

        {/* ── BOX THỐNG KÊ ── */}
        <div className="flex items-center justify-center gap-3 bg-slate-50 rounded-[16px] p-3.5 mb-7 mt-auto border border-slate-100/60 group-hover:bg-blue-50/50 group-hover:border-blue-100 transition-colors relative z-10">
          <span className="flex items-center gap-1.5 text-[13.5px] font-bold text-slate-600 group-hover:text-blue-600 transition-colors">
            <Icon path={Icons.book} size={16} color="currentColor" /> {exam.questions} câu
          </span>
          <span className="text-slate-300">•</span>
          <span className="flex items-center gap-1.5 text-[13.5px] font-bold text-slate-600 group-hover:text-blue-600 transition-colors">
            <Icon path={Icons.clock} size={16} color="currentColor" /> {exam.time} phút
          </span>
        </div>

        {/* ── CÁC NÚT HÀNH ĐỘNG ── */}
        <div className="flex gap-2 relative z-10">
          {isHistory ? (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); if (onReview) onReview(exam); }}
                className="flex-1 py-3 rounded-xl bg-white border border-blue-200 text-blue-500 font-bold text-[13px] hover:bg-blue-50 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                Xem lại
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onPractice(exam, "exam"); }}
                className="flex-1 py-3 rounded-xl bg-blue-500 text-white font-bold text-[13px] hover:bg-blue-600 transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-blue-500/20 whitespace-nowrap"
              >
                Thi lại
              </button>
              {/* Export Word cho lịch sử */}
              <button
                onClick={handleExportWord}
                className="w-[42px] shrink-0 py-3 rounded-xl border border-slate-200 text-slate-400 hover:text-blue-500 hover:border-blue-200 hover:bg-blue-50 transition-colors flex items-center justify-center"
                title="Tải xuống DOCX"
              >
                <Icon path={Icons.download} size={16} color="currentColor" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); onPractice(exam, "practice"); }}
                className="flex-[1] py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold text-[13px] flex items-center justify-center gap-1.5 transition-all shadow-[0_8px_20px_rgba(59,130,246,0.3)] hover:shadow-[0_10px_24px_rgba(59,130,246,0.4)] hover:-translate-y-0.5 whitespace-nowrap px-1"
              >
                ▶ Luyện đề
              </button>

              {exam.isCustom ? (
                <button
                  onClick={(e) => { e.stopPropagation(); onPractice(exam, "exam"); }}
                  className="flex-[1.2] py-3 rounded-xl border border-slate-200 text-blue-500 font-bold text-[13px] transition-all flex items-center justify-center gap-1.5 hover:border-blue-300 hover:bg-blue-50 whitespace-nowrap px-1"
                >
                  <Icon path={Icons.play} size={14} color="currentColor" /> Làm bài thi
                </button>
              ) : (
                <button
                  onClick={(e) => { e.stopPropagation(); onCreateExam ? onCreateExam(exam) : setShowPreview(true); }}
                  className="flex-[1.2] py-3 rounded-xl border-2 border-transparent bg-blue-50 text-blue-600 font-bold text-[13px] transition-all flex items-center justify-center gap-1.5 hover:bg-blue-100 hover:border-blue-200 whitespace-nowrap px-1"
                >
                  {onCreateExam ? "+ Tạo đề" : "🔍 Xem trước"}
                </button>
              )}

              {/* Nút Xóa hoặc Export Word */}
              {onDelete ? (
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(exam); }}
                  className="w-[42px] shrink-0 py-3 rounded-xl border border-slate-200 text-slate-400 hover:border-red-200 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center"
                  title="Xóa đề thi"
                >
                  <Icon path={Icons.trash} size={16} color="currentColor" />
                </button>
              ) : (
                <button
                  onClick={handleExportWord}
                  className="w-[42px] shrink-0 py-3 rounded-xl border-2 border-slate-100 bg-white text-slate-400 hover:border-blue-200 hover:text-blue-500 hover:bg-blue-50 transition-all flex items-center justify-center hover:shadow-sm"
                  title="Tải xuống DOCX"
                >
                  <Icon path={Icons.download} size={16} color="currentColor" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {showPreview && (
        <PreviewModal
          exam={exam}
          onClose={() => setShowPreview(false)}
          onPractice={onPractice}
          onCreateExam={onCreateExam}
        />
      )}
    </>
  );
}

// ─── EXAM GRID ────────────────────────────────────────────────────────────────
function ExamGrid({
  exams,
  isHistory = false,
  onCreateExam,
  onPractice,
  onCustomize,
  onToggleStatus,
  onEditExam,
  onDelete,
  onReview,
  onToggleFavorite, // 🌟 Từ BankPage
  onReport,         // 🌟 Từ BankPage
  isDeleteMode,
  selectedIds = [],
  onToggleSelect,
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
      {exams.map((exam, index) => (
        <ExamCard
          key={`${exam.resultId || exam.id}-${index}`}
          exam={exam}
          isHistory={isHistory}
          onCreateExam={onCreateExam}
          onPractice={onPractice}
          onCustomize={onCustomize}
          onToggleStatus={onToggleStatus}
          onEditExam={onEditExam}
          onDelete={onDelete}
          onReview={onReview}
          onToggleFavorite={onToggleFavorite}
          onReport={onReport}
          isDeleteMode={isDeleteMode}
          isSelected={selectedIds.includes(exam.resultId || exam.id)}
          onToggleSelect={onToggleSelect}
        />
      ))}
    </div>
  );
}

export { ExamCard, ExamGrid };