const MODEL_CANDIDATES = [
  'gemini-3.6-flash',
  'gemini-3.7-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash'
];

const EXTRACT_PROMPT = `Bạn là giáo viên chuyên Toán - Hóa - Sinh Việt Nam. Hãy đọc và TÁCH RIÊNG từng câu hỏi trong ảnh đề thi này thành các câu hỏi trắc nghiệm A/B/C/D độc lập (hoặc đúng dạng gốc nếu là Đúng/Sai 4 ý, Trả lời ngắn, Tự luận), tự động phân loại, chọn đáp án đúng và viết lời giải chi tiết bằng tiếng Việt.

QUY TẮC CẮT HÌNH:
- Nếu câu hỏi đó có hình vẽ, biểu đồ, bảng số liệu, phả hệ hoặc sơ đồ minh họa đi kèm trong ảnh, hãy trả về "imageBox": [ymin, xmin, ymax, xmax] là tọa độ chuẩn hóa 0-1000 bao trọn CHỈ hình minh họa của đúng câu đó.
- Nếu câu hỏi chỉ có chữ (không có hình riêng), đặt "imageBox": null. KHÔNG lấy cả trang đề.

Chỉ trả về DUY NHẤT một mảng JSON hợp lệ (không thêm văn bản ngoài JSON) theo cấu trúc:
[
  {
    "subject": "Toán" | "Hóa" | "Sinh",
    "topic": "Tên chuyên đề ngắn gọn",
    "difficulty": "Nhận biết" | "Thông hiểu" | "Vận dụng" | "Vận dụng cao",
    "format": "mcq",
    "stem": "Nội dung câu hỏi tách riêng (có thể dùng thẻ <sub>, <sup>)",
    "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
    "correctIndex": 0,
    "answerText": "Nội dung đáp án đúng",
    "imageBox": [ymin, xmin, ymax, xmax] hoặc null,
    "explanation": "Lời giải chi tiết, dễ hiểu"
  }
]`;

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
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const resp = await fetch(url, {
        method: 'POST',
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
          generationConfig: { responseMimeType: 'application/json' }
        })
      });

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
    }

    if (!data) {
      return res.status(502).json({
        error: `Không tìm thấy model khả dụng. Chi tiết: ${lastErr}`
      });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleaned);
    const items = Array.isArray(parsed) ? parsed : [parsed];

    return res.status(200).json({ model: usedModel, items });
  } catch (err) {
    return res.status(500).json({
      error: 'Không thể xử lý ảnh trên máy chủ: ' + (err?.message || 'Lỗi không xác định')
    });
  }
}
