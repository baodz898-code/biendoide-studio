function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, key };
}

function mapRowToQuestion(row) {
  return {
    id: row.id,
    subject: row.subject,
    topic: row.topic,
    difficulty: row.difficulty,
    format: row.format,
    stem: row.stem,
    image: row.image || null,
    options: row.options || undefined,
    correctIndex: typeof row.correct_index === 'number' ? row.correct_index : undefined,
    tfStatements: row.tf_statements || undefined,
    answerText: row.answer_text || '',
    explanation: row.explanation || '',
    sourceTag: row.source_tag || undefined,
    isVariant: Boolean(row.is_variant),
    parentId: row.parent_id || null
  };
}

function mapQuestionToRow(q) {
  return {
    id: String(q.id || ('q-' + Date.now() + '-' + Math.floor(Math.random() * 10000))),
    subject: ['Toán', 'Hóa', 'Sinh'].includes(q.subject) ? q.subject : 'Sinh',
    topic: String(q.topic || 'Chuyên đề chung'),
    difficulty: ['Nhận biết', 'Thông hiểu', 'Vận dụng', 'Vận dụng cao'].includes(q.difficulty) ? q.difficulty : 'Thông hiểu',
    format: ['mcq', 'tf', 'short', 'essay'].includes(q.format) ? q.format : 'mcq',
    stem: String(q.stem || ''),
    image: q.image || null,
    options: Array.isArray(q.options) ? q.options : null,
    correct_index: typeof q.correctIndex === 'number' ? q.correctIndex : null,
    tf_statements: Array.isArray(q.tfStatements) ? q.tfStatements : null,
    answer_text: String(q.answerText || ''),
    explanation: String(q.explanation || ''),
    source_tag: q.sourceTag || null,
    is_variant: Boolean(q.isVariant),
    parent_id: q.parentId || null
  };
}

export default async function handler(req, res) {
  const { url, key } = getSupabaseConfig();
  if (!url || !key) {
    return res.status(503).json({
      configured: false,
      error: 'Chưa cấu hình SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trên Vercel.'
    });
  }

  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json'
  };

  try {
    if (req.method === 'GET') {
      const resp = await fetch(`${url}/rest/v1/questions?select=*&order=created_at.desc&limit=500`, {
        method: 'GET',
        headers
      });
      if (!resp.ok) {
        const text = await resp.text();
        return res.status(resp.status).json({ error: text });
      }
      const rows = await resp.json();
      return res.status(200).json({ configured: true, questions: rows.map(mapRowToQuestion) });
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const list = Array.isArray(body.questions) ? body.questions : (body.question ? [body.question] : []);
      if (list.length === 0) {
        return res.status(400).json({ error: 'Không có câu hỏi nào để lưu.' });
      }
      const rows = list.map(mapQuestionToRow);
      const resp = await fetch(`${url}/rest/v1/questions`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(rows)
      });
      if (!resp.ok) {
        const text = await resp.text();
        return res.status(resp.status).json({ error: text });
      }
      const saved = await resp.json();
      return res.status(201).json({ saved: saved.map(mapRowToQuestion) });
    }

    if (req.method === 'DELETE') {
      const adminToken = process.env.ADMIN_TOKEN;
      if (adminToken && req.headers['x-admin-token'] !== adminToken) {
        return res.status(403).json({ error: 'Cần mã quản trị (ADMIN_TOKEN) để xóa câu hỏi công khai.' });
      }
      const id = req.query?.id;
      if (!id) {
        return res.status(400).json({ error: 'Thiếu id câu hỏi.' });
      }
      const resp = await fetch(`${url}/rest/v1/questions?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers
      });
      if (!resp.ok) {
        const text = await resp.text();
        return res.status(resp.status).json({ error: text });
      }
      return res.status(200).json({ deleted: id });
    }

    return res.status(405).json({ error: 'Phương thức không được hỗ trợ.' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Lỗi máy chủ Supabase.' });
  }
}
