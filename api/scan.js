// Ưu tiên model Flash-Lite siêu nhanh để tránh lỗi 504 timeout trên Vercel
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

function safeParseJsonArray(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch (e) {
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start !== -1 && end > start) {
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      return Array.isArray(parsed) ? parsed : [parsed];
    }
    throw e;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ hỗ trợ phương thức POST.' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').replace(/\s+/g, '');
  if (!apiKey) {
    return res.status(503).json({
      error: 'Máy chủ chưa được gắn biến môi trường GEMINI_API_KEY trên Vercel.'
    });
  }

  try {
    const { imageBase64, mimeType = 'image/jpeg', subjectHint = 'auto' } = req.body || {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Thiếu dữ liệu ảnh (imageBase64).' });
    }

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const hintText = subjectHint && subjectHint !== 'auto'
      ? `\nGợi ý môn học ưu tiên: ${subjectHint}.`
      : '';

    let data = null;
    let usedModel = '';
    let lastErr = '';

    for (const model of MODEL_CANDIDATES) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 11000);
      try {
        const url = `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){model}:generateContent`;
        const resp = await fetch(url, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: EXTRACT_PROMPT + hintText },
                { inline_data: { mime_type: mimeType, data: cleanBase64 } }
              ]
            }],
            generationConfig: {
              responseMimeType: 'application/json',
              maxOutputTokens: 2048
            }
          })
        });
        clearTimeout(timer);

        if (resp.ok) {
          data = await resp.json();
          usedModel = model;
          break;
        }

        const errText = await resp.text();
        lastErr = `(${resp.status}) ${errText.slice(0, 180)}`;
        if (resp.status !== 404 && !/model.*not found|deprecated|shutdown|unsupported/i.test(errText)) {
          return res.status(resp.status).json({
            error: `Lỗi từ Gemini API ${lastErr}`
          });
        }
      } catch (fetchErr) {
        clearTimeout(timer);
        lastErr = fetchErr?.name === 'AbortError' ? `${model} phản hồi quá 11s` : (fetchErr?.message || 'Lỗi mạng');
      }
    }

    if (!data) {
      return res.status(504).json({
        error: `Máy chủ AI phản hồi chậm hoặc model không khả dụng. Chi tiết: ${lastErr}`
      });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const items = safeParseJsonArray(rawText);

    return res.status(200).json({ model: usedModel, items });
  } catch (err) {
    return res.status(500).json({
      error: 'Không thể xử lý ảnh trên máy chủ: ' + (err?.message || 'Lỗi không xác định')
    });
  }
}
