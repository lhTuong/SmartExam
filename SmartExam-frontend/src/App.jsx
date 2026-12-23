import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";

import { customExamApi, userApi, mappers, reportApi } from "./api.js";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import SettingModal from "./components/SettingModal.jsx";
import HomePage from "./pages/HomePage.jsx";
import MyExamsPage from "./pages/MyExamsPage.jsx";
import CreatedExamsPage from "./pages/CreatedExamsPage.jsx";
import BankPage from "./pages/BankPage.jsx";
import HistoryPage from "./pages/HistoryPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import EditExamPage from "./pages/EditExamPage.jsx";
import PracticePage from "./pages/PracticePage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";

function AppInner() {
  const navigate = useNavigate();
  const location = useLocation();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [settingExam, setSettingExam] = useState(null);
  const [successExamData, setSuccessExamData] = useState(null);
  const [editExam, setEditExam] = useState(null);

  // Lưu practiceExam vào sessionStorage để F5 không thoát khỏi chế độ thi/luyện
  const [practiceExam, setPracticeExamState] = useState(() => {
    try {
      const s = sessionStorage.getItem("practiceExam");
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  });
  const [practiceMode, setPracticeModeState] = useState(() => {
    return sessionStorage.getItem("practiceMode") || "exam";
  });
  const [practiceFromCreated, setPracticeFromCreatedState] = useState(() => {
    return sessionStorage.getItem("practiceFromCreated") === "true";
  });

  const setPracticeExam = (exam) => {
    setPracticeExamState(exam);
    if (exam) sessionStorage.setItem("practiceExam", JSON.stringify(exam));
    else sessionStorage.removeItem("practiceExam");
  };
  const setPracticeMode = (mode) => {
    setPracticeModeState(mode);
    sessionStorage.setItem("practiceMode", mode);
  };
  const setPracticeFromCreated = (val) => {
    setPracticeFromCreatedState(val);
    sessionStorage.setItem("practiceFromCreated", String(val));
  };
  const [historyList, setHistoryList] = useState([]);
  const [examRefreshKey, setExamRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);

  const setPage = (p) => navigate("/" + (p === "home" ? "" : p));

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const urlUserId = params.get("userId");
        if (urlUserId) {
          localStorage.setItem("smartexam_userId", urlUserId);
          window.history.replaceState({}, document.title, window.location.pathname);
          const user = await userApi.getById(Number(urlUserId));
          if (user) {
            if (user.isLocked) {
              localStorage.removeItem("smartexam_userId");
              window.location.href = "/login?error=locked";
              return;
            }
            setCurrentUser(user);
            setIsLoggedIn(true);
            if (user.role === 'ADMIN') {
              sessionStorage.setItem("adminTab", "stats");
              navigate("/admin");
            } else if (window.location.pathname === "/login") {
              navigate("/");
            }
          }
          return;
        }
        const savedUserId = localStorage.getItem("smartexam_userId");
        if (savedUserId) {
          const user = await userApi.getById(Number(savedUserId));
          if (user) {
            if (user.isLocked) {
              localStorage.removeItem("smartexam_userId");
              window.location.href = "/login?error=locked";
              return;
            }
            setCurrentUser(user);
            setIsLoggedIn(true);
            if (window.location.pathname === "/login") {
              if (user.role === 'ADMIN') {
                navigate("/admin");
              } else {
                navigate("/");
              }
            }
            return;
          }
          localStorage.removeItem("smartexam_userId");
        }
      } catch (e) {
        localStorage.removeItem("smartexam_userId");
      } finally {
        setCheckingAuth(false);
      }
    };
    restoreSession();
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !currentUser?.id) return;
    userApi
      .getResults(currentUser.id)
      .then((data) => setHistoryList(data.map(mappers.resultHistory)))
      .catch(console.error);
  }, [isLoggedIn, currentUser]);

  const activePage =
    location.pathname === "/" ? "home" : location.pathname.replace("/", "");

  if (checkingAuth)
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f8faff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 16,
          fontFamily: "'Segoe UI',sans-serif",
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            border: "4px solid #dbeafe",
            borderTop: "4px solid #1d4ed8",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <div style={{ fontSize: 15, fontWeight: 700, color: "#1d4ed8" }}>
          SmartExam
        </div>
        <div style={{ fontSize: 13, color: "#94a3b8" }}>
          Đang khôi phục phiên đăng nhập...
        </div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );

  if (editExam)
    return (
      <EditExamPage
        exam={editExam}
        onBack={() => setEditExam(null)}
        onSaved={() => {
          setEditExam(null);
        }}
      />
    );

  if (practiceExam)
    return (
      <PracticePage
        exam={practiceExam}
        onBack={() => {
          setPracticeExam(null);
          sessionStorage.removeItem("practiceExam");
          sessionStorage.removeItem("practiceMode");
          sessionStorage.removeItem("practiceFromCreated");
        }}
        onGoHome={() => {
          setPracticeExam(null);
          sessionStorage.removeItem("practiceExam");
          sessionStorage.removeItem("practiceMode");
          sessionStorage.removeItem("practiceFromCreated");
          navigate("/");
        }}
        mode={practiceMode}
        onSaveResult={
          practiceFromCreated
            ? (result) => setHistoryList((prev) => [result, ...prev])
            : undefined
        }
        currentUser={currentUser}
      />
    );

  const handleCreateExam = (exam) => setSettingExam(exam);
  const handlePracticeCreated = (exam, mode = "exam") => {
    setPracticeExam(exam);
    setPracticeMode(mode);
    setPracticeFromCreated(true);
  };
  const handlePracticeOther = (exam, mode = "practice") => {
    setPracticeExam(exam);
    setPracticeMode(mode);
    setPracticeFromCreated(false);
  };

  const handleConfirm = async (settings) => {
    try {
      const customExam = await customExamApi.create({
        originExamId: settingExam.id,
        timeLimit: settings.time,
        questionCount: settings.questions,
        userId: currentUser?.id,
        userEmail: currentUser?.email,
        title: settingExam.title,
      });
      const examData = await customExamApi.getTakeDetail(customExam.customExamId);
      
      const newPracticeExam = {
        ...settingExam,
        customExamId: examData.customExamId,
        time: examData.timeLimit,
        realQuestions: examData.questions.map(mappers.question),
      };
      
      setSettingExam(null);
      setSuccessExamData(newPracticeExam);
    } catch (err) {
      setSettingExam(null);
      setToast(`❌ Lỗi tạo đề: ${err.message}`);
      setTimeout(() => setToast(null), 3500);
    }
  };

  // ==========================================
  // KHỐI 1: GIAO DIỆN KHI CHƯA ĐĂNG NHẬP
  // ==========================================
  if (!isLoggedIn) {
    const goLogin = () => navigate("/login");
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f8faff",
          fontFamily: "'Segoe UI', sans-serif",
        }}
      >
        {activePage !== "admin" && (
          <Header
            activePage={activePage}
            setPage={setPage}
            isLoggedIn={false}
            setIsLoggedIn={setIsLoggedIn}
          />
        )}
        <Routes>
          <Route
            path="/login"
            element={
              <LoginPage setPage={setPage} setIsLoggedIn={setIsLoggedIn} />
            }
          />
          <Route
            path="*"
            element={
              <>
                <HomePage
                  onCreateExam={goLogin}
                  onPractice={goLogin}
                  onGoBank={goLogin}
                  onRequireLogin={goLogin}
                />
                <Footer />
              </>
            }
          />
        </Routes>
      </div>
    );
  }

  // ==========================================
  // KHỐI 2: GIAO DIỆN KHI ĐÃ ĐĂNG NHẬP (LỖI CỦA BẠN NẰM Ở ĐÂY)
  // ==========================================
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f8faff",
        fontFamily: "'Segoe UI', sans-serif",
      }}
    >
      {/* 🌟 ẨN HEADER KHI ĐANG Ở TRANG ADMIN 🌟 */}
      {activePage !== "admin" && (
        <Header
          activePage={activePage}
          setPage={setPage}
          isLoggedIn={isLoggedIn}
          setIsLoggedIn={setIsLoggedIn}
          currentUser={currentUser}
        />
      )}
      
      <Routes>
        <Route
          path="/"
          element={
            <>
              <HomePage
                onCreateExam={handleCreateExam}
                onPractice={handlePracticeOther}
                onEditExam={(exam) => setEditExam(exam)}
                onGoBank={() => navigate("/bank")}
                currentUser={currentUser}
                onExamCreated={() => setExamRefreshKey((k) => k + 1)}
                refreshKey={examRefreshKey}
              />
              <Footer />
            </>
          }
        />
        <Route
          path="/my-exams"
          element={
            <>
              <MyExamsPage
                onCreateExam={handleCreateExam}
                onPractice={handlePracticeOther}
                onEditExam={(exam) => setEditExam(exam)}
                currentUser={currentUser}
                onExamCreated={() => setExamRefreshKey((k) => k + 1)}
              />
              <Footer />
            </>
          }
        />
        <Route
          path="/created"
          element={
            <>
              <CreatedExamsPage
                onCreateExam={handleCreateExam}
                onPractice={handlePracticeCreated}
                onGoMyExams={() => navigate("/my-exams")}
                currentUser={currentUser}
              />
              <Footer />
            </>
          }
        />
        <Route
          path="/bank"
          element={
            <>
              <BankPage
                onCreateExam={handleCreateExam}
                onPractice={handlePracticeOther}
                refreshKey={examRefreshKey}
              />
              <Footer />
            </>
          }
        />
        <Route
          path="/history"
          element={
            <>
              <HistoryPage
                onPractice={handlePracticeOther}
                historyList={historyList}
                onReview={(exam) => {
                  setPracticeExam(exam);
                  setPracticeMode("review");
                  setPracticeFromCreated(false);
                }}
              />
              <Footer />
            </>
          }
        />
        
        <Route
          path="/profile"
          element={
            <>
              <ProfilePage
                currentUser={currentUser || {}}
                setIsLoggedIn={setIsLoggedIn}
                setPage={setPage}
              />
              <Footer />
            </>
          }
        />

        {/* TRANG ADMIN KHÔNG CÓ FOOTER, HEADER ĐÃ BỊ ẨN PHÍA TRÊN */}
        <Route
          path="/admin"
          element={
            currentUser?.role === "ADMIN" ? (
              <AdminPage currentUser={currentUser} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {settingExam && (
        <SettingModal
          exam={settingExam}
          onClose={() => setSettingExam(null)}
          onConfirm={handleConfirm}
        />
      )}
      {successExamData && (
        <SuccessActionModal
          onClose={() => setSuccessExamData(null)}
          onTakeExam={() => {
            setPracticeExam(successExamData);
            setPracticeMode("exam");
            setPracticeFromCreated(true);
            setSuccessExamData(null);
          }}
          onPracticeExam={() => {
            setPracticeExam(successExamData);
            setPracticeMode("practice");
            setPracticeFromCreated(true);
            setSuccessExamData(null);
          }}
        />
      )}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 28,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#0f172a",
            color: "#fff",
            padding: "14px 24px",
            borderRadius: 14,
            fontSize: 14,
            fontWeight: 600,
            boxShadow: "0 8px 32px rgba(0,0,0,0.25)",
            zIndex: 9999,
            whiteSpace: "nowrap",
          }}
        >
          {toast}
        </div>
      )}

      {/* Nút Floating Báo Cáo Lỗi Web (Chỉ hiện khi là User thường và đã đăng nhập) */}
      {isLoggedIn && currentUser?.role !== "ADMIN" && activePage !== "admin" && (
        <button
          onClick={() => setShowReportModal(true)}
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            width: 48,
            height: 48,
            borderRadius: "50%",
            background: "#f43f5e",
            color: "white",
            border: "none",
            boxShadow: "0 4px 16px rgba(244, 63, 94, 0.4)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
            zIndex: 1000,
            transition: "all 0.2s"
          }}
          title="Báo cáo sự cố hệ thống"
          onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.1)"}
          onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
        >
          ⚠️
        </button>
      )}

      {showReportModal && (
        <ReportIssueModal 
          onClose={() => setShowReportModal(false)}
          currentUser={currentUser}
          setToast={(msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); }}
        />
      )}
    </div>
  );
}

