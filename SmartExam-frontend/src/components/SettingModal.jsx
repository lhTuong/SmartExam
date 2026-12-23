import { useState } from "react";
import { Icons, Icon } from "../constants.jsx";

function SettingModal({ exam, onClose, onConfirm, isEditMode = false }) {
  const [time, setTime] = useState(exam.time);
  const [questions, setQuestions] = useState(exam.questions);
  const [isCreating, setIsCreating] = useState(false);
  
  // 🌟 GIỚI HẠN TỐI ĐA: Lấy từ số câu hỏi của bộ đề gốc (nếu có truyền vào), không thì cho max 100
  const maxQuestions = exam.originQuestionCount || 100;
  
  // Kiểm tra lỗi nếu số lượng vượt quá tối đa
  const isError = isEditMode && questions > maxQuestions;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(6px)" }}>
      <div style={{ background: "#fff", borderRadius: 20, padding: "36px 40px", width: 420, boxShadow: "0 25px 60px rgba(29,78,216,0.2)", position: "relative", border: "1.5px solid rgba(59,130,246,0.15)" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 5, background: "linear-gradient(90deg,#1d4ed8,#38bdf8)", borderRadius: "20px 20px 0 0" }} />
        <button onClick={onClose} style={{ position: "absolute", top: 16, right: 16, background: "none", border: "none", cursor: "pointer", color: "#94a3b8", padding: 4, borderRadius: 8 }}>
          <Icon path={Icons.close} size={20} />
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
          <div style={{ width: 44, height: 44, background: "linear-gradient(135deg,#1d4ed8,#3b82f6)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon path={Icons.settings} size={22} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#0f172a" }}>
              {isEditMode ? "Tùy chỉnh đề thi" : "Cài đặt đề thi"}
            </div>
            <div style={{ fontSize: 13, color: "#64748b" }}>{exam.title}</div>
          </div>
        </div>
        <div style={{ marginBottom: 22 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#475569", marginBottom: 8 }}>⏱ Thời gian làm bài (phút)</label>
          <div style={{ display: "flex", gap: 8 }}>
            {[30, 45, 60, 90, 120].map(t => (
              <button key={t} onClick={() => setTime(t)} style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: time === t ? "2px solid #1d4ed8" : "1.5px solid #e2e8f0", background: time === t ? "#eff6ff" : "#f8fafc", color: time === t ? "#1d4ed8" : "#64748b", fontWeight: time === t ? 700 : 500, fontSize: 13, cursor: "pointer", transition: "all 0.2s" }}>
                {t}
              </button>
            ))}
          </div>
          <input type="range" min={10} max={180} value={time} onChange={e => setTime(+e.target.value)} style={{ width: "100%", marginTop: 10, accentColor: "#1d4ed8" }} />
          <div style={{ textAlign: "center", fontSize: 24, fontWeight: 800, color: "#1d4ed8", marginTop: 4 }}>{time} phút</div>
        </div>
        
        <div style={{ marginBottom: isError ? 12 : 28 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#475569", marginBottom: 8 }}>📋 Số lượng câu hỏi</label>
          <div style={{ display: "flex", gap: 8 }}>
            {[10, 20, 30, 40, 50].map(q => (
              <button key={q} onClick={() => setQuestions(q)} style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: questions === q ? (isError ? "2px solid #ef4444" : "2px solid #1d4ed8") : "1.5px solid #e2e8f0", background: questions === q ? (isError ? "#fef2f2" : "#eff6ff") : "#f8fafc", color: questions === q ? (isError ? "#dc2626" : "#1d4ed8") : "#64748b", fontWeight: questions === q ? 700 : 500, fontSize: 13, cursor: "pointer", transition: "all 0.2s" }}>
                {q}
              </button>
            ))}
          </div>
          <input type="range" min={5} max={100} value={questions} onChange={e => setQuestions(+e.target.value)} style={{ width: "100%", marginTop: 10, accentColor: isError ? "#ef4444" : "#1d4ed8" }} />
          <div style={{ textAlign: "center", fontSize: 24, fontWeight: 800, color: isError ? "#dc2626" : "#1d4ed8", marginTop: 4 }}>{questions} câu</div>
        </div>

        {/* 🌟 Cảnh báo nếu số câu chọn > số câu của bộ đề gốc */}
        {isError && (
          <div style={{ color: "#ef4444", fontSize: 12.5, fontWeight: 600, marginBottom: 20, textAlign: "center", padding: "8px", background: "#fef2f2", borderRadius: 8, border: "1px solid #fca5a5" }}>
            ⚠ Bộ đề gốc hiện tại chỉ có tối đa {maxQuestions} câu.
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <button onClick={onClose} disabled={isCreating} style={{ padding: "13px 0", borderRadius: 12, border: "1.5px solid #e2e8f0", background: "#f8fafc", color: "#475569", fontWeight: 600, fontSize: 14, cursor: isCreating ? "not-allowed" : "pointer" }}>Hủy</button>
          <button 
            onClick={async () => {
              if (isError) {
                alert(`Lỗi: Không thể chọn vượt quá ${maxQuestions} câu hỏi của bộ đề gốc!`);
                return;
              }
              setIsCreating(true);
              try {
                await onConfirm({ time, questions });
              } finally {
                // If the modal unmounts, this might run but React just ignores it.
                // It's safe.
                setIsCreating(false);
              }
            }} 
            disabled={isError || isCreating}
            style={{ 
              padding: "13px 0", borderRadius: 12, border: "none", 
              background: (isError || isCreating) ? "#e2e8f0" : "linear-gradient(135deg,#1d4ed8,#3b82f6)", 
              color: (isError || isCreating) ? "#94a3b8" : "#fff", fontWeight: 700, fontSize: 14, 
              cursor: (isError || isCreating) ? "not-allowed" : "pointer", 
              boxShadow: (isError || isCreating) ? "none" : "0 4px 14px rgba(29,78,216,0.35)", transition: "all 0.2s" 
            }}>
            {isCreating ? "Đang xử lý..." : (isEditMode ? "Chỉnh sửa đề thi " : "Tạo đề thi ")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default SettingModal;