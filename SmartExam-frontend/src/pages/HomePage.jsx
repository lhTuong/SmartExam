import { useState, useEffect } from "react";
import { Icons, Icon } from "../constants.jsx";
import { examApi, aiApi, categoryApi, mappers } from "../api.js";
import { ExamGrid } from "../components/ExamCard.jsx";

function HomePage({ onCreateExam, onPractice, onGoBank, onRequireLogin, onEditExam, currentUser, onExamCreated, refreshKey = 0 }) {
  const guard = onRequireLogin || null;

  const [uploadedFile, setUploadedFile] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isPublic, setIsPublic] = useState(null);
  
  // 🌟 KHAI BÁO STATE MỚI
  const [selectedCategoryId, setSelectedCategoryId] = useState("1");
  const [categoriesList, setCategoriesList] = useState([]);

  const [creating, setCreating] = useState(false);
  const [done, setDone] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [savedExam, setSavedExam] = useState(null);

  const [exploreExams, setExploreExams] = useState([]);
  const [loadingExplore, setLoadingExplore] = useState(true);

  useEffect(() => {
    setLoadingExplore(true); 

    const loadExams = async () => {
      try {
        const [catRes, examsRes] = await Promise.allSettled([
          categoryApi.getAll(),
          examApi.getPublic()
        ]);

        if (catRes.status === "fulfilled" && Array.isArray(catRes.value)) {
          setCategoriesList(catRes.value);
        }

        if (examsRes.status === "fulfilled") {
          let likedSet = new Set();
          if (currentUser?.id) {
             const favPublic = await examApi.getFavorites(currentUser.id).catch(() => []);
             favPublic.forEach(fav => likedSet.add(fav.id || fav.examId));
          }

          const finalExams = examsRes.value.map(item => ({
             ...mappers.examPublic(item),
             subject: item.subject || item.category || "Chung",
             isLikedByMe: likedSet.has(item.id) 
          }));

          setExploreExams(finalExams.slice(0, 8));
        }
      } catch (error) {
        console.error("Lỗi kéo dữ liệu:", error);
      } finally {
        setLoadingExplore(false);
      }
    };

    loadExams();
  }, [refreshKey, currentUser]); 

  const handleToggleFavorite = async (examToToggle) => {
    if (guard) { guard(); return; } 
    const isCurrentlyLiked = examToToggle.isLikedByMe;
    setExploreExams(prevExams => prevExams.map(ex => ex.id === examToToggle.id ? { 
      ...ex, 
      isLikedByMe: !isCurrentlyLiked,
      likes: (ex.likes || 0) + (isCurrentlyLiked ? -1 : 1)
    } : ex));
    try {
      await examApi.toggleFavorite(examToToggle.id, currentUser.id);
    } catch (error) {
      setExploreExams(prevExams => prevExams.map(ex => ex.id === examToToggle.id ? { 
        ...ex, 
        isLikedByMe: isCurrentlyLiked,
        likes: (ex.likes || 0) + (isCurrentlyLiked ? 1 : -1)
      } : ex));
      alert("Không thể thực hiện. Vui lòng thử lại sau!");
    }
  };

  const handleReport = async (examToReport) => {
    if (guard) { guard(); return; }
    const reason = window.prompt(`Bạn muốn báo cáo đề thi "${examToReport.title}" vì lý do gì?`);
    if (reason && reason.trim() !== "") {
       alert(`Cảm ơn bạn. Báo cáo cho đề thi "${examToReport.title}" đã được ghi nhận.`);
    }
  };

  const ACCEPTED = [".pdf", ".docx", ".doc", ".txt"];
  const MAX_MB = 20;

  const handleFileChange = (e) => {
    if (guard) { e.target.value = ""; guard(); return; }
    const f = e.target.files[0];
    if (!f) return;
    const ext = "." + f.name.split(".").pop().toLowerCase();
    if (!ACCEPTED.includes(ext)) { alert(`Chỉ chấp nhận: ${ACCEPTED.join(", ")}`); return; }
    if (f.size > MAX_MB * 1024 * 1024) { alert(`File tối đa ${MAX_MB}MB`); return; }
    setUploadedFile(f);
    setDone(false); setIsPublic(null); setAiProgress(0);
    // 🌟 SỬA ĐÂY: Dùng setSelectedCategoryId thay vì setSelectedSubject
    setSelectedCategoryId("1"); 
  };

  const removeFile = (e) => {
    e.stopPropagation();
    setUploadedFile(null);
    setDone(false); setIsPublic(null); setAiProgress(0);
    document.getElementById("hero-file-input").value = "";
  };

  const handleClickCreate = () => {
    if (guard) { guard(); return; }
    if (!uploadedFile) { alert("Vui lòng tải file lên trước!"); return; }
    setIsPublic(null);
    setShowShareModal(true);
  };

  const handleConfirmCreate = async () => {
    if (isPublic === null) return;
    setShowShareModal(false);
    setCreating(true);
    setAiProgress(10);
    try {
      const aiRawJson = await aiApi.uploadFile(uploadedFile); // Đã sửa tên hàm
      setAiProgress(55);
      
      let questions = [];
      try {
        const cleaned = typeof aiRawJson === "string" ? aiRawJson.replace(/`{3}json|`{3}/g, "").trim() : JSON.stringify(aiRawJson);
        questions = JSON.parse(cleaned);
      } catch { questions = []; }
      
      if (!Array.isArray(questions) || questions.length === 0) {
        throw new Error("Không thể đọc câu hỏi từ AI. Vui lòng thử lại.");
      }

      const saved = await examApi.saveFull({
        title: uploadedFile.name.replace(/\.[^/.]+$/, ""),
        categoryId: parseInt(selectedCategoryId), // 🌟 SỬA ĐÂY: Gửi ID danh mục
        questions,
        userId: currentUser?.id,
      });
      
      setAiProgress(80);
      await examApi.updateStatus(saved.id, isPublic ? "Public" : "Private");
      setAiProgress(100);
      
      setTimeout(() => {
        setCreating(false);
        setDone(true);
        setSavedExam({ ...saved, title: saved.title || uploadedFile.name.replace(/\.[^/.]+$/, "") });
        if (onExamCreated) onExamCreated();
      }, 300);
    } catch (err) {
      console.error("Lỗi tạo đề:", err);
      setCreating(false);
      alert("Lỗi tạo đề: " + err.message);
    }
  };

  const fmt = (b) => b > 1024*1024 ? (b/1024/1024).toFixed(1)+" MB" : (b/1024).toFixed(0)+" KB";
  const getExt = (name) => name?.split(".").pop().toLowerCase();

  return (
    <div className="min-h-screen bg-white">
      {/* --- HERO SECTION --- */}
      <section className="bg-dots-pattern border-b border-slate-100 py-16 md:py-24 relative overflow-hidden">
        <div className="max-w-[1400px] mx-auto px-4 md:px-6 grid lg:grid-cols-2 gap-16 items-center relative z-10">
          
          <div className="space-y-8 text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 text-blue-500 font-bold text-sm border border-blue-100 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span> Nền tảng ôn thi thông minh #1 Việt Nam
            </div>
            
            <h1 className="text-[52px] md:text-[60px] font-black text-slate-800 leading-[1.1] mb-6 tracking-tight">
              Ôn thi hiệu quả <br/> với <span className="text-blue-500">Trí tuệ AI</span>
            </h1>
            
            <p className="text-slate-500 text-lg mb-8 max-w-[500px] leading-relaxed font-medium">
              Tải lên tài liệu của bạn, AI sẽ tự động tạo đề thi phù hợp. Khám phá kho đề thi phong phú với hơn <span className="font-bold text-blue-500">50,000 câu hỏi</span>.
            </p>
            
            <div className="flex flex-wrap items-center gap-4 mb-8">
              <input id="hero-file-input" type="file" accept=".pdf,.docx,.doc,.txt" className="hidden" onChange={handleFileChange} />
              
              {!uploadedFile ? (
                <button onClick={() => document.getElementById("hero-file-input").click()} className="bg-blue-500 hover:bg-blue-600 text-white px-7 py-3.5 rounded-xl font-bold flex items-center gap-2.5 shadow-lg shadow-blue-500/30 transition-all text-[15px]">
                  <Icon path={Icons.upload} size={18} color="#fff" /> Tải file lên
                </button>
              ) : (
                <div className="flex items-center gap-4 px-5 py-3 rounded-xl border-2 border-blue-200 bg-blue-50 shadow-sm">
                  <span className="text-2xl">{getExt(uploadedFile.name) === "pdf" ? "📄" : "📝"}</span>
                  <div className="flex-1 min-w-[150px]">
                    <div className="text-[14px] font-bold text-blue-500 truncate">{uploadedFile.name}</div>
                    <div className="text-xs text-blue-400 font-medium">{fmt(uploadedFile.size)}</div>
                  </div>
                  <button onClick={removeFile} className="p-1.5 bg-white hover:bg-blue-100 rounded-lg text-blue-500 transition-colors shadow-sm border border-blue-100">
                    <Icon path={Icons.close} size={14} color="currentColor" />
                  </button>
                </div>
              )}

              <button onClick={handleClickCreate} disabled={creating} className={`border-2 px-7 py-3.5 rounded-xl font-bold flex items-center gap-2 transition-all text-[15px] ${creating ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed' : 'border-blue-100 text-blue-500 hover:bg-blue-50'}`}>
                {creating ? <><div className="w-4 h-4 border-2 border-slate-300 border-t-blue-500 rounded-full animate-spin" /> Đang tạo...</> : "+ Tạo đề thi"}
              </button>
            </div>

            {uploadedFile && !creating && !done && (
              <div className="mb-8 space-y-3 max-w-[460px]">
                <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl">
                  <span className="text-xl leading-none"></span>
                  <p className="text-[14px] text-blue-700 leading-relaxed m-0 font-medium">Để đáp án chính xác 100%, hãy thêm dấu <strong>*</strong> vào đáp án đúng. <br/>Ví dụ: <code className="bg-white px-1.5 py-0.5 rounded text-blue-500 border border-blue-100 shadow-sm">A. Đáp án đúng *</code></p>
                </div>
              </div>
            )}

            {creating && (
              <div className="mb-8 max-w-[460px] bg-white p-5 rounded-2xl border border-blue-100 shadow-lg shadow-blue-500/10">
                <div className="flex justify-between mb-3">
                  <span className="text-[14px] font-bold text-slate-600 flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div> AI đang phân tích...</span>
                  <span className="text-[14px] font-black text-blue-500">{Math.min(Math.round(aiProgress), 100)}%</span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full transition-all duration-300" style={{ width: `${Math.min(aiProgress, 100)}%` }} />
                </div>
              </div>
            )}

            {done && savedExam && (
              <div className="mt-4 p-5 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-between shadow-sm animate-[fadeInUp_0.3s_ease]">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-xl shadow-sm">✨</div>
                    <div>
                       <div className="text-sm font-bold text-blue-800">Tạo đề thi thành công!</div>
                       <div className="text-xs text-blue-500">Bộ đề đã sẵn sàng trong thư viện.</div>
                    </div>
                 </div>
                 <button onClick={() => onPractice(savedExam, "practice")} className="px-5 py-2.5 bg-blue-500 text-white text-sm font-bold rounded-xl hover:bg-blue-600 shadow-md">
                    Luyện ngay
                 </button>
              </div>
            )}

            {!creating && !done && (
              <div className="flex gap-6 text-[14px] font-bold text-slate-400 mt-8">
                <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-300"></div> Miễn phí hoàn toàn</span>
                <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-300"></div> Không cần đăng ký</span>
                <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-300"></div> Cập nhật liên tục</span>
              </div>
            )}
          </div>

          <div className="relative group perspective-1000 hidden md:block">
            <div className="absolute -inset-4 bg-blue-500/20 rounded-[48px] blur-3xl opacity-50 transition-all duration-700"></div>
            <div className="relative bg-blue-500 rounded-[32px] p-8 shadow-2xl border border-white/10 overflow-hidden transform transition-transform duration-500 hover:scale-[1.02]">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
              
              <div className="flex justify-between items-center mb-8 relative z-10">
                <div className="flex gap-3">
                  <div className="bg-white rounded-full px-4 py-2 shadow-sm flex items-center gap-2">
               
                    <span className="text-blue-500 text-[12px] font-black uppercase tracking-wider">Tạo đề siêu nhanh</span>
                  </div>
                  <div className="bg-white rounded-full px-4 py-2 shadow-sm flex items-center gap-2">
                    <span className="text-blue-500 text-[12px] font-black uppercase tracking-wider">Bảo mật 100%</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 relative z-10">
                {[
                  { label: "Câu hỏi", val: "5K+", icon: " ", delay: "0s" },
                  { label: "Người dùng", val: "1K+", icon: " ", delay: "0.2s" },
                  { label: "Đậu kỳ thi", val: "98%", icon: " ", delay: "0.4s" },
                  { label: "Đánh giá", val: "4.9★", icon: " ", delay: "0.6s" },
                ].map((s, i) => (
                  <div key={i} className="bg-white/10 border border-white/10 rounded-2xl p-5 backdrop-blur-sm hover:bg-white/20 transition-colors cursor-default" style={{ animation: `floatUpDown ${3 + i * 0.5}s ease-in-out infinite alternate`, animationDelay: s.delay }}>
                    <div className="text-2xl mb-2 opacity-90">{s.icon}</div>
                    <div className="text-3xl font-black text-white mb-1 tracking-tight">{s.val}</div>
                    <div className="text-white/70 text-[11px] font-bold uppercase tracking-widest">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- DISCOVER SECTION --- */}
      <section className="py-20 bg-[#f8faff] border-t border-slate-100">
        <div className="max-w-[1400px] mx-auto px-4 md:px-6">
          <div className="mb-10">
            <h4 className="text-[12px] font-bold text-blue-500 uppercase tracking-widest mb-3 flex items-center gap-2">
              <span className="w-1 h-3.5 bg-blue-500 rounded-full"></span> Thư viện đề thi
            </h4>
            <h2 className="text-3xl md:text-[36px] font-black text-slate-900 mb-3 tracking-tight">Khám phá kho đề thi</h2>
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <p className="text-slate-500 font-medium text-[14px]">500+ bộ đề thi từ cộng đồng</p>
              <div className="relative w-full md:w-[280px]">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Icon path={Icons.search} size={15} color="currentColor" />
                </span>
                <input placeholder="Tìm đề thi..." className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-blue-500 outline-none text-[13px] font-medium transition-colors shadow-sm" />
              </div>
            </div>
          </div>

          {loadingExplore ? (
            <div className="text-center py-24 text-slate-400">
               <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
               <div className="font-bold text-[14px]">Đang tải thư viện đề thi...</div>
            </div>
          ) : exploreExams.length > 0 ? (
            <ExamGrid 
              exams={exploreExams} 
              onCreateExam={onCreateExam} 
              onPractice={onPractice} 
              onToggleFavorite={handleToggleFavorite}
              onReport={handleReport}
            />
          ) : (
            <div className="text-center py-24 bg-white border border-slate-100 rounded-3xl shadow-sm">
              <div className="text-5xl mb-4"></div>
              <div className="font-black text-lg text-slate-800">Chưa có đề thi công khai nào</div>
              <div className="text-sm text-slate-500 mt-1">Hãy tạo đề thi đầu tiên và chia sẻ cùng cộng đồng!</div>
            </div>
          )}

          {exploreExams.length > 0 && (
            <div className="text-center mt-12">
              <button onClick={() => onGoBank()} className="px-6 py-3 bg-white border border-blue-200 text-blue-500 font-bold text-[13px] rounded-full shadow-sm hover:bg-blue-50 transition-all flex items-center justify-center gap-2 mx-auto">
                Xem thêm đề thi <Icon path={Icons.arrowRight} size={14} color="currentColor" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* --- MODAL SHARE AI --- */}
      {showShareModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[2000] p-4">
          <div className="bg-white rounded-[32px] p-8 w-full max-w-[440px] relative shadow-2xl animate-[fadeInUp_0.2s_ease-out]">
            <div className="absolute top-0 left-0 right-0 h-2 bg-blue-500 rounded-t-[32px]" />
            <button onClick={() => setShowShareModal(false)} className="absolute top-6 right-6 p-2 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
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
    <option key={c.id} value={c.id}>{c.name}</option> // 🌟 Lưu value là c.id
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
              <button onClick={() => setShowShareModal(false)} className="flex-1 py-3.5 rounded-xl border-2 border-slate-100 bg-white text-slate-500 font-bold hover:bg-slate-50 transition-colors">
                Hủy
              </button>
              <button onClick={handleConfirmCreate} disabled={isPublic === null} className={`flex-[2] py-3.5 rounded-xl text-white font-black transition-all ${isPublic === null ? "bg-slate-200 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-600 shadow-md shadow-blue-500/30"}`}>
                {isPublic === null ? "Chọn tùy chọn" : " Bắt đầu tạo đề thi"}
              </button>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes floatUpDown {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
      `}</style>
    </div>
  );
}

export default HomePage;