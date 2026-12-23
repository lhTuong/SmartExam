import { useState } from "react";
import { Icons, Icon } from "../constants.jsx";

function Footer() {
  const [openPage, setOpenPage] = useState(null);

  const CONTENT = {
    "Ngân hàng đề thi": { icon: "🏦", title: "Ngân hàng đề thi", body: `SmartExam sở hữu kho đề thi phong phú với hàng nghìn câu hỏi được biên soạn và kiểm duyệt kỹ lưỡng bởi đội ngũ giáo viên có kinh nghiệm trên toàn quốc.\n\n**Đặc điểm nổi bật:**\n• Hơn 10.000+ câu hỏi trải dài các môn: Toán, Lý, Hóa, Sinh, Văn, Anh, Sử, Địa\n• Phân loại theo cấp độ: Nhận biết · Thông hiểu · Vận dụng · Vận dụng cao\n• Cập nhật liên tục theo chương trình GDPT 2018\n• Đề thi thử THPT Quốc gia từ các trường chuyên trên toàn quốc` },
    "Tạo đề AI": { icon: "✨", title: "Tạo đề thi bằng AI", body: `Tính năng tạo đề bằng trí tuệ nhân tạo của SmartExam giúp bạn biến bất kỳ tài liệu nào thành bộ đề trắc nghiệm chỉ trong vài giây.\n\n**Cách thức hoạt động:**\n1. Tải lên tài liệu (PDF, DOCX, TXT) tối đa 20MB\n2. AI phân tích nội dung và trích xuất kiến thức trọng tâm\n3. Tự động sinh câu hỏi trắc nghiệm 4 đáp án kèm giải thích chi tiết\n4. Bạn xem lại, chỉnh sửa và lưu vào thư viện cá nhân\n\n**Công nghệ:** Sử dụng Gemini 2.5 Flash — mô hình AI tiên tiến của Google.` },
    "Luyện thi THPT": { icon: "🎯", title: "Luyện thi THPT Quốc gia", body: `Chương trình luyện thi THPT Quốc gia toàn diện được thiết kế bám sát cấu trúc đề thi chính thức của Bộ GD&ĐT.\n\n**Các môn luyện thi:**\n• Toán học (50 câu · 90 phút)\n• Tiếng Anh (50 câu · 60 phút)\n• Tổ hợp KHTN: Lý · Hóa · Sinh\n• Tổ hợp KHXH: Sử · Địa · GDCD` },
    "Thi thử online": { icon: "🖥️", title: "Thi thử online", body: `Hệ thống thi thử online mô phỏng chính xác không khí phòng thi thật.\n\n**Tính năng:**\n• Đồng hồ đếm ngược theo thời gian thật\n• Tự động chấm điểm và xếp hạng ngay sau khi nộp bài\n• Xem lại đáp án và giải thích chi tiết từng câu\n• Thống kê điểm theo từng chủ đề` },
    "Hướng dẫn sử dụng": { icon: "📖", title: "Hướng dẫn sử dụng", body: `**Bước 1:** Đăng ký bằng Google — miễn phí hoàn toàn.\n\n**Bước 2:** Tải tài liệu lên → AI tạo đề trong 30 giây.\n\n**Bước 3:** Chọn "Luyện đề" hoặc "Làm bài ngay" có đồng hồ.\n\n**Bước 4:** Xem điểm, đáp án, giải thích chi tiết. Kết quả lưu tự động vào Lịch sử.` },
    "Câu hỏi thường gặp": { icon: "❓", title: "Câu hỏi thường gặp", body: `**SmartExam có miễn phí không?**\nCó! Tính năng cơ bản hoàn toàn miễn phí.\n\n**Tôi có thể tải file loại gì?**\nHỗ trợ PDF, DOCX, DOC và TXT. Tối đa 20MB.\n\n**AI tạo đề có chính xác không?**\nAI đạt độ chính xác trên 90% với tài liệu chuẩn. Bạn luôn có thể chỉnh sửa trước khi lưu.` },
    "Liên hệ hỗ trợ": { icon: "💬", title: "Liên hệ hỗ trợ", body: `📧 **Email:** support@smartexam.vn\nThời gian phản hồi: trong vòng 24 giờ\n\n💬 **Chat trực tiếp:** 8:00 – 22:00 hàng ngày\n\n📱 **Zalo OA:** SmartExam Official\n\n🏢 **Trụ sở:** 99 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh` },
    "Báo lỗi": { icon: "🐛", title: "Báo lỗi", body: `📧 bug@smartexam.vn\n\n**Thời gian xử lý:**\n🟢 Lỗi nghiêm trọng: trong 4 giờ\n🟡 Lỗi tính năng: 1–3 ngày làm việc\n🔵 Góp ý cải tiến: sprint tiếp theo` },
    "Giới thiệu": { icon: "🏢", title: "Giới thiệu về SmartExam", body: `**SmartExam** là nền tảng ôn thi trực tuyến thông minh với sứ mệnh giúp mọi học sinh Việt Nam tiếp cận nền giáo dục chất lượng cao.\n\n**Con số ấn tượng:**\n• 50,000+ học sinh đang sử dụng\n• 200,000+ câu hỏi trong hệ thống\n• 98% người dùng hài lòng\n• Đối tác với 150+ trường THPT` },
    "Điều khoản dịch vụ": { icon: "📋", title: "Điều khoản dịch vụ", body: `**Cập nhật:** 01/03/2026\n\nBằng cách sử dụng SmartExam, bạn đồng ý tuân thủ các điều khoản này. Tài liệu bạn tải lên thuộc sở hữu của bạn. Không được sử dụng SmartExam để spam hoặc gian lận thi cử.\n\nMọi thắc mắc: legal@smartexam.vn` },
    "Chính sách bảo mật": { icon: "🔒", title: "Chính sách bảo mật", body: `**Chúng tôi KHÔNG:**\n❌ Bán dữ liệu cá nhân của bạn\n❌ Chia sẻ tài liệu riêng tư với bên thứ ba\n\n**Bảo mật:** Mọi dữ liệu được mã hóa AES-256. Máy chủ đặt tại Việt Nam.\n\nYêu cầu xóa dữ liệu: privacy@smartexam.vn` },
    "Tuyển dụng": { icon: "💼", title: "Tuyển dụng", body: `Hiện tại chưa có đợt tuyển dụng nào đang mở.\n\nGửi CV ứng tuyển tự nguyện:\n📩 careers@smartexam.vn` },
  };

  const columns = [
    { title: "Sản phẩm",    links: ["Ngân hàng đề thi", "Tạo đề AI", "Luyện thi THPT", "Thi thử online"] },
    { title: "Hỗ trợ",      links: ["Hướng dẫn sử dụng", "Câu hỏi thường gặp", "Liên hệ hỗ trợ", "Báo lỗi"] },
    { title: "Về chúng tôi",links: ["Giới thiệu", "Điều khoản dịch vụ", "Chính sách bảo mật", "Tuyển dụng"] },
  ];

  const openedContent = openPage ? CONTENT[openPage] : null;

  return (
    <>
      <footer className="bg-[#0f172a] text-slate-400 mt-20 pt-14 pb-8 border-t border-slate-800">
        <div className="max-w-[1400px] mx-auto px-6 md:px-8">

          {/* Grid layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-12 mb-12">

            {/* Brand */}
            <div className="lg:col-span-2">
              
              {/* 🌟 LOGO MỚI CẬP NHẬT Ở ĐÂY */}
              <div className="flex items-center gap-2.5 mb-6">
                <div className="relative w-10 h-10 flex items-center justify-center transform hover:scale-105 transition-transform duration-300">
                  <svg width="36" height="36" viewBox="0 0 30 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <clipPath id="topHalfFooter">
                        <polygon points="0,0 40,0 40,17 0,29" />
                      </clipPath>
                      <clipPath id="bottomHalfFooter">
                        <polygon points="0,33 40,21 40,40 0,40" />
                      </clipPath>
                    </defs>
                    <path 
                      d="M28 13C28 8.5 24.5 5 20 5C15.5 5 12 8.5 12 14C12 21 28 19 28 26C28 31.5 24.5 35 20 35C15.5 35 12 31.5 12 27" 
                      stroke="#ffffff" strokeWidth="7" strokeLinecap="round" clipPath="url(#topHalfFooter)"
                    />
                    <path 
                      d="M28 13C28 8.5 24.5 5 20 5C15.5 5 12 8.5 12 14C12 21 28 19 28 26C28 31.5 24.5 35 20 35C15.5 35 12 31.5 12 27" 
                      stroke="#3b82f6" strokeWidth="7" strokeLinecap="round" clipPath="url(#bottomHalfFooter)"
                    />
                  </svg>
                </div>
                <div className="flex items-center ml-0.5">
                  <span className="text-[24px] font-black text-white tracking-tight">Smart</span>
                  <span className="text-[24px] font-medium text-blue-500 tracking-tight">Exam</span>
                </div>
              </div>
              
              <p className="text-[15px] leading-relaxed text-slate-400 max-w-[380px] mb-6 font-medium">
                Nền tảng ôn thi thông minh hàng đầu Việt Nam. Giúp học sinh, sinh viên ôn tập hiệu quả với sự hỗ trợ của Trí tuệ AI.
              </p>
              
              <div className="flex gap-3">
                {["FB", "YT", "TW", "IG"].map(s => (
                  <div key={s} className="w-10 h-10 rounded-xl border border-slate-700 flex items-center justify-center cursor-pointer text-xs font-bold text-slate-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all duration-300">
                    {s}
                  </div>
                ))}
              </div>
            </div>

            {/* Link columns */}
            {columns.map(col => (
              <div key={col.title}>
                <div className="text-white text-[16px] font-bold mb-6">{col.title}</div>
                <ul className="space-y-4">
                  {col.links.map(l => (
                    <li key={l}>
                      <button 
                        onClick={() => setOpenPage(l)}
                        className="text-[14px] text-slate-400 hover:text-blue-400 transition-colors text-left font-medium"
                      >
                        {l}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom bar */}
          <div className="border-t border-slate-800 pt-6 flex flex-col md:flex-row justify-between items-center gap-4 text-center">
            <span className="text-[13px] text-slate-500 font-medium">© 2026 SmartExam. Bảo lưu mọi quyền.</span>
            <div className="flex items-center gap-2 text-[13px] text-slate-500 font-medium">
              <span className="w-5 h-5 rounded bg-slate-800 flex items-center justify-center text-[10px] text-slate-400">VN</span>
              Được tạo bởi đội ngũ Việt Nam
            </div>
          </div>
        </div>
      </footer>

      {/* Content modal (Giữ nguyên logic cũ) */}
      {openedContent && (
        <div onClick={() => setOpenPage(null)} className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-[2000] p-4">
          <div onClick={e => e.stopPropagation()} className="bg-white rounded-3xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-[fadeInUp_0.2s_ease-out]">
            
            <div className="p-6 border-b border-slate-100 flex items-center gap-4 shrink-0">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-2xl shrink-0">
                {openedContent.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-lg font-bold text-slate-800">{openedContent.title}</div>
                <div className="text-xs text-slate-500 mt-1">SmartExam · smartexam.vn</div>
              </div>
              <button onClick={() => setOpenPage(null)} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shrink-0">
                <Icon path={Icons.close} size={18} color="#64748b" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 text-[14px] text-slate-600 leading-relaxed space-y-3">
              {openedContent.body.split("\n").map((line, i) => {
                if (!line.trim()) return <div key={i} className="h-1" />;
                const formatted = line.replace(/\*\*(.*?)\*\*/g, (_, t) => `<strong class="text-slate-800 font-bold">${t}</strong>`);
                return <div key={i} dangerouslySetInnerHTML={{ __html: formatted }} />;
              })}
            </div>
            
            <div className="p-5 border-t border-slate-100 flex justify-end shrink-0 bg-slate-50">
              <button onClick={() => setOpenPage(null)} className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors shadow-sm shadow-blue-500/20">
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Footer;