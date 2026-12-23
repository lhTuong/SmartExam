import { useState, useEffect, useMemo } from "react";
import { Icons, Icon } from "../constants.jsx";
import { ExamGrid } from "../components/ExamCard.jsx";
import { resultApi } from "../api.js";

function HistoryPage({ onPractice, onReview, historyList = [] }) {
  const [search, setSearch] = useState("");

  // Khởi tạo filter từ sessionStorage (nếu có)
  const [filter, setFilter] = useState(() => sessionStorage.getItem("historyFilter") || "Tất cả");

  const [isDeleteMode, setIsDeleteMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  // Hàm chọn/bỏ chọn thẻ
  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  // Hàm gọi API xóa
  const handleDeleteSubmit = async () => {
    if (selectedIds.length === 0) { alert("Vui lòng chọn ít nhất 1 bài để xóa!"); return; }
    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedIds.length} lịch sử này không?`)) return;

    try {
      await resultApi.softDelete(selectedIds);
      // Xóa xong reload lại trang để App.jsx fetch lại dữ liệu mới (chỉ còn active=true)
      window.location.reload();
    } catch (error) {
      alert("Xóa thất bại, vui lòng thử lại!");
    }
  };

  // Mỗi khi filter đổi, lưu lại vào sessionStorage
  useEffect(() => {
    sessionStorage.setItem("historyFilter", filter);
  }, [filter]);

  // 🌟 FIX LỖI LẶP DỮ LIỆU: Dùng Map để lấy danh sách duy nhất (không cho phép 2 bài trùng resultId)
  const uniqueHistoryList = useMemo(() => {
    const map = new Map();
    historyList.forEach(item => {
      // Dùng resultId làm khóa chính, nếu không có thì dùng id
      const key = item.resultId || item.id;
      if (!map.has(key)) map.set(key, item);
    });
    return Array.from(map.values());
  }, [historyList]);

  // 🌟 TIẾN HÀNH LỌC TRÊN DANH SÁCH ĐÃ KHÔNG CÒN TRÙNG LẶP
  const filtered = uniqueHistoryList.filter((e) => {
    const title = e.title || "";
    const subject = e.subject || "";
    const matchSearch = title.toLowerCase().includes(search.toLowerCase()) || subject.toLowerCase().includes(search.toLowerCase());
    
    // Đảm bảo điểm số luôn được tính toán đúng (tránh trường hợp undefined)
    const rawScore = Number(e.score) || 0;
    const diemHe10 = rawScore / 10;
    
    let matchFilter = true;
    if (filter === "Đạt") matchFilter = diemHe10 >= 5.0; // Từ 5.0 trở lên là Đạt
    else if (filter === "Không đạt") matchFilter = diemHe10 < 5.0; // Dưới 5.0 là Không đạt
    
    return matchSearch && matchFilter;
  });

  const avgScore = uniqueHistoryList.length > 0 ? (uniqueHistoryList.reduce((s, e) => s + (Number(e.score) || 0), 0) / uniqueHistoryList.length) : 0;

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-12 min-h-screen">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8">
        <div>
          <h1 className="text-[28px] font-black text-slate-800 tracking-tight flex items-center gap-2 mb-1">
            Lịch sử bài thi
          </h1>
          <p className="text-sm font-medium text-slate-500">
            {filtered.length} lần thi • Điểm trung bình: {(avgScore / 10).toFixed(1)}/10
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
              placeholder="Tìm kiếm lịch sử..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-[13px] font-medium transition-colors shadow-sm"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <Icon path={Icons.close} size={14} color="currentColor" />
              </button>
            )}
          </div>

          {/* Filters (Tất cả, Đạt, Không đạt) */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {["Tất cả", "Đạt", "Không đạt"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${filter === f ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Action Buttons (Xóa Lịch Sử) */}
          <div className="flex items-center gap-2 md:ml-2">
            {isDeleteMode ? (
              <div className="flex gap-2">
                <button onClick={() => { setIsDeleteMode(false); setSelectedIds([]); }} className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-bold hover:bg-slate-50 transition-colors">
                  Hủy
                </button>
                <button onClick={handleDeleteSubmit} className="px-4 py-2.5 rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-colors shadow-sm shadow-red-500/20">
                  Xóa ({selectedIds.length})
                </button>
              </div>
            ) : (
              <button onClick={() => setIsDeleteMode(true)} className="px-4 py-2.5 rounded-xl bg-red-50 text-red-500 border border-red-100 text-sm font-bold hover:bg-red-100 transition-colors">
                Xóa lịch sử
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid or Empty State */}
      {filtered.length === 0 ? (
        <div className="text-center py-24 bg-white border border-slate-100 rounded-3xl shadow-sm">
          {/* TRẢ LẠI BẢNG KẸP TÀI LIỆU 📋 HOẶC KÍNH LÚP 🔍 TÙY VÀO TRẠNG THÁI */}
          <div className="text-6xl mb-4">{uniqueHistoryList.length === 0 ? "📋" : "🔍"}</div>
          <div className="text-lg font-bold text-slate-700 mb-2">
            {uniqueHistoryList.length === 0 ? "Chưa có lịch sử bài thi" : "Không tìm thấy kết quả"}
          </div>
          <div className="text-sm text-slate-500 max-w-md mx-auto">
            {uniqueHistoryList.length === 0 ? "Hãy vào trang Đề thi đã tạo và nhấn Làm bài ngay để bắt đầu thi và lưu lại kết quả!" : "Thử tìm với từ khoá khác hoặc thay đổi bộ lọc nhé."}
          </div>
        </div>
      ) : (
        <ExamGrid 
          exams={filtered} 
          isHistory={true}
          onPractice={onPractice}
          onReview={onReview}
          isDeleteMode={isDeleteMode}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
        />
      )}
      
    </main>
  );
}

export default HistoryPage;