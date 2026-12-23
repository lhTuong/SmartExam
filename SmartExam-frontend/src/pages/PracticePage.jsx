import { useState, useEffect, useCallback, useRef } from "react";
import { Icons, Icon, SUBJECT_COLORS } from "../constants.jsx";
import { examApi, customExamApi, aiApi } from "../api.js";
import VoicePanel, { useVoiceControl } from "../components/VoiceControl.jsx";

const OPT_LABELS = ["A", "B", "C", "D"];

function PracticePage({
  exam,
  onBack,
  onGoHome,
  mode = "exam",
  onSaveResult,
  currentUser,
}) {
  const isPractice = mode === "practice";
  const isReview = mode === "review";

  // ─── localStorage save/restore ────────────────────────────────
  const storageKey = `smartExam_${mode}_${exam.customExamId || exam.id}_${currentUser?.id || "guest"}`;
  const [savedData] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [questions, setQuestions] = useState(exam.realQuestions || []);
  const [loadingQ, setLoadingQ] = useState(!exam.realQuestions);
  const [answers, setAnswers] = useState(savedData?.answers || {});
  const [flagged, setFlagged] = useState(savedData?.flagged || {});
  const [submitted, setSubmitted] = useState(isReview ? true : false);
  const [activeQ, setActiveQ] = useState(savedData?.activeQ || 0);
  const [timeElapsed, setTimeElapsed] = useState(savedData?.timeElapsed || 0);
  const [timeLeft, setTimeLeft] = useState(
    savedData?.timeLeft ?? (exam.time || 0) * 60,
  );
  const [showConfirm, setShowConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [aiExplanations, setAiExplanations] = useState({});
  
  const subjectColor = SUBJECT_COLORS[exam.subject] || "#2563eb"; // Giữ nguyên để tương thích, nhưng ta sẽ dùng text-blue-500/bg-blue-500 nhiều hơn

  // Lưu tiến độ vào localStorage
  useEffect(() => {
    if (submitted) {
      localStorage.removeItem(storageKey);
      return;
    }
    localStorage.setItem(
      storageKey,
      JSON.stringify({ answers, flagged, activeQ, timeElapsed, timeLeft }),
    );
  }, [answers, flagged, activeQ, timeElapsed, timeLeft, submitted, storageKey]);

  useEffect(() => {
    if (exam.realQuestions) return;

    const loadQuestions = async () => {
      try {
        if (isReview && exam.resultId) {
          const historyDetails = await customExamApi.getResultDetails(exam.resultId);
          if (historyDetails && historyDetails.length > 0) {
            const mappedQuestions = historyDetails.map((item) => {
              const rawOpts = Array.isArray(item.options) ? item.options : [];
              const opts = rawOpts.map((o, i) =>
                /^[A-D]\.\s/.test(String(o)) ? String(o) : `${OPT_LABELS[i]}. ${o}`,
              );

              let ansIndex = 0;
              if (item.correctAnswer) {
                const cleanAns = item.correctAnswer.trim().toUpperCase();
                if (["A", "B", "C", "D"].includes(cleanAns)) {
                  ansIndex = OPT_LABELS.indexOf(cleanAns);
                } else {
                  ansIndex = opts.findIndex((opt) => opt.toUpperCase().includes(cleanAns));
                }
              }

              return {
                id: item.questionId,
                q: item.questionContent || "(Câu hỏi trống)",
                opts: opts,
                ans: Math.max(0, ansIndex),
                explanation: "",
              };
            });
            setQuestions(mappedQuestions);

            const mappedAnswers = {};
            historyDetails.forEach((item, index) => {
              if (item.selectedAnswerContent && item.selectedAnswerContent.trim() !== "") {
                const userSelectedText = item.selectedAnswerContent.replace(/^[A-D]\.\s*/, "").trim().toLowerCase();
                const optIdx = mappedQuestions[index].opts.findIndex((opt) => {
                  const cleanOpt = opt.replace(/^[A-D]\.\s*/, "").trim().toLowerCase();
                  return cleanOpt === userSelectedText || cleanOpt.includes(userSelectedText) || userSelectedText.includes(cleanOpt);
                });
                if (optIdx !== -1) { mappedAnswers[item.questionId] = optIdx; }
              }
            });
            setAnswers(mappedAnswers);
            setSubmitted(true);
          }
        } else {
          let detail = null;
          try {
            if (exam.isCustom) detail = await customExamApi.getTakeDetail(exam.id);
            else detail = await examApi.getDetail(exam.id);
          } catch (_) {
            if (!exam.isCustom) detail = await examApi.getPublicDetail(exam.id);
          }

          if (detail?.questions?.length) {
            setQuestions(
              detail.questions.map((q) => {
                const rawOpts = Array.isArray(q.options) ? q.options : [];
                const opts = rawOpts.length > 0
                    ? rawOpts.map((o, i) => {
                        if (!o) return OPT_LABELS[i] + ". (Trống)";
                        return /^[A-D]\.\s/.test(String(o)) ? String(o) : `${OPT_LABELS[i]}. ${o}`;
                      })
                    : ["A. (Trống)", "B. (Trống)", "C. (Trống)", "D. (Trống)"];
                return {
                  id: q.id,
                  q: q.questionContent || "(Câu hỏi trống)",
                  opts,
                  ans: q.answer ? OPT_LABELS.indexOf(q.answer.trim().toUpperCase()) : 0,
                  explanation: "",
                };
              }),
            );
          }
        }
      } catch (err) {
        console.error("Không tải được dữ liệu:", err);
      } finally {
        setLoadingQ(false);
      }
    };
    loadQuestions();
  }, [exam.id, exam.resultId, exam.realQuestions, mode, exam.isCustom]);

  useEffect(() => {
    if (submitted) return;
    const t = setInterval(() => {
      if (isPractice) {
        setTimeElapsed((p) => p + 1);
      } else {
        setTimeLeft((p) => {
          if (p <= 1) {
            clearInterval(t);
            setSubmitted(true);
            handleSubmit();
            return 0;
          }
          return p - 1;
        });
      }
    }, 1000);
    return () => clearInterval(t);
  }, [submitted, isPractice]);

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  
  const answeredCount = Object.keys(answers).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;
  const scoreCount = submitted ? questions.filter((q) => answers[q.id] === q.ans).length : 0;
  const progressPercentage = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;
  const pct = submitted ? Math.round((scoreCount / questions.length) * 100) : 0;
  // const passed = (scoreCount / questions.length) * 100 >= 50; // Không dùng biến này ở đây
  const timerWarning = !isPractice && timeLeft < 120 && !submitted;

  const [expandedExp, setExpandedExp] = useState({});
  const toggleExp = (qId) => setExpandedExp((p) => ({ ...p, [qId]: !p[qId] }));

  const handleSelect = (qId, idx) => {
    if (!submitted) setAnswers((p) => ({ ...p, [qId]: idx }));
  };
  const toggleFlag = (qId) => setFlagged((p) => ({ ...p, [qId]: !p[qId] }));

  const handleAskAI = async (qId, userAnsIdx) => {
    if (aiExplanations[qId]?.loading) return;
    setAiExplanations((p) => ({ ...p, [qId]: { loading: true } }));
    try {
      const currentQ = questions.find((q) => q.id === qId);
      const selectedOpt = userAnsIdx !== undefined ? currentQ.opts[userAnsIdx] : "Không chọn";
      const res = await aiApi.explain(qId, selectedOpt);
      setAiExplanations((p) => ({ ...p, [qId]: { loading: false, data: res } }));
    } catch (err) {
      setAiExplanations((p) => ({ ...p, [qId]: { loading: false, error: "Hệ thống AI đang quá tải, vui lòng thử lại sau!" } }));
    }
  };

  const [voiceToast, setVoiceToast] = useState(null);
  const voiceToastRef = useRef(null);
  const showVoiceToast = useCallback((msg, type = "info") => {
    clearTimeout(voiceToastRef.current);
    setVoiceToast({ msg, type });
    voiceToastRef.current = setTimeout(() => setVoiceToast(null), 2500);
  }, []);

  const handleSubmit = useCallback(async () => {
    setShowConfirm(false);
    setSubmitted(true);
    const formattedAnswers = questions.map((q) => {
      const selectedIdx = answers[q.id];
      return { questionId: q.id, selectedOption: selectedIdx !== undefined ? q.opts[selectedIdx] : "" };
    });

    if (isPractice) {
      try {
        await examApi.practiceSubmit({ userId: currentUser?.id, examId: exam.id, answers: formattedAnswers });
      } catch (e) { console.error("Lỗi nộp luyện tập:", e); }
    } else {
      try {
        const totalSeconds = (exam.time || 0) * 60;
        const timeTaken = totalSeconds - timeLeft;
        const result = await customExamApi.submit({ userId: currentUser?.id, customExamId: exam.customExamId || exam.id, answers: formattedAnswers, timeTakenSeconds: timeTaken });
        if (onSaveResult) {
          const now = new Date();
          const dateStr = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
          onSaveResult({ ...exam, score: Math.round(result.score ?? 0), date: dateStr, status: (result.score ?? 0) >= 50 ? "Đạt" : "Không đạt", resultId: result.resultId ?? Date.now() });
        }
      } catch (e) {
        const finalScore = Math.round((questions.filter((q) => answers[q.id] === q.ans).length / questions.length) * 100);
        const now = new Date();
        const dateStr = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
        if (onSaveResult) onSaveResult({ ...exam, score: finalScore, date: dateStr, status: finalScore >= 50 ? "Đạt" : "Không đạt", resultId: Date.now() });
      }
    }
  }, [isPractice, currentUser, exam, answers, questions, onSaveResult, timeLeft]);

  const handleForceExit = async () => {
    setShowExitConfirm(false);
    setSubmitted(true);
    const formattedAnswers = questions.map((q) => ({ questionId: q.id, selectedOption: "" }));

    if (isPractice) {
      try { await examApi.practiceSubmit({ userId: currentUser?.id, examId: exam.id, answers: formattedAnswers }); } catch (e) { console.error(e); }
    } else {
      try {
        const totalSeconds = (exam.time || 0) * 60;
        const timeTaken = totalSeconds - timeLeft;
        const result = await customExamApi.submit({ userId: currentUser?.id, customExamId: exam.customExamId || exam.id, answers: formattedAnswers, timeTakenSeconds: timeTaken });
        if (onSaveResult) {
          const now = new Date();
          const dateStr = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
          onSaveResult({ ...exam, score: 0, date: dateStr, status: "Không đạt", resultId: result.resultId ?? Date.now() });
        }
      } catch (e) {
        if (onSaveResult) {
          const now = new Date();
          const dateStr = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
          onSaveResult({ ...exam, score: 0, date: dateStr, status: "Không đạt", resultId: Date.now() });
        }
      }
    }
    localStorage.removeItem(storageKey);
    onBack();
  };

  const { listening, toggle: toggleVoice, transcript } = useVoiceControl({ questions, activeQ, setActiveQ, answers, setAnswers, flagged, setFlagged, submitted, setShowConfirm, showConfirm, onConfirm: handleSubmit, onToast: showVoiceToast });

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercentage / 100) * circumference;

  if (loadingQ) return (
    <div className="min-h-screen bg-[#f4f7fe] flex flex-col items-center justify-center gap-5">
      <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
      <div className="text-blue-500 font-bold text-lg">Đang tải câu hỏi...</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f7fe] font-sans flex flex-col relative">
      
      {/* --- HEADER --- */}
      <header className="sticky top-0 z-[100] bg-white border-b border-slate-200 h-16 flex items-center px-4 md:px-8 justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={() => { if (!submitted) setShowExitConfirm(true); else onBack(); }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-bold hover:bg-slate-50 transition-colors text-sm"
          >
            <Icon path={Icons.arrowLeft} size={15} /> Thoát
          </button>
          
          <div className="hidden md:flex flex-col ml-2">
            <div className="flex items-center gap-2.5">
              <h1 className="text-[15px] font-black text-slate-800 uppercase tracking-tight">{exam.title}</h1>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 ${isPractice ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-blue-50 text-blue-500 border border-blue-200'}`}>
                {isPractice ? "Luyện tập" : "Thi"}
              </span>
            </div>
            <span className="text-[12px] font-medium text-slate-400 mt-0.5">
              Chung • {questions.length} câu hỏi • {isPractice ? "Không giới hạn thời gian" : `${exam.time} phút`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {submitted ? (
             <div className="flex items-center gap-3">
               <button onClick={() => { setAnswers({}); setFlagged({}); setSubmitted(false); setActiveQ(0); setTimeLeft((exam.time || 0) * 60); setTimeElapsed(0); setExpandedExp({}); setAiExplanations({}); localStorage.removeItem(storageKey); }} className="px-4 py-2 rounded-xl bg-blue-50 text-blue-500 font-bold text-sm hover:bg-blue-100 transition-colors flex items-center gap-2">
                  <Icon path={Icons.history} size={16} /> Làm lại
               </button>
               <button onClick={onGoHome || onBack} className="px-5 py-2 rounded-xl bg-blue-500 text-white font-bold text-sm shadow-md hover:bg-blue-600 transition-colors">
                  Về trang chủ
               </button>
             </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className={`flex items-center gap-2 px-4 py-1.5 rounded-lg border text-[14px] font-bold ${!isPractice && timerWarning ? 'bg-rose-50 border-rose-200 text-rose-600 animate-pulse' : isPractice ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-blue-50 border-blue-200 text-blue-500'}`}>
                <Icon path={Icons.clock} size={16} color="currentColor"/>
                <span className="font-black tracking-wide">{isPractice ? formatTime(timeElapsed) : formatTime(timeLeft)}</span>
                <span className="text-[11px] opacity-70 ml-1 font-semibold">{isPractice ? 'Không giới hạn' : ''}</span>
              </div>
              <div className="hidden md:block text-[13px] text-slate-500 font-bold bg-slate-100 px-3.5 py-1.5 rounded-lg border border-slate-200">
                <span className="text-slate-800 font-black">{answeredCount}</span><span className="text-slate-400">/{questions.length}</span> đã trả lời
              </div>
              <button onClick={() => setShowConfirm(true)} className="px-5 py-2.5 rounded-lg bg-blue-500 text-white font-bold text-[13px] shadow-sm hover:bg-blue-600 transition-all active:scale-95">
                Nộp bài {isPractice ? "luyện tập" : "thi"}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* --- WORKSPACE CHÍNH --- */}
      <div className="flex-1 w-full max-w-[1300px] mx-auto p-4 md:p-8 flex flex-col lg:flex-row gap-8 items-start relative">
        
        {/* --- CỘT TRÁI: DANH SÁCH CÂU HỎI --- */}
        <div className="flex-1 w-full flex flex-col gap-6">
          {questions.map((q, qi) => {
            const userAns = answers[q.id];
            const isF = flagged[q.id];
            const isCorrect = submitted && userAns === q.ans;
            const isWrong = submitted && userAns !== undefined && userAns !== q.ans;
            const active = activeQ === qi;

            let cardStyle = "border-slate-200 bg-white";
            if (submitted) {
              if (isCorrect) cardStyle = "border-[#10b981] bg-white ring-1 ring-emerald-500";
              else if (isWrong) cardStyle = "border-[#f43f5e] bg-white ring-1 ring-rose-500";
              else cardStyle = "border-amber-300 bg-white";
            } else if (active) {
              cardStyle = "border-blue-500 bg-white ring-2 ring-blue-100 shadow-md shadow-blue-500/10";
            }

            return (
              <div key={q.id} id={`q-${qi}`} onClick={() => setActiveQ(qi)} className={`rounded-[20px] p-6 md:p-8 border transition-all duration-300 bg-white ${cardStyle}`}>
                
                {/* Header Câu Hỏi */}
                <div className="flex justify-between items-start mb-6">
                  <div className="flex gap-4 items-start">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0 transition-colors ${submitted ? (isCorrect ? 'bg-emerald-500 text-white' : isWrong ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-500') : (userAns !== undefined ? 'bg-blue-500 text-white' : 'bg-[#e0e7ff] text-blue-500')}`}>
                      {qi + 1}
                    </div>
                    <h3 className="text-[16px] font-bold text-slate-800 leading-relaxed pt-1.5">{q.q}</h3>
                  </div>
                  {!submitted && (
                    <button onClick={(e) => { e.stopPropagation(); toggleFlag(q.id); }} className={`p-2 rounded-lg border transition-all shrink-0 ${isF ? 'bg-orange-50 border-orange-200 text-orange-500' : 'bg-white border-slate-200 text-slate-300 hover:bg-slate-50'}`}>
                      <Icon path={Icons.flag} size={16} />
                    </button>
                  )}
                </div>

                {/* Các Đáp Án */}
                <div className="flex flex-col gap-3 pl-2 md:pl-14">
                  {q.opts.map((opt, idx) => {
                    const isSelected = userAns === idx;
                    const isCorrectOpt = idx === q.ans;
                    
                    let optClass = "border-slate-200 bg-white text-slate-600 hover:border-[#bfdbfe]";
                    let labelClass = "bg-[#f1f5f9] text-[#64748b] font-bold border-transparent";
                    let iconNode = null;

                    if (submitted) {
                      if (isCorrectOpt) {
                        optClass = "border-emerald-500 bg-emerald-50/50 text-emerald-800 font-semibold";
                        labelClass = "bg-emerald-500 border-emerald-500 text-white font-black";
                        iconNode = <Icon path={Icons.check} size={20} color="#10b981" />;
                      } else if (isSelected && !isCorrectOpt) {
                        optClass = "border-rose-500 bg-white text-rose-800 font-semibold";
                        labelClass = "bg-rose-500 border-rose-500 text-white font-black";
                        iconNode = <Icon path={Icons.xmark} size={20} color="#f43f5e" />;
                      } else {
                         optClass = "border-slate-100 bg-slate-50/50 text-slate-400 opacity-60 cursor-default";
                      }
                    } else if (isSelected) {
                      optClass = "border-blue-500 bg-blue-500 text-white shadow-md";
                      labelClass = "bg-white/20 border-transparent text-white font-black";
                      iconNode = <Icon path={Icons.check} size={20} color="#ffffff" />;
                    }

                    return (
                      <button key={idx} onClick={(e) => { e.stopPropagation(); handleSelect(q.id, idx); }} disabled={submitted} className={`flex items-center gap-4 p-4 rounded-xl border text-left transition-all duration-200 ${optClass}`}>
                        <span className={`w-[26px] h-[26px] rounded-md border flex items-center justify-center text-[12px] shrink-0 transition-colors ${labelClass}`}>
                          {OPT_LABELS[idx]}
                        </span>
                        <span className={`text-[15px] flex-1 leading-snug ${isSelected && !submitted ? 'font-bold' : ''}`}>{opt}</span>
                        {iconNode && <div className="shrink-0">{iconNode}</div>}
                      </button>
                    );
                  })}
                </div>

                {/* Giải thích chi tiết & AI Tutor */}
                {submitted && (
                  <div className={`mt-6 ml-2 md:ml-14 rounded-xl overflow-hidden border transition-all ${isCorrect ? 'border-emerald-200' : 'border-rose-200'}`}>
                    <button onClick={() => toggleExp(q.id)} className={`w-full flex items-center justify-between p-3.5 font-bold text-xs uppercase tracking-widest ${isCorrect ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'}`}>
                      <span className="flex items-center gap-2"><Icon path={Icons.check} size={14}/> Giải thích chi tiết</span>
                      <Icon path={expandedExp[q.id] ? Icons.arrowUp : Icons.arrowDown} size={14}/>
                    </button>
                    
                    {expandedExp[q.id] && (
                      <div className="p-6 bg-white">
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-slate-700 text-[14px] leading-relaxed italic mb-5">
                          {q.explanation || `Đáp án đúng là ${OPT_LABELS[q.ans]}. ${q.opts[q.ans]}`}
                        </div>
                        
                        {/* 🌟 GIA SƯ AI ĐÃ ĐƯỢC CHUYỂN SANG MÀU BLUE-500 🌟 */}
                        {aiExplanations[q.id]?.data ? (
                          <div className="p-5 rounded-2xl bg-blue-50/50 border border-blue-100">
                            <div className="flex items-center gap-2 mb-3 text-blue-600 font-black text-[13px] uppercase">
                              <span>✨ Gia sư AI phân tích</span>
                            </div>
                            <p className="text-slate-600 text-[13px] italic mb-3">{aiExplanations[q.id].data.greeting}</p>
                            <div className="bg-white p-4 rounded-xl border-l-4 border-blue-500 text-[14px] text-slate-800 font-medium mb-3 shadow-sm">
                              <span className="text-blue-600 font-bold">Cốt lõi: </span>{aiExplanations[q.id].data.coreExplanation}
                            </div>
                            <ul className="pl-5 mb-4 text-slate-600 text-[13.5px] list-disc space-y-1.5">
                              {aiExplanations[q.id].data.details?.map((dt, i) => (
                                <li key={i} dangerouslySetInnerHTML={{ __html: dt.replace(/\*\*(.*?)\*\*/g, '<b class="text-blue-600">$1</b>') }} />
                              ))}
                            </ul>
                            <p className="text-[13px] font-bold text-emerald-600">
                              💡 Lời khuyên: <span className="font-normal text-emerald-500">{aiExplanations[q.id].data.advice}</span>
                            </p>
                          </div>
                        ) : aiExplanations[q.id]?.error ? (
                          <div className="text-rose-500 text-sm font-bold">{aiExplanations[q.id].error}</div>
                        ) : (
                          <button onClick={() => handleAskAI(q.id, userAns)} disabled={aiExplanations[q.id]?.loading} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold text-[14px] hover:opacity-90 shadow-md transition-all flex items-center justify-center gap-2">
                            {aiExplanations[q.id]?.loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : '✨ Hỏi Gia sư AI'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* --- CỘT PHẢI: SIDEBAR DASHBOARD TRƯỢT XUỐNG --- */}
        <aside className="w-full lg:w-[340px] shrink-0 lg:sticky lg:top-24 self-start z-10">
          
          <div className="flex flex-col gap-6 max-h-[calc(100vh-100px)] overflow-y-auto custom-scrollbar pb-6 pr-1">
            
            {/* Card 1: Tiến độ làm bài */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
              <h3 className="text-[15px] font-black text-slate-800 mb-5 border-l-4 border-blue-500 pl-3">
                Tiến độ làm bài
              </h3>
              
              <div className="flex items-center gap-6 mb-6">
                {/* Circular Progress */}
                <div className="relative w-[88px] h-[88px] flex items-center justify-center shrink-0">
                  <svg width="88" height="88" className="transform -rotate-90">
                    <circle cx="44" cy="44" r={radius} stroke="#f1f5f9" strokeWidth="7" fill="none" />
                    <circle cx="44" cy="44" r={radius} stroke="#3b82f6" strokeWidth="7" fill="none" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} className="transition-all duration-500" strokeLinecap="round" />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-slate-800 leading-none mb-1">{answeredCount}</span>
                    <span className="text-[11px] font-bold text-slate-400 border-t border-slate-200 pt-0.5 w-8 text-center">/{questions.length}</span>
                  </div>
                </div>

                {/* Legend */}
                <div className="flex flex-col gap-3 flex-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div><span className="text-[13px] text-slate-600 font-medium">Đã trả lời</span></div>
                    <span className="text-[14px] font-black text-blue-500">{answeredCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-orange-500"></div><span className="text-[13px] text-slate-600 font-medium">Đánh dấu</span></div>
                    <span className="text-[14px] font-black text-orange-500">{flaggedCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-slate-200"></div><span className="text-[13px] text-slate-600 font-medium">Chưa làm</span></div>
                    <span className="text-[14px] font-black text-slate-400">{questions.length - answeredCount}</span>
                  </div>
                </div>
              </div>
              
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-4">
                <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${progressPercentage}%` }}></div>
              </div>
              <div className="text-right text-[11px] text-slate-400 font-bold mt-2">
                {Math.round(progressPercentage)}% hoàn thành
              </div>
            </div>

            {/* Card 2: Bảng câu hỏi */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
              <h3 className="text-[15px] font-black text-slate-800 mb-5 border-l-4 border-blue-500 pl-3">
                Bảng câu hỏi
              </h3>
              
              <div className="grid grid-cols-5 gap-2.5 mb-6">
                {questions.map((q, qi) => {
                  const hasAns = answers[q.id] !== undefined;
                  const isF = flagged[q.id];
                  const active = activeQ === qi;
                  
                  let btnStyle = "bg-[#f8fafc] text-slate-400 border-slate-200";
                  if (submitted) {
                    if (answers[q.id] === q.ans) btnStyle = "bg-emerald-50 border-emerald-300 text-emerald-600";
                    else if (hasAns) btnStyle = "bg-rose-50 border-rose-300 text-rose-600";
                    else btnStyle = "bg-amber-50 border-amber-200 text-amber-500";
                  } else {
                    if (isF) btnStyle = "bg-orange-500 text-white border-orange-500";
                    else if (hasAns) btnStyle = "bg-blue-500 text-white border-blue-500";
                  }

                  return (
                    <button key={q.id} onClick={() => { setActiveQ(qi); document.getElementById(`q-${qi}`).scrollIntoView({ behavior: 'smooth', block: 'center' }); }} className={`aspect-square rounded-[10px] border flex items-center justify-center font-bold text-[13px] transition-all ${active && !submitted ? 'ring-2 ring-offset-1 ring-blue-500 border-blue-600' : ''} ${btnStyle}`}>
                      {qi + 1}
                    </button>
                  );
                })}
              </div>

              {/* Legend Bottom */}
              {!submitted && (
                <div className="flex gap-4 mb-6 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2"><div className="w-[14px] h-[10px] rounded-[3px] bg-blue-500"></div><span className="text-[12px] font-medium text-slate-500">Đã trả lời</span></div>
                  <div className="flex items-center gap-2"><div className="w-[14px] h-[10px] rounded-[3px] bg-orange-500"></div><span className="text-[12px] font-medium text-slate-500">Đánh dấu</span></div>
                  <div className="flex items-center gap-2"><div className="w-[14px] h-[10px] rounded-[3px] bg-slate-100 border border-slate-200"></div><span className="text-[12px] font-medium text-slate-500">Chưa làm</span></div>
                </div>
              )}

              {!submitted ? (
                <button onClick={() => setShowConfirm(true)} className="w-full py-3.5 rounded-[12px] bg-blue-500 text-white font-bold text-[15px] hover:bg-blue-600 shadow-md shadow-blue-500/20 transition-all">
                  Nộp bài ({answeredCount}/{questions.length})
                </button>
              ) : (
                <div className="pt-4 border-t border-slate-100 text-center">
                   <p className="text-[13px] font-bold text-slate-400 uppercase tracking-widest mb-2">Kết quả chung cuộc</p>
                   <div className="text-[40px] font-black text-slate-800 mb-6 tracking-tighter">{questions.length > 0 ? ((scoreCount / questions.length) * 10).toFixed(1) : "0.0"}/10</div>
                   <button onClick={() => window.location.reload()} className="w-full py-3.5 rounded-[12px] bg-slate-100 text-slate-600 font-black text-sm hover:bg-slate-200 transition-all">LÀM LẠI BÀI THI</button>
                </div>
              )}
            </div>

            <VoicePanel listening={listening} toggle={toggleVoice} transcript={transcript} supported={!!(window.SpeechRecognition || window.webkitSpeechRecognition)} />
          </div>
        </aside>
      </div>

      {/* --- MODALS (SUBMIT & EXIT) --- */}
      {showConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[2000] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-[400px] w-full text-center shadow-2xl animate-[fadeInUp_0.2s_ease-out]">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 border-4 ${answeredCount < questions.length ? 'bg-orange-50 border-orange-200 text-orange-500' : 'bg-blue-50 border-blue-200 text-blue-500'}`}>
               <Icon path={answeredCount < questions.length ? Icons.alertCircle : Icons.check} size={32}/>
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Xác nhận nộp bài?</h3>
            <p className="text-slate-500 font-medium mb-6 text-[14px]">
              {answeredCount < questions.length ? <span className="text-orange-600 font-bold">⚠ Bạn còn {questions.length - answeredCount} câu chưa làm.</span> : "Bạn đã hoàn thành 100% câu hỏi."} <br/>Hãy kiểm tra lại kỹ trước khi nộp nhé!
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowConfirm(false)} className="flex-1 py-3.5 rounded-xl border-2 border-slate-100 font-bold text-slate-500 hover:bg-slate-50 transition-colors">Làm tiếp</button>
              <button onClick={handleSubmit} className="flex-1 py-3.5 rounded-xl bg-blue-500 text-white font-bold shadow-md hover:bg-blue-600 transition-colors">Nộp bài</button>
            </div>
          </div>
        </div>
      )}

      {showExitConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[2000] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-[400px] w-full text-center shadow-2xl animate-[fadeInUp_0.2s_ease-out]">
            <div className="w-16 h-16 rounded-full bg-rose-50 border-4 border-rose-200 flex items-center justify-center mx-auto mb-5 text-rose-500 font-black text-3xl">!</div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Bạn muốn thoát?</h3>
            <p className="text-slate-500 font-medium mb-6 text-[14px]">Bài thi đang diễn ra. Nếu thoát bây giờ, bạn sẽ bị ghi nhận <strong className="text-rose-500">0 điểm</strong>.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowExitConfirm(false)} className="flex-1 py-3.5 rounded-xl border-2 border-slate-100 font-bold text-slate-500 hover:bg-slate-50 transition-colors">Ở lại</button>
              <button onClick={handleForceExit} className="flex-1 py-3.5 rounded-xl bg-rose-500 text-white font-bold shadow-md shadow-rose-500/30 hover:bg-rose-600 transition-colors">Chấp nhận 0đ</button>
            </div>
          </div>
        </div>
      )}

      {voiceToast && <div className="fixed bottom-10 right-10 z-[500] px-6 py-3 rounded-2xl bg-slate-800 text-white text-[13px] font-bold shadow-2xl animate-[fadeInUp_0.2s_ease-out]">{voiceToast.msg}</div>}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 0px; background: transparent; }
        .custom-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}

export default PracticePage;