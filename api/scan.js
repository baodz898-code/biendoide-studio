const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-3.6-flash',
  'gemini-3.7-flash'
];

const EXTRACT_PROMPT = `Bạn là giáo viên chuyên Toán - Hóa - Sinh Việt Nam. Hãy đọc và TÁCH RIÊNG từng câu hỏi trong ảnh đề thi này thành các câu hỏi trắc nghiệm A/B/C/D độc lập, tự động phân loại, giải tìm đáp án đúng và viết lời giải NGẮN GỌN (1-2 câu) bằng tiếng Việt.

QUY TẮC BẮT BUỘC VỀ PHƯƠNG ÁN A/B/C/D:
- Nếu trong ảnh ĐÃ CÓ sẵn A, B, C, D: chép đúng nguyên văn cả 4 phương án đó vào mảng "options".
- Nếu trong ảnh KHÔNG CÓ A, B, C, D (câu trả lời ngắn / tự luận): BẮT BUỘC tự giải tìm đáp án đúng rồi TỰ TẠO ĐỦ 4 phương án số/kết quả hợp lí (1 đúng + 3 phương án nhiễu gần đúng như lệch dấu, nhân đôi/chia đôi). TUYỆT ĐỐI KHÔNG ghi "Phương án A", "Phương án B", "Phương án C", "Phương án D".
- Đặt "correctIndex" là chỉ số (0, 1, 2 hoặc 3) của đáp án đúng trong mảng "options", và "answerText" trùng với nội dung đáp án đúng đó.

QUY TẮC CẮT HÌNH:
- Nếu câu hỏi có hình vẽ, biểu đồ, bảng số liệu, phả hệ, sơ đồ hoặc công thức phân số/căn phức tạp cần giữ ảnh, trả về "imageBox": [ymin, xmin, ymax, xmax] (0-1000 bao trọn CHỈ phần hình của đúng câu đó).
- Nếu câu hỏi thuần chữ đơn giản, đặt "imageBox": null. KHÔNG lấy cả trang đề.

Chỉ trả về DUY NHẤT mảng JSON hợp lệ:
[
  {
    "subject": "Toán" | "Hóa" | "Sinh",
    "topic": "Chuyên đề ngắn gọn",
    "difficulty": "Nhận biết" | "Thông hiểu" | "Vận dụng" | "Vận dụng cao",
    "format": "mcq",
    "stem": "Nội dung câu hỏi (dùng <sub>, <sup> nếu có công thức)",
    "options": ["giá trị 1", "giá trị 2", "giá trị 3", "giá trị 4"],
    "correctIndex": 0,
    "answerText": "giá trị 1",
    "imageBox": [ymin, xmin, ymax, xmax] hoặc null,
    "explanation": "Lời giải ngắn gọn"
  }
]`;