function ReportIssueModal({ onClose, currentUser, setToast }) {
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!desc.trim()) return;
    setLoading(true);
    try {
      await reportApi.reportSystemIssue({
        description: desc,
        userId: currentUser?.id
      });
      setToast("✅ Đã gửi báo cáo sự cố thành công!");
      onClose();
    } catch (e) {
      setToast("❌ Lỗi khi gửi báo cáo: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.6)", backdropFilter: "blur(4px)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
      <div style={{ background: "#fff", width: 420, borderRadius: 24, padding: 24, animation: "fadeInUp 0.3s ease" }} onClick={e => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 16px", fontSize: 18, color: "#0f172a", fontWeight: 800 }}>⚠️ Báo Cáo Sự Cố Hệ Thống</h3>
        <p style={{ margin: "0 0 20px", fontSize: 14, color: "#64748b" }}>Nếu bạn gặp lỗi web (VD: không tải được trang, mất nút bấm...), hãy mô tả chi tiết tại đây để Admin xử lý.</p>
        <textarea 
          rows="4" 
          value={desc} 
          onChange={e => setDesc(e.target.value)}
          placeholder="Mô tả sự cố bạn gặp phải..."
          style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #e2e8f0", background: "#f8fafc", fontSize: 14, marginBottom: 20, resize: "none", outline: "none", boxSizing: "border-box" }}
        />
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 12, borderRadius: 12, border: "1px solid #e2e8f0", background: "white", color: "#64748b", fontWeight: 700, cursor: "pointer" }}>Hủy</button>
          <button onClick={handleSubmit} disabled={loading || !desc.trim()} style={{ flex: 1, padding: 12, borderRadius: 12, border: "none", background: "#f43f5e", color: "white", fontWeight: 700, cursor: (loading || !desc.trim()) ? "not-allowed" : "pointer", opacity: (loading || !desc.trim()) ? 0.6 : 1 }}>
            {loading ? "Đang gửi..." : "Gửi Báo Cáo"}
          </button>
        </div>
      </div>
      <style>{`@keyframes fadeInUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

function SuccessActionModal({ onClose, onTakeExam, onPracticeExam }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(6px)" }}>
      <div style={{ background: "#fff", borderRadius: 20, padding: "36px 40px", width: 420, boxShadow: "0 25px 60px rgba(29,78,216,0.2)", position: "relative", textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}></div>
        <h3 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginBottom: 8 }}>Tạo đề thi thành công!</h3>
        <p style={{ fontSize: 14, color: "#64748b", marginBottom: 28 }}>Bạn muốn bắt đầu làm bài ngay hay luyện tập để làm quen với đề?</p>
        
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <button 
            onClick={onTakeExam}
            style={{ padding: "14px 0", borderRadius: 12, border: "none", background: "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer", boxShadow: "0 4px 14px rgba(29,78,216,0.35)", transition: "transform 0.2s" }}
            onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-2px)"}
            onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}
          >
            Làm bài thi ngay 
          </button>
          <button 
            onClick={onPracticeExam}
            style={{ padding: "14px 0", borderRadius: 12, border: "2px solid #38bdf8", background: "#f0f9ff", color: "#0284c7", fontWeight: 700, fontSize: 15, cursor: "pointer", transition: "transform 0.2s" }}
            onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-2px)"}
            onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}
          >
            Luyện đề (Không tính điểm)
          </button>
          <button 
            onClick={onClose}
            style={{ padding: "12px 0", borderRadius: 12, border: "none", background: "transparent", color: "#64748b", fontWeight: 600, fontSize: 14, cursor: "pointer", marginTop: 4, transition: "color 0.2s" }}
            onMouseEnter={(e) => e.currentTarget.style.color = "#0f172a"}
            onMouseLeave={(e) => e.currentTarget.style.color = "#64748b"}
          >
            Để sau
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInner />
    </BrowserRouter>
  );
}