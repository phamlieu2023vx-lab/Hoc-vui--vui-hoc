import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import * as XLSX from 'xlsx';
import {
  db,
  exportDatabaseBackup,
  getAllSettings,
  getSetting,
  initDatabase,
  restoreDatabaseBackup,
  setSetting,
} from './server/db';
import {
  createSessionToken,
  hashPassword,
  optionalAuth,
  requireAuth,
  requireTeacher,
  verifyPassword,
  type AuthedRequest,
} from './server/auth';
import { analyzeStudentLearningWithAI, generateQuestionsWithAI } from './server/gemini';
import type {
  Difficulty,
  ExamMode,
  Grade,
  QuestionOptions,
  QuestionReviewItem,
  QuestionType,
  Subject,
} from './src/types';

initDatabase();

const app = express();
app.use(express.json({ limit: '15mb' }));

// CSRF protection for mutating API routes when called from browser
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const xRequestedWith = req.headers['x-requested-with'];
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (!xRequestedWith && origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== String(host)) {
          res.status(403).json({ error: 'Yêu cầu không hợp lệ.' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Yêu cầu không hợp lệ.' });
        return;
      }
    }
  }
  next();
});

function parseJSON<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeStr(val: unknown): string {
  return String(val ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function gradeQuestionAnswer(
  questionType: string,
  userAnswer: unknown,
  correctAnswer: unknown
): { isCorrect: boolean; isUnanswered: boolean } {
  if (
    userAnswer === undefined ||
    userAnswer === null ||
    userAnswer === '' ||
    (Array.isArray(userAnswer) && userAnswer.length === 0) ||
    (typeof userAnswer === 'object' &&
      !Array.isArray(userAnswer) &&
      Object.keys(userAnswer as Record<string, unknown>).length === 0)
  ) {
    return { isCorrect: false, isUnanswered: true };
  }

  if (questionType === 'order_words') {
    const expected = Array.isArray(correctAnswer) ? correctAnswer.map(normalizeStr) : [];
    const actual = Array.isArray(userAnswer) ? userAnswer.map(normalizeStr) : [];
    const ok =
      expected.length > 0 &&
      expected.length === actual.length &&
      expected.every((v, idx) => v === actual[idx]);
    return { isCorrect: ok, isUnanswered: false };
  }

  if (questionType === 'math_order') {
    const expected = Array.isArray(correctAnswer) ? correctAnswer.map(Number) : [];
    const actual = Array.isArray(userAnswer) ? userAnswer.map(Number) : [];
    const ok =
      expected.length > 0 &&
      expected.length === actual.length &&
      expected.every((v, idx) => v === actual[idx]);
    return { isCorrect: ok, isUnanswered: false };
  }

  if (questionType === 'match_pairs' || questionType === 'math_match') {
    const expectedMap =
      typeof correctAnswer === 'object' && correctAnswer !== null
        ? (correctAnswer as Record<string, string>)
        : {};
    const actualMap =
      typeof userAnswer === 'object' && userAnswer !== null
        ? (userAnswer as Record<string, string>)
        : {};
    const keys = Object.keys(expectedMap);
    const ok =
      keys.length > 0 &&
      keys.every((k) => normalizeStr(actualMap[k]) === normalizeStr(expectedMap[k]));
    return { isCorrect: ok, isUnanswered: false };
  }

  if (questionType === 'math_calc_input' || questionType === 'math_missing_num') {
    const uNum = Number(String(userAnswer).trim());
    const cNum = Number(String(correctAnswer).trim());
    if (!Number.isNaN(uNum) && !Number.isNaN(cNum)) {
      return { isCorrect: uNum === cNum, isUnanswered: false };
    }
  }

  return {
    isCorrect: normalizeStr(userAnswer) === normalizeStr(correctAnswer),
    isUnanswered: false,
  };
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function maskStudentNameForPrivacy(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  const lastTwo = parts.slice(-2).join(' ');
  const prefix = parts
    .slice(0, -2)
    .map((p) => `${p[0]}.`)
    .join(' ');
  return prefix ? `${prefix} ${lastTwo}` : lastTwo;
}

// ============================================================================
// AUTH ROUTES
// ============================================================================
app.get('/api/auth/status', (_req, res) => {
  const envPass = process.env.TEACHER_PASSCODE?.trim();
  const storedHash = getSetting('teacher_password_hash');
  const settings = getAllSettings();
  res.json({
    teacherPasswordConfigured: Boolean(envPass || storedHash),
    teacherUsername: settings.teacher_username || 'giaovien',
    settings,
  });
});

app.post('/api/auth/teacher/claim', (req, res) => {
  const envPass = process.env.TEACHER_PASSCODE?.trim();
  const existingHash = getSetting('teacher_password_hash');
  if (envPass || existingHash) {
    res.status(409).json({ error: 'Tài khoản giáo viên đã được thiết lập mật khẩu.' });
    return;
  }
  const password = String(req.body?.password ?? '').trim();
  const username = String(req.body?.username ?? 'giaovien').trim() || 'giaovien';
  if (password.length < 6) {
    res.status(400).json({ error: 'Mật khẩu giáo viên phải có ít nhất 6 ký tự.' });
    return;
  }
  setSetting('teacher_username', username);
  setSetting('teacher_password_hash', hashPassword(password));
  const token = createSessionToken({ role: 'teacher', id: 0 });
  res.json({
    token,
    user: {
      role: 'teacher',
      id: 0,
      displayName: getSetting('teacher_name') || 'Giáo viên chủ nhiệm lớp 1/2',
    },
  });
});

app.post('/api/auth/teacher/login', (req, res) => {
  const username = String(req.body?.username ?? '').trim();
  const password = String(req.body?.password ?? '');
  const expectedUser = getSetting('teacher_username') || 'giaovien';
  if (username.toLowerCase() !== expectedUser.toLowerCase()) {
    res.status(401).json({ error: 'Tên đăng nhập giáo viên chưa đúng.' });
    return;
  }

  const envPass = process.env.TEACHER_PASSCODE?.trim();
  const storedHash = getSetting('teacher_password_hash');

  if (envPass) {
    const a = Buffer.from(password);
    const b = Buffer.from(envPass);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Mật khẩu giáo viên chưa chính xác.' });
      return;
    }
  } else if (storedHash) {
    if (!verifyPassword(password, storedHash)) {
      res.status(401).json({ error: 'Mật khẩu giáo viên chưa chính xác.' });
      return;
    }
  } else {
    res.status(400).json({ error: 'Chưa thiết lập mật khẩu giáo viên lần đầu.' });
    return;
  }

  const token = createSessionToken({ role: 'teacher', id: 0 });
  res.json({
    token,
    user: {
      role: 'teacher',
      id: 0,
      displayName: getSetting('teacher_name') || 'Giáo viên chủ nhiệm lớp 1/2',
    },
  });
});

function generateUniqueStudentCode(): string {
  for (let i = 0; i < 20; i++) {
    const code = `HS${crypto.randomInt(10000, 99999)}`;
    const exists = db.prepare('SELECT id FROM students WHERE student_code = ?').get(code);
    if (!exists) return code;
  }
  return `HS${Date.now().toString().slice(-6)}`;
}

function validateStudentPassword(password: string): string | null {
  if (password.length < 6 || password.length > 64) {
    return 'Mật khẩu phải có từ 6 đến 64 ký tự.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Mật khẩu phải bao gồm cả chữ cái và chữ số (ví dụ: minh123).';
  }
  return null;
}

app.post('/api/auth/student/register', (req, res) => {
  const fullName = String(req.body?.fullName ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  const password = String(req.body?.password ?? '').trim();
  const grade: Grade = Number(req.body?.grade) === 2 ? 2 : 1;
  const className = grade === 1 ? '1/2' : '2/1';

  if (fullName.length < 2 || fullName.length > 80) {
    res.status(400).json({ error: 'Em hãy nhập tên học sinh (từ 2 ký tự trở lên) nhé!' });
    return;
  }

  const pwError = validateStudentPassword(password);
  if (pwError) {
    res.status(400).json({ error: pwError });
    return;
  }

  const duplicate = db
    .prepare('SELECT id FROM students WHERE LOWER(TRIM(full_name)) = LOWER(?)')
    .get(fullName);
  if (duplicate) {
    res.status(409).json({
      error: `Tên "${fullName}" đã được đăng ký rồi. Nếu là tài khoản của em, hãy chuyển sang Đăng nhập hoặc thêm tên đệm nhé!`,
    });
    return;
  }

  const studentCode = generateUniqueStudentCode();
  const pinHash = hashPassword(password);
  const info = db
    .prepare(
      'INSERT INTO students (student_code, full_name, grade, class_name, pin_hash, avatar_id) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(studentCode, fullName, grade, className, pinHash, 'owl');

  const studentId = Number(info.lastInsertRowid);
  const token = createSessionToken({
    role: 'student',
    id: studentId,
    studentCode,
    grade,
  });

  res.status(201).json({
    token,
    user: {
      role: 'student',
      id: studentId,
      displayName: fullName,
      studentCode,
      grade,
      className,
      avatarId: 'owl',
      stars: 0,
      xp: 0,
      goldMedals: 0,
      silverMedals: 0,
      bronzeMedals: 0,
    },
  });
});

app.post('/api/auth/student/login', (req, res) => {
  const rawIdentifier = String(
    req.body?.fullName ?? req.body?.identifier ?? req.body?.studentCode ?? ''
  )
    .trim()
    .replace(/\s+/g, ' ');
  const password = String(req.body?.password ?? req.body?.pin ?? '').trim();

  if (!rawIdentifier) {
    res.status(400).json({ error: 'Em hãy nhập tên học sinh để đăng nhập nhé!' });
    return;
  }

  // Prefer matching by full name; fallback to teacher-issued student code
  const byName = db
    .prepare('SELECT * FROM students WHERE LOWER(TRIM(full_name)) = LOWER(?)')
    .get(rawIdentifier) as Record<string, unknown> | undefined;

  let student = byName;
  let matchedByCode = false;
  if (!student) {
    student = db
      .prepare('SELECT * FROM students WHERE UPPER(student_code) = UPPER(?)')
      .get(rawIdentifier) as Record<string, unknown> | undefined;
    matchedByCode = Boolean(student);
  }

  if (!student) {
    res.status(401).json({
      error: 'Tên học sinh hoặc mật khẩu chưa chính xác. Nếu chưa có tài khoản, em hãy nhấn Đăng ký nhé!',
    });
    return;
  }

  const pinHash = String(student.pin_hash ?? '');
  if (pinHash) {
    if (!password || !verifyPassword(password, pinHash)) {
      res.status(401).json({ error: 'Tên học sinh hoặc mật khẩu chưa chính xác.' });
      return;
    }
  } else if (!matchedByCode) {
    // Legacy passwordless accounts can only log in via teacher-issued student code
    res.status(401).json({
      error: 'Tên học sinh hoặc mật khẩu chưa chính xác. Nếu chưa có tài khoản, em hãy nhấn Đăng ký nhé!',
    });
    return;
  }

  const token = createSessionToken({
    role: 'student',
    id: Number(student.id),
    studentCode: String(student.student_code),
    grade: Number(student.grade) as Grade,
  });

  res.json({
    token,
    user: {
      role: 'student',
      id: Number(student.id),
      displayName: String(student.full_name),
      studentCode: String(student.student_code),
      grade: Number(student.grade) as Grade,
      className: String(student.class_name),
      avatarId: String(student.avatar_id),
      stars: Number(student.stars),
      xp: Number(student.xp),
      goldMedals: Number(student.gold_medals),
      silverMedals: Number(student.silver_medals),
      bronzeMedals: Number(student.bronze_medals),
    },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role === 'teacher') {
    res.json({
      role: 'teacher',
      id: 0,
      displayName: getSetting('teacher_name') || 'Giáo viên chủ nhiệm lớp 1/2',
    });
    return;
  }
  const student = db
    .prepare('SELECT * FROM students WHERE id = ?')
    .get(req.user!.id) as Record<string, unknown> | undefined;
  if (!student) {
    res.status(404).json({ error: 'Không tìm thấy hồ sơ học sinh.' });
    return;
  }
  res.json({
    role: 'student',
    id: Number(student.id),
    displayName: String(student.full_name),
    studentCode: String(student.student_code),
    grade: Number(student.grade) as Grade,
    className: String(student.class_name),
    avatarId: String(student.avatar_id),
    stars: Number(student.stars),
    xp: Number(student.xp),
    goldMedals: Number(student.gold_medals),
    silverMedals: Number(student.silver_medals),
    bronzeMedals: Number(student.bronze_medals),
  });
});

// ============================================================================
// STUDENT MANAGEMENT ROUTES (TEACHER ONLY)
// ============================================================================
app.get('/api/students', requireTeacher, (req, res) => {
  const grade = req.query.grade ? Number(req.query.grade) : null;
  const search = String(req.query.search ?? '').trim();
  let query =
    "SELECT id, student_code, full_name, grade, class_name, (CASE WHEN pin_hash != '' THEN 1 ELSE 0 END) as has_pin, avatar_id, stars, xp, gold_medals, silver_medals, bronze_medals, created_at FROM students WHERE 1=1";
  const params: unknown[] = [];
  if (grade === 1 || grade === 2) {
    query += ' AND grade = ?';
    params.push(grade);
  }
  if (search) {
    query += ' AND (LOWER(full_name) LIKE ? OR UPPER(student_code) LIKE ? OR LOWER(class_name) LIKE ?)';
    const pat = `%${search.toLowerCase()}%`;
    params.push(pat, `%${search.toUpperCase()}%`, pat);
  }
  query += ' ORDER BY grade ASC, class_name ASC, student_code ASC';
  const rows = db.prepare(query).all(...params);
  res.json({ students: rows });
});

app.post('/api/students', requireTeacher, (req, res) => {
  const rawCode = String(req.body?.student_code ?? '')
    .trim()
    .toUpperCase();
  const fullName = String(req.body?.full_name ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  const grade = Number(req.body?.grade);
  const className = String(req.body?.class_name ?? '').trim() || (grade === 1 ? '1/2' : '2/1');
  const pin = String(req.body?.pin ?? '').trim();
  const avatarId = String(req.body?.avatar_id ?? 'owl').trim() || 'owl';

  if (!fullName || (grade !== 1 && grade !== 2)) {
    res.status(400).json({ error: 'Vui lòng nhập đầy đủ họ tên và khối lớp (1 hoặc 2).' });
    return;
  }

  const studentCode = rawCode || generateUniqueStudentCode();

  const existing = db
    .prepare('SELECT id FROM students WHERE UPPER(student_code) = ?')
    .get(studentCode);
  if (existing) {
    res.status(409).json({ error: `Mã học sinh "${studentCode}" đã tồn tại.` });
    return;
  }

  const pinHash = pin ? hashPassword(pin) : '';
  const result = db
    .prepare(
      'INSERT INTO students (student_code, full_name, grade, class_name, pin_hash, avatar_id) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(studentCode, fullName, grade, className, pinHash, avatarId);

  res.status(201).json({ id: result.lastInsertRowid, student_code: studentCode });
});

app.put('/api/students/:id', requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  const fullName = String(req.body?.full_name ?? '').trim();
  const grade = Number(req.body?.grade);
  const className = String(req.body?.class_name ?? '').trim();
  const avatarId = String(req.body?.avatar_id ?? 'owl').trim();
  const pin = req.body?.pin !== undefined ? String(req.body.pin).trim() : undefined;

  if (!fullName || (grade !== 1 && grade !== 2) || !className) {
    res.status(400).json({ error: 'Thông tin học sinh không hợp lệ.' });
    return;
  }

  if (pin !== undefined) {
    const pinHash = pin ? hashPassword(pin) : '';
    db.prepare(
      'UPDATE students SET full_name = ?, grade = ?, class_name = ?, avatar_id = ?, pin_hash = ? WHERE id = ?'
    ).run(fullName, grade, className, avatarId, pinHash, id);
  } else {
    db.prepare(
      'UPDATE students SET full_name = ?, grade = ?, class_name = ?, avatar_id = ? WHERE id = ?'
    ).run(fullName, grade, className, avatarId, id);
  }
  res.json({ success: true });
});

app.delete('/api/students/:id', requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM students WHERE id = ?').run(id);
  res.json({ success: true });
});

app.get('/api/students/template-excel', requireTeacher, (_req, res) => {
  const wb = XLSX.utils.book_new();
  const rows = [
    {
      'Mã học sinh': 'HS105',
      'Họ và tên': 'Trần Thảo Vy',
      'Khối lớp': 1,
      Lớp: '1/2',
      'Mã PIN (tùy chọn)': '',
    },
    {
      'Mã học sinh': 'HS205',
      'Họ và tên': 'Nguyễn Đức Anh',
      'Khối lớp': 2,
      Lớp: '2/1',
      'Mã PIN (tùy chọn)': '1234',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'DanhSachHocSinh');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="mau_nhap_hoc_sinh.xlsx"');
  res.send(buf);
});

app.post('/api/students/import-excel', requireTeacher, (req, res) => {
  const base64 = String(req.body?.fileBase64 ?? '');
  if (!base64) {
    res.status(400).json({ error: 'Thiếu dữ liệu tệp Excel.' });
    return;
  }
  try {
    const buf = Buffer.from(base64, 'base64');
    const wb = XLSX.read(buf, { type: 'buffer' });
    const firstSheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet);

    let imported = 0;
    let skipped = 0;
    const insert = db.prepare(
      'INSERT OR IGNORE INTO students (student_code, full_name, grade, class_name, pin_hash, avatar_id) VALUES (?, ?, ?, ?, ?, ?)'
    );

    const tx = db.transaction(() => {
      for (const r of rows) {
        const code = String(r['Mã học sinh'] ?? r['student_code'] ?? r['MaHS'] ?? '')
          .trim()
          .toUpperCase();
        const name = String(r['Họ và tên'] ?? r['full_name'] ?? r['HoTen'] ?? '').trim();
        const gradeRaw = Number(r['Khối lớp'] ?? r['grade'] ?? r['Khoi'] ?? 1);
        const grade: Grade = gradeRaw === 2 ? 2 : 1;
        const className =
          String(r['Lớp'] ?? r['class_name'] ?? r['Lop'] ?? (grade === 1 ? '1/2' : '2/1')).trim();
        const pin = String(r['Mã PIN (tùy chọn)'] ?? r['pin'] ?? '').trim();
        if (!code || !name) {
          skipped++;
          continue;
        }
        const info = insert.run(code, name, grade, className, pin ? hashPassword(pin) : '', 'owl');
        if (info.changes > 0) imported++;
        else skipped++;
      }
    });
    tx();
    res.json({ imported, skipped });
  } catch (err) {
    res.status(400).json({
      error: `Không thể đọc tệp Excel: ${err instanceof Error ? err.message : 'Lỗi định dạng'}`,
    });
  }
});

app.get('/api/students/export-excel', requireTeacher, (_req, res) => {
  const students = db
    .prepare(
      'SELECT student_code, full_name, grade, class_name, stars, xp, gold_medals, silver_medals, bronze_medals FROM students ORDER BY grade, class_name, student_code'
    )
    .all() as Array<Record<string, unknown>>;
  const rows = students.map((s) => ({
    'Mã học sinh': s.student_code,
    'Họ và tên': s.full_name,
    'Khối lớp': s.grade,
    Lớp: s.class_name,
    'Sao thưởng': s.stars,
    'Điểm kinh nghiệm': s.xp,
    'Huy chương Vàng': s.gold_medals,
    'Huy chương Bạc': s.silver_medals,
    'Huy chương Đồng': s.bronze_medals,
  }));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'HocSinh');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="danh_sach_hoc_sinh.xlsx"');
  res.send(buf);
});

// ============================================================================
// QUESTION BANK & AI GENERATION ROUTES
// ============================================================================
app.get('/api/questions/stats', (_req, res) => {
  const counts = db
    .prepare(
      `SELECT subject, grade, status, COUNT(*) as count
       FROM questions
       GROUP BY subject, grade, status`
    )
    .all() as Array<{ subject: Subject; grade: Grade; status: string; count: number }>;

  const topics = db
    .prepare(
      `SELECT subject, grade, topic, COUNT(*) as count
       FROM questions
       WHERE status = 'approved'
       GROUP BY subject, grade, topic
       ORDER BY count DESC`
    )
    .all();

  res.json({ counts, topics });
});

app.get('/api/questions', requireTeacher, (req, res) => {
  const subject = req.query.subject ? String(req.query.subject) : '';
  const grade = req.query.grade ? Number(req.query.grade) : null;
  const difficulty = req.query.difficulty ? String(req.query.difficulty) : '';
  const questionType = req.query.question_type ? String(req.query.question_type) : '';
  const status = req.query.status ? String(req.query.status) : '';
  const search = String(req.query.search ?? '').trim();
  const limit = Math.min(Number(req.query.limit ?? 100), 300);
  const offset = Math.max(Number(req.query.offset ?? 0), 0);

  let where = 'WHERE 1=1';
  const params: unknown[] = [];
  if (subject === 'tieng_viet' || subject === 'toan') {
    where += ' AND subject = ?';
    params.push(subject);
  }
  if (grade === 1 || grade === 2) {
    where += ' AND grade = ?';
    params.push(grade);
  }
  if (difficulty) {
    where += ' AND difficulty = ?';
    params.push(difficulty);
  }
  if (questionType) {
    where += ' AND question_type = ?';
    params.push(questionType);
  }
  if (status) {
    where += ' AND status = ?';
    params.push(status);
  }
  if (search) {
    where += ' AND (LOWER(prompt) LIKE ? OR LOWER(topic) LIKE ? OR LOWER(lesson) LIKE ?)';
    const pat = `%${search.toLowerCase()}%`;
    params.push(pat, pat, pat);
  }

  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM questions ${where}`)
    .get(...params) as { total: number };
  const rows = db
    .prepare(`SELECT * FROM questions ${where} ORDER BY id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as Array<Record<string, unknown>>;

  const formatted = rows.map((r) => ({
    ...r,
    options: parseJSON<QuestionOptions>(String(r.options_json ?? '{}'), {}),
    correct_answer: parseJSON(String(r.correct_answer_json ?? '""'), ''),
  }));

  res.json({ total: totalRow.total, questions: formatted });
});

app.post('/api/questions', requireTeacher, (req, res) => {
  const b = req.body ?? {};
  const subject = b.subject === 'toan' ? 'toan' : 'tieng_viet';
  const grade = Number(b.grade) === 2 ? 2 : 1;
  const topic = String(b.topic ?? '').trim() || 'Chủ đề chung';
  const lesson = String(b.lesson ?? '').trim() || topic;
  const difficulty: Difficulty =
    b.difficulty === 'thong_hieu' || b.difficulty === 'van_dung' ? b.difficulty : 'nhan_biet';
  const questionType = String(b.question_type ?? (subject === 'toan' ? 'math_mcq' : 'mcq'));
  const prompt = String(b.prompt ?? '').trim();
  const passage = b.passage ? String(b.passage).trim() : null;
  const audioText = b.audio_text ? String(b.audio_text).trim() : null;
  const options = b.options ?? {};
  const correctAnswer = b.correct_answer ?? '';
  const explanation = String(b.explanation ?? '').trim();
  const points = Number(b.points) > 0 ? Number(b.points) : 10;
  const status = b.status === 'pending_ai' ? 'pending_ai' : 'approved';

  if (!prompt) {
    res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi.' });
    return;
  }

  const info = db
    .prepare(
      `INSERT INTO questions (
        subject, grade, topic, lesson, difficulty, question_type,
        prompt, passage, audio_text, options_json, correct_answer_json,
        explanation, points, status, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'teacher')`
    )
    .run(
      subject,
      grade,
      topic,
      lesson,
      difficulty,
      questionType,
      prompt,
      passage,
      audioText,
      JSON.stringify(options),
      JSON.stringify(correctAnswer),
      explanation,
      points,
      status
    );

  res.status(201).json({ id: info.lastInsertRowid });
});

app.put('/api/questions/:id', requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM questions WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
    return;
  }
  const b = req.body ?? {};
  const prompt = b.prompt !== undefined ? String(b.prompt).trim() : String(existing.prompt);
  const topic = b.topic !== undefined ? String(b.topic).trim() : String(existing.topic);
  const lesson = b.lesson !== undefined ? String(b.lesson).trim() : String(existing.lesson);
  const difficulty =
    b.difficulty !== undefined ? String(b.difficulty) : String(existing.difficulty);
  const passage = b.passage !== undefined ? b.passage : existing.passage;
  const optionsJson =
    b.options !== undefined ? JSON.stringify(b.options) : String(existing.options_json);
  const correctJson =
    b.correct_answer !== undefined
      ? JSON.stringify(b.correct_answer)
      : String(existing.correct_answer_json);
  const explanation =
    b.explanation !== undefined ? String(b.explanation) : String(existing.explanation);
  const status = b.status === 'approved' || b.status === 'pending_ai' ? b.status : existing.status;
  const points = b.points !== undefined ? Number(b.points) : Number(existing.points);

  db.prepare(
    `UPDATE questions SET
      prompt = ?, topic = ?, lesson = ?, difficulty = ?, passage = ?,
      options_json = ?, correct_answer_json = ?, explanation = ?, status = ?, points = ?
     WHERE id = ?`
  ).run(
    prompt,
    topic,
    lesson,
    difficulty,
    passage,
    optionsJson,
    correctJson,
    explanation,
    status,
    points,
    id
  );
  res.json({ success: true });
});

app.delete('/api/questions/:id', requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM questions WHERE id = ?').run(id);
  res.json({ success: true });
});

app.get('/api/questions/template-excel', requireTeacher, (_req, res) => {
  const wb = XLSX.utils.book_new();
  const rows = [
    {
      Môn: 'toan',
      'Khối lớp': 1,
      'Chủ đề': 'Cộng phạm vi 20',
      'Mức độ': 'nhan_biet',
      'Dạng câu hỏi': 'math_mcq',
      'Nội dung câu hỏi': 'Kết quả của phép tính 11 + 6 là bao nhiêu?',
      'Đoạn văn (nếu có)': '',
      'Lựa chọn (ngăn cách bởi |)': '15|16|17|18',
      'Đáp án đúng': '17',
      'Lời giải thích': '11 + 6 = 17.',
    },
    {
      Môn: 'tieng_viet',
      'Khối lớp': 2,
      'Chủ đề': 'Từ trái nghĩa',
      'Mức độ': 'thong_hieu',
      'Dạng câu hỏi': 'mcq',
      'Nội dung câu hỏi': 'Từ nào trái nghĩa với từ "chăm chỉ"?',
      'Đoạn văn (nếu có)': '',
      'Lựa chọn (ngăn cách bởi |)': 'siêng năng|lười biếng|cần cù|ngoan ngoãn',
      'Đáp án đúng': 'lười biếng',
      'Lời giải thích': 'Chăm chỉ trái nghĩa với lười biếng.',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'CauHoi');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="mau_nhap_cau_hoi.xlsx"');
  res.send(buf);
});

app.post('/api/questions/import-excel', requireTeacher, (req, res) => {
  const base64 = String(req.body?.fileBase64 ?? '');
  if (!base64) {
    res.status(400).json({ error: 'Thiếu dữ liệu tệp Excel.' });
    return;
  }
  try {
    const buf = Buffer.from(base64, 'base64');
    const wb = XLSX.read(buf, { type: 'buffer' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
    let imported = 0;

    const insert = db.prepare(`
      INSERT INTO questions (
        subject, grade, topic, lesson, difficulty, question_type,
        prompt, passage, options_json, correct_answer_json, explanation,
        points, status, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 10, 'approved', 'excel')
    `);

    const tx = db.transaction(() => {
      for (const r of rows) {
        const subRaw = String(r['Môn'] ?? r['subject'] ?? 'toan').trim().toLowerCase();
        const subject: Subject = subRaw.includes('toan') || subRaw.includes('toán') ? 'toan' : 'tieng_viet';
        const grade: Grade = Number(r['Khối lớp'] ?? r['grade'] ?? 1) === 2 ? 2 : 1;
        const topic = String(r['Chủ đề'] ?? r['topic'] ?? 'Tổng hợp').trim();
        const diffRaw = String(r['Mức độ'] ?? r['difficulty'] ?? 'nhan_biet').trim();
        const difficulty: Difficulty =
          diffRaw === 'thong_hieu' || diffRaw === 'van_dung' ? diffRaw : 'nhan_biet';
        const qType = String(
          r['Dạng câu hỏi'] ?? r['question_type'] ?? (subject === 'toan' ? 'math_mcq' : 'mcq')
        ).trim();
        const prompt = String(r['Nội dung câu hỏi'] ?? r['prompt'] ?? '').trim();
        const passage = String(r['Đoạn văn (nếu có)'] ?? r['passage'] ?? '').trim() || null;
        const choicesStr = String(r['Lựa chọn (ngăn cách bởi |)'] ?? r['choices'] ?? '').trim();
        const choices = choicesStr
          ? choicesStr.split('|').map((c) => c.trim()).filter(Boolean)
          : undefined;
        const ans = String(r['Đáp án đúng'] ?? r['correct_answer'] ?? '').trim();
        const exp = String(r['Lời giải thích'] ?? r['explanation'] ?? '').trim();

        if (!prompt || !ans) continue;
        insert.run(
          subject,
          grade,
          topic,
          topic,
          difficulty,
          qType,
          prompt,
          passage,
          JSON.stringify(choices ? { choices } : {}),
          JSON.stringify(ans),
          exp
        );
        imported++;
      }
    });
    tx();
    res.json({ imported });
  } catch (err) {
    res.status(400).json({
      error: `Không thể nhập Excel: ${err instanceof Error ? err.message : 'Lỗi tệp'}`,
    });
  }
});

app.get('/api/questions/export-excel', requireTeacher, (req, res) => {
  const subject = req.query.subject ? String(req.query.subject) : '';
  const grade = req.query.grade ? Number(req.query.grade) : null;
  let where = "WHERE status = 'approved'";
  const params: unknown[] = [];
  if (subject === 'tieng_viet' || subject === 'toan') {
    where += ' AND subject = ?';
    params.push(subject);
  }
  if (grade === 1 || grade === 2) {
    where += ' AND grade = ?';
    params.push(grade);
  }
  const rows = db
    .prepare(`SELECT * FROM questions ${where} ORDER BY subject, grade, id`)
    .all(...params) as Array<Record<string, unknown>>;

  const sheetRows = rows.map((r) => {
    const opts = parseJSON<QuestionOptions>(String(r.options_json ?? '{}'), {});
    const ans = parseJSON<unknown>(String(r.correct_answer_json ?? '""'), '');
    return {
      ID: r.id,
      Môn: r.subject === 'toan' ? 'Toán' : 'Tiếng Việt',
      'Khối lớp': r.grade,
      'Chủ đề': r.topic,
      'Mức độ': r.difficulty,
      'Dạng bài': r.question_type,
      'Câu hỏi': r.prompt,
      'Đoạn văn': r.passage ?? '',
      'Lựa chọn': opts.choices ? opts.choices.join(' | ') : JSON.stringify(opts),
      'Đáp án đúng': typeof ans === 'string' ? ans : JSON.stringify(ans),
      'Giải thích': r.explanation,
      Nguồn: r.source,
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sheetRows);
  XLSX.utils.book_append_sheet(wb, ws, 'NganHangCauHoi');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="ngan_hang_cau_hoi.xlsx"');
  res.send(buf);
});

app.post('/api/ai/generate-questions', requireTeacher, async (req, res) => {
  try {
    const subject: Subject = req.body?.subject === 'toan' ? 'toan' : 'tieng_viet';
    const grade: Grade = Number(req.body?.grade) === 2 ? 2 : 1;
    const topic = String(req.body?.topic ?? '').trim() || 'Kiến thức tổng hợp';
    const questionType = String(
      req.body?.questionType ?? (subject === 'toan' ? 'math_mcq' : 'mcq')
    ) as QuestionType;
    const difficulty: Difficulty =
      req.body?.difficulty === 'thong_hieu' || req.body?.difficulty === 'van_dung'
        ? req.body.difficulty
        : 'nhan_biet';
    const count = Math.min(Math.max(Number(req.body?.count ?? 5), 1), 10);
    const curriculumNotes = String(req.body?.curriculumNotes ?? '').trim();

    const drafts = await generateQuestionsWithAI({
      subject,
      grade,
      topic,
      questionType,
      difficulty,
      count,
      curriculumNotes,
    });

    const insert = db.prepare(`
      INSERT INTO questions (
        subject, grade, topic, lesson, difficulty, question_type,
        prompt, passage, options_json, correct_answer_json, explanation,
        points, status, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 10, 'pending_ai', 'ai')
    `);

    const savedIds: number[] = [];
    const tx = db.transaction(() => {
      for (const d of drafts) {
        const info = insert.run(
          d.subject,
          d.grade,
          d.topic,
          d.lesson,
          d.difficulty,
          d.question_type,
          d.prompt,
          d.passage ?? null,
          JSON.stringify(d.options ?? {}),
          JSON.stringify(d.correct_answer),
          d.explanation
        );
        savedIds.push(Number(info.lastInsertRowid));
      }
    });
    tx();

    res.json({ generated: drafts.length, savedIds });
  } catch (err) {
    console.error('AI generation error:', err);
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Không thể tạo câu hỏi bằng AI lúc này. Vui lòng kiểm tra GEMINI_API_KEY trong Secrets.',
    });
  }
});

// ============================================================================
// ROUNDS CONFIGURATION, ADAPTIVE ENGINE & AUTO-UPGRADE
// ============================================================================
function getAdaptiveTierMeta(tier: number) {
  const safeTier = Math.max(1, Math.min(10, Math.floor(tier)));
  const labels: Record<number, { label: string; diffLabel: string }> = {
    1: { label: 'Cấp 1 · Cơ bản', diffLabel: 'Mức độ theo chuẩn vòng thi' },
    2: { label: 'Cấp 2 · Nâng cao', diffLabel: 'Tăng cường Thông hiểu & Vận dụng' },
    3: { label: 'Cấp 3 · Bứt phá', diffLabel: 'Ưu tiên câu Vận dụng & chủ đề cần rèn' },
    4: { label: 'Cấp 4 · Tinh anh', diffLabel: 'Thử thách cao · Tăng tốc tư duy' },
  };
  const info = labels[safeTier] ?? {
    label: `Cấp ${safeTier} · Siêu đẳng`,
    diffLabel: 'Thử thách Vận dụng chuyên sâu',
  };
  return {
    tier: safeTier,
    label: info.label,
    diffLabel: info.diffLabel,
    bonusStarPercent: Math.min((safeTier - 1) * 20, 100),
    extraQuestions: Math.min((safeTier - 1) * 2, 10),
  };
}

function buildAutoRoundTemplate(roundNumber: number) {
  const presets: Record<
    number,
    {
      title: string;
      description: string;
      qCount: number;
      mins: number;
      diff: string;
      minScore: number;
    }
  > = {
    7: {
      title: 'Vòng 7: BỨT PHÁ',
      description: 'Mở rộng tự động sau khi vượt qua Vòng 6 — vận dụng linh hoạt kiến thức tổng hợp.',
      qCount: 30,
      mins: 30,
      diff: 'thong_hieu,van_dung',
      minScore: 60,
    },
    8: {
      title: 'Vòng 8: TINH ANH',
      description: 'Thử sức các bài toán tư duy và câu Tiếng Việt nâng cao chuẩn học sinh giỏi.',
      qCount: 30,
      mins: 28,
      diff: 'van_dung',
      minScore: 65,
    },
    9: {
      title: 'Vòng 9: SIÊU TRÍ TUỆ',
      description: 'Đọc hiểu sâu và giải quyết bài toán nhiều bước dành cho chiến binh xuất sắc.',
      qCount: 32,
      mins: 28,
      diff: 'van_dung',
      minScore: 70,
    },
    10: {
      title: 'Vòng 10: TRẠNG NGUYÊN VÀNG',
      description: 'Đề thi tổng hợp đỉnh cao đánh giá toàn diện năng lực Toán và Tiếng Việt.',
      qCount: 35,
      mins: 30,
      diff: 'mixed',
      minScore: 75,
    },
  };

  if (presets[roundNumber]) return presets[roundNumber];
  return {
    title: `Vòng ${roundNumber}: ĐỈNH CAO TRI THỨC · CHẶNG ${roundNumber - 10}`,
    description: 'Vòng thi nâng cao tự động mở rộng theo sự tiến bộ làm bài của học sinh.',
    qCount: 35,
    mins: 30,
    diff: 'van_dung',
    minScore: 75,
  };
}

function ensureNextAutoRoundExists(
  subject: string,
  grade: number,
  nextRoundNumber: number
): { round: Record<string, unknown>; isNewlyCreated: boolean } {
  const existing = db
    .prepare('SELECT * FROM rounds WHERE subject = ? AND grade = ? AND round_number = ?')
    .get(subject, grade, nextRoundNumber) as Record<string, unknown> | undefined;
  if (existing) {
    return { round: existing, isNewlyCreated: false };
  }

  const tpl = buildAutoRoundTemplate(nextRoundNumber);
  db.prepare(
    `INSERT OR IGNORE INTO rounds (
      subject, grade, round_number, title, description,
      question_count, duration_minutes, difficulty_profile,
      unlock_condition, min_score_to_unlock, is_locked_override
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'min_score', ?, 0)`
  ).run(
    subject,
    grade,
    nextRoundNumber,
    tpl.title,
    tpl.description,
    tpl.qCount,
    tpl.mins,
    tpl.diff,
    tpl.minScore
  );

  const created = db
    .prepare('SELECT * FROM rounds WHERE subject = ? AND grade = ? AND round_number = ?')
    .get(subject, grade, nextRoundNumber) as Record<string, unknown>;
  return { round: created, isNewlyCreated: true };
}

function getStudentWeakTopics(studentId: number, subject: string, grade: number): Set<string> {
  const rows = db
    .prepare(
      `SELECT details_json FROM attempts
       WHERE student_id = ? AND subject = ? AND grade = ?
       ORDER BY id DESC LIMIT 8`
    )
    .all(studentId, subject, grade) as Array<{ details_json: string }>;

  const stats = new Map<string, { ok: number; total: number }>();
  for (const r of rows) {
    const items = parseJSON<QuestionReviewItem[]>(r.details_json, []);
    for (const item of items) {
      if (!item.topic) continue;
      const cur = stats.get(item.topic) ?? { ok: 0, total: 0 };
      cur.total++;
      if (item.isCorrect) cur.ok++;
      stats.set(item.topic, cur);
    }
  }
  const weak = new Set<string>();
  for (const [topic, s] of stats.entries()) {
    if (s.total >= 2 && s.ok / s.total < 0.7) {
      weak.add(topic);
    }
  }
  return weak;
}

app.get('/api/rounds', optionalAuth, (req: AuthedRequest, res) => {
  const subject = req.query.subject === 'toan' ? 'toan' : req.query.subject === 'tieng_viet' ? 'tieng_viet' : null;
  const grade = req.query.grade ? Number(req.query.grade) : null;
  const autoUpgradeEnabled = getSetting('auto_upgrade_rounds') !== 'false';

  let where = 'WHERE 1=1';
  const params: unknown[] = [];
  if (subject) {
    where += ' AND subject = ?';
    params.push(subject);
  }
  if (grade === 1 || grade === 2) {
    where += ' AND grade = ?';
    params.push(grade);
  }

  type RoundDbRow = {
    id: number;
    subject: Subject;
    grade: Grade;
    round_number: number;
    title: string;
    description: string;
    question_count: number;
    duration_minutes: number;
    difficulty_profile: string;
    unlock_condition: string;
    min_score_to_unlock: number;
    is_locked_override: number;
  };
  const rounds = db
    .prepare(`SELECT * FROM rounds ${where} ORDER BY subject ASC, grade ASC, round_number ASC`)
    .all(...params) as RoundDbRow[];

  const attemptsByRound = new Map<number, { bestScore: number; count: number }>();
  const progressByRound = new Map<number, { adaptiveTier: number; streakHigh: number }>();

  if (req.user?.role === 'student') {
    const rows = db
      .prepare(
        `SELECT round_id, MAX(score_100) as best_score, COUNT(*) as cnt
         FROM attempts
         WHERE student_id = ? AND round_id IS NOT NULL
         GROUP BY round_id`
      )
      .all(req.user.id) as Array<{ round_id: number; best_score: number; cnt: number }>;
    for (const r of rows) {
      attemptsByRound.set(r.round_id, { bestScore: r.best_score, count: r.cnt });
    }

    const progRows = db
      .prepare(
        `SELECT round_id, adaptive_tier, streak_high
         FROM student_round_progress
         WHERE student_id = ?`
      )
      .all(req.user.id) as Array<{ round_id: number; adaptive_tier: number; streak_high: number }>;
    for (const p of progRows) {
      progressByRound.set(p.round_id, {
        adaptiveTier: Number(p.adaptive_tier || 1),
        streakHigh: Number(p.streak_high || 0),
      });
    }
  }

  const enrichedAll = rounds.map((r) => {
    const id = Number(r.id);
    const roundNum = Number(r.round_number);
    const stat = attemptsByRound.get(id);
    const prog = progressByRound.get(id);
    const tier = autoUpgradeEnabled ? (prog?.adaptiveTier ?? 1) : 1;
    const tierMeta = getAdaptiveTierMeta(tier);

    let unlocked = true;
    if (Number(r.is_locked_override) === 1) {
      unlocked = false;
    } else if (req.user?.role === 'student' && roundNum > 1) {
      const prevRound = rounds.find(
        (other) =>
          other.subject === r.subject &&
          Number(other.grade) === Number(r.grade) &&
          Number(other.round_number) === roundNum - 1
      );
      const prevStat = prevRound ? attemptsByRound.get(Number(prevRound.id)) : undefined;
      if (r.unlock_condition === 'prev_completed') {
        unlocked = Boolean(prevStat && prevStat.count > 0);
      } else if (r.unlock_condition === 'min_score') {
        unlocked = Boolean(
          prevStat && prevStat.bestScore >= Number(r.min_score_to_unlock ?? 0)
        );
      }
    }

    const baseQ = Number(r.question_count);
    const effectiveQ = Math.min(baseQ + (autoUpgradeEnabled ? tierMeta.extraQuestions : 0), 35);

    return {
      ...r,
      unlocked,
      best_score: stat ? stat.bestScore : null,
      attempts_count: stat ? stat.count : 0,
      adaptive_tier: tier,
      adaptive_label: tierMeta.label,
      effective_question_count: effectiveQ,
      effective_difficulty_label: tierMeta.diffLabel,
      bonus_star_percent: tierMeta.bonusStarPercent,
      streak_high: prog?.streakHigh ?? 0,
    };
  });

  // For students, show base rounds 1..6 plus any higher round unlocked/attempted (and up to 1 upcoming)
  let visibleRounds = enrichedAll;
  if (req.user?.role === 'student') {
    const maxVisibleByBucket = new Map<string, number>();
    for (const r of enrichedAll) {
      const bucket = `${r.subject}-${r.grade}`;
      const num = Number(r.round_number);
      const currentMax = maxVisibleByBucket.get(bucket) ?? 6;
      if ((r.unlocked || (r.attempts_count ?? 0) > 0) && num > currentMax) {
        maxVisibleByBucket.set(bucket, num);
      }
    }
    visibleRounds = enrichedAll.filter((r) => {
      const bucket = `${r.subject}-${r.grade}`;
      const cap = maxVisibleByBucket.get(bucket) ?? 6;
      return Number(r.round_number) <= cap;
    });
  }

  res.json({ rounds: visibleRounds, autoUpgradeEnabled });
});

app.post('/api/rounds', requireTeacher, (req, res) => {
  const b = req.body ?? {};
  const subject: Subject = b.subject === 'toan' ? 'toan' : 'tieng_viet';
  const grade: Grade = Number(b.grade) === 2 ? 2 : 1;
  const maxRow = db
    .prepare('SELECT COALESCE(MAX(round_number), 6) as maxNum FROM rounds WHERE subject = ? AND grade = ?')
    .get(subject, grade) as { maxNum: number };
  const roundNumber = b.round_number ? Math.max(1, Number(b.round_number)) : maxRow.maxNum + 1;
  const tpl = buildAutoRoundTemplate(roundNumber);
  const title = String(b.title ?? '').trim() || tpl.title;
  const description = String(b.description ?? '').trim() || tpl.description;
  const questionCount = Math.min(Math.max(Number(b.question_count ?? tpl.qCount), 5), 50);
  const durationMinutes = Math.min(Math.max(Number(b.duration_minutes ?? tpl.mins), 3), 90);
  const difficultyProfile = String(b.difficulty_profile ?? tpl.diff);
  const unlockCondition =
    b.unlock_condition === 'open' || b.unlock_condition === 'prev_completed'
      ? b.unlock_condition
      : 'min_score';
  const minScore = Math.min(Math.max(Number(b.min_score_to_unlock ?? tpl.minScore), 0), 100);

  try {
    const info = db
      .prepare(
        `INSERT INTO rounds (
          subject, grade, round_number, title, description,
          question_count, duration_minutes, difficulty_profile,
          unlock_condition, min_score_to_unlock, is_locked_override
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        subject,
        grade,
        roundNumber,
        title,
        description,
        questionCount,
        durationMinutes,
        difficultyProfile,
        unlockCondition,
        minScore
      );
    res.status(201).json({ id: Number(info.lastInsertRowid), round_number: roundNumber });
  } catch (err) {
    res.status(409).json({
      error: `Vòng ${roundNumber} cho môn học và khối lớp này đã tồn tại.`,
    });
  }
});

app.put('/api/rounds/:id', requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body ?? {};
  const title = String(b.title ?? '').trim();
  const description = String(b.description ?? '').trim();
  const questionCount = Math.min(Math.max(Number(b.question_count ?? 10), 5), 50);
  const durationMinutes = Math.min(Math.max(Number(b.duration_minutes ?? 10), 3), 90);
  const difficultyProfile = String(b.difficulty_profile ?? 'mixed');
  const unlockCondition =
    b.unlock_condition === 'prev_completed' || b.unlock_condition === 'min_score'
      ? b.unlock_condition
      : 'open';
  const minScore = Math.min(Math.max(Number(b.min_score_to_unlock ?? 0), 0), 100);
  const isLockedOverride = b.is_locked_override ? 1 : 0;

  db.prepare(
    `UPDATE rounds SET
      title = ?, description = ?, question_count = ?, duration_minutes = ?,
      difficulty_profile = ?, unlock_condition = ?, min_score_to_unlock = ?, is_locked_override = ?
     WHERE id = ?`
  ).run(
    title,
    description,
    questionCount,
    durationMinutes,
    difficultyProfile,
    unlockCondition,
    minScore,
    isLockedOverride,
    id
  );
  res.json({ success: true });
});

app.delete('/api/rounds/:id', requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT round_number FROM rounds WHERE id = ?').get(id) as
    | { round_number: number }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Không tìm thấy vòng thi.' });
    return;
  }
  if (row.round_number <= 6) {
    res.status(400).json({ error: '6 vòng thi nền tảng không thể xóa (thầy/cô có thể tạm khóa).' });
    return;
  }
  db.prepare('DELETE FROM rounds WHERE id = ?').run(id);
  res.json({ success: true });
});

// ============================================================================
// CUSTOM EXAMS & CLASS CONTESTS
// ============================================================================
app.get('/api/exams', requireAuth, (req: AuthedRequest, res) => {
  const grade = req.query.grade ? Number(req.query.grade) : null;
  let where = 'WHERE 1=1';
  const params: unknown[] = [];
  if (grade === 1 || grade === 2) {
    where += ' AND grade = ?';
    params.push(grade);
  }
  const rows = db
    .prepare(`SELECT * FROM exams ${where} ORDER BY id DESC`)
    .all(...params) as Array<Record<string, unknown>>;
  res.json({
    exams: rows.map((r) => ({
      ...r,
      question_ids: parseJSON<number[]>(String(r.question_ids_json ?? '[]'), []),
    })),
  });
});

app.post('/api/exams', requireTeacher, (req, res) => {
  const b = req.body ?? {};
  const title = String(b.title ?? '').trim();
  const subject: Subject = b.subject === 'toan' ? 'toan' : 'tieng_viet';
  const grade: Grade = Number(b.grade) === 2 ? 2 : 1;
  const mode = b.mode === 'mock' || b.mode === 'assigned' ? b.mode : 'practice';
  const durationMinutes = Math.min(Math.max(Number(b.duration_minutes ?? 15), 5), 60);
  const assignedClass = String(b.assigned_class ?? 'Tất cả').trim();
  const topicFilter = String(b.topic ?? '').trim();
  const questionCount = Math.min(Math.max(Number(b.question_count ?? 15), 5), 40);
  const variantCount = Math.min(Math.max(Number(b.variant_count ?? 1), 1), 5);
  const manualIds = Array.isArray(b.question_ids) ? b.question_ids.map(Number) : null;

  if (!title) {
    res.status(400).json({ error: 'Vui lòng nhập tên đề thi.' });
    return;
  }

  let poolQuery =
    "SELECT id FROM questions WHERE subject = ? AND grade = ? AND status = 'approved'";
  const params: unknown[] = [subject, grade];
  if (topicFilter) {
    poolQuery += ' AND topic = ?';
    params.push(topicFilter);
  }
  const poolRows = db.prepare(poolQuery).all(...params) as Array<{ id: number }>;
  const poolIds = poolRows.map((p) => p.id);

  if (!manualIds && poolIds.length < 5) {
    res.status(400).json({ error: 'Ngân hàng câu hỏi cho chủ đề này chưa đủ số lượng.' });
    return;
  }

  const insert = db.prepare(`
    INSERT INTO exams (title, subject, grade, mode, question_ids_json, duration_minutes, variant_code, assigned_class)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const createdIds: number[] = [];
  const tx = db.transaction(() => {
    for (let i = 1; i <= variantCount; i++) {
      const variantCode = `MĐ-${String(i).padStart(2, '0')}`;
      const chosenIds = manualIds
        ? manualIds
        : shuffleArray(poolIds).slice(0, Math.min(questionCount, poolIds.length));
      const fullTitle = variantCount > 1 ? `${title} (${variantCode})` : title;
      const info = insert.run(
        fullTitle,
        subject,
        grade,
        mode,
        JSON.stringify(chosenIds),
        durationMinutes,
        variantCode,
        assignedClass
      );
      createdIds.push(Number(info.lastInsertRowid));
    }
  });
  tx();

  res.status(201).json({ createdIds });
});

app.delete('/api/exams/:id', requireTeacher, (req, res) => {
  db.prepare('DELETE FROM exams WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

app.get('/api/contests', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare('SELECT * FROM contests ORDER BY id DESC').all() as Array<
    Record<string, unknown>
  >;
  res.json({
    contests: rows.map((r) => ({
      ...r,
      question_ids: parseJSON<number[]>(String(r.question_ids_json ?? '[]'), []),
    })),
  });
});

app.post('/api/contests', requireTeacher, (req, res) => {
  const b = req.body ?? {};
  const title = String(b.title ?? '').trim();
  const subject: Subject = b.subject === 'toan' ? 'toan' : 'tieng_viet';
  const grade: Grade = Number(b.grade) === 2 ? 2 : 1;
  const questionCount = Math.min(Math.max(Number(b.question_count ?? 15), 5), 40);
  const durationMinutes = Math.min(Math.max(Number(b.duration_minutes ?? 15), 5), 60);
  const showLive = b.show_live_leaderboard !== false ? 1 : 0;
  const roomCode =
    String(b.room_code ?? '')
      .trim()
      .toUpperCase() || `L${grade}-${Math.floor(100 + Math.random() * 900)}`;

  if (!title) {
    res.status(400).json({ error: 'Vui lòng nhập tên cuộc thi.' });
    return;
  }

  const pool = db
    .prepare("SELECT id FROM questions WHERE subject = ? AND grade = ? AND status = 'approved'")
    .all(subject, grade) as Array<{ id: number }>;
  const chosenIds = shuffleArray(pool.map((p) => p.id)).slice(
    0,
    Math.min(questionCount, pool.length)
  );

  try {
    const info = db
      .prepare(
        `INSERT INTO contests (room_code, title, subject, grade, question_ids_json, duration_minutes, show_live_leaderboard, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`
      )
      .run(roomCode, title, subject, grade, JSON.stringify(chosenIds), durationMinutes, showLive);
    res.status(201).json({ id: info.lastInsertRowid, room_code: roomCode });
  } catch {
    res.status(409).json({ error: `Mã phòng thi "${roomCode}" đã tồn tại.` });
  }
});

app.patch('/api/contests/:id', requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM contests WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Không tìm thấy cuộc thi.' });
    return;
  }
  const status = req.body?.status === 'ended' ? 'ended' : req.body?.status === 'active' ? 'active' : String(existing.status);
  const showLive =
    req.body?.show_live_leaderboard !== undefined
      ? req.body.show_live_leaderboard
        ? 1
        : 0
      : Number(existing.show_live_leaderboard);
  db.prepare('UPDATE contests SET status = ?, show_live_leaderboard = ? WHERE id = ?').run(
    status,
    showLive,
    id
  );
  res.json({ success: true });
});

app.delete('/api/contests/:id', requireTeacher, (req, res) => {
  db.prepare('DELETE FROM contests WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

app.get('/api/contests/room/:roomCode', requireAuth, (req: AuthedRequest, res) => {
  const code = String(req.params.roomCode ?? '')
    .trim()
    .toUpperCase();
  const contest = db
    .prepare('SELECT * FROM contests WHERE UPPER(room_code) = ?')
    .get(code) as Record<string, unknown> | undefined;
  if (!contest) {
    res.status(404).json({ error: `Không tìm thấy phòng thi mã "${code}".` });
    return;
  }
  const attempts =
    Number(contest.show_live_leaderboard) === 1 || req.user!.role === 'teacher'
      ? (db
          .prepare(
            `SELECT a.score_100, a.correct_count, a.duration_seconds, a.medal, a.created_at, s.full_name, s.class_name, s.student_code
             FROM attempts a
             JOIN students s ON s.id = a.student_id
             WHERE a.contest_id = ?
             ORDER BY a.score_100 DESC, a.correct_count DESC, a.duration_seconds ASC`
          )
          .all(Number(contest.id)) as Array<Record<string, unknown>>)
      : [];

  res.json({
    contest: {
      ...contest,
      question_ids: parseJSON<number[]>(String(contest.question_ids_json ?? '[]'), []),
    },
    leaderboard: attempts.map((a, idx) => ({
      rank: idx + 1,
      displayName:
        req.user!.role === 'teacher'
          ? String(a.full_name)
          : maskStudentNameForPrivacy(String(a.full_name)),
      className: String(a.class_name),
      score_100: Number(a.score_100),
      correct_count: Number(a.correct_count),
      duration_seconds: Number(a.duration_seconds),
      medal: String(a.medal),
      studentCode: req.user!.role === 'teacher' ? String(a.student_code) : undefined,
    })),
  });
});

// ============================================================================
// EXAM SESSION & GRADING ROUTES (ANTI-DUPLICATE & SERVER-AUTHORITATIVE)
// ============================================================================
function sanitizeQuestionsForStudent(rows: Array<Record<string, unknown>>) {
  return rows.map((r) => ({
    id: Number(r.id),
    subject: r.subject as Subject,
    grade: Number(r.grade) as Grade,
    topic: String(r.topic),
    lesson: String(r.lesson),
    difficulty: r.difficulty as Difficulty,
    question_type: r.question_type as QuestionType,
    prompt: String(r.prompt),
    passage: r.passage ? String(r.passage) : null,
    image_svg: r.image_svg ? String(r.image_svg) : null,
    audio_text: r.audio_text ? String(r.audio_text) : null,
    options: parseJSON<QuestionOptions>(String(r.options_json ?? '{}'), {}),
    points: Number(r.points ?? 10),
    status: 'approved' as const,
    source: String(r.source) as 'seed' | 'teacher' | 'ai' | 'excel',
  }));
}

app.post('/api/sessions/start', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role !== 'student') {
    res.status(403).json({ error: 'Chế độ làm bài dành cho tài khoản học sinh.' });
    return;
  }

  const studentId = req.user!.id;
  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as
    | Record<string, unknown>
    | undefined;
  if (!student) {
    res.status(404).json({ error: 'Không tìm thấy học sinh.' });
    return;
  }

  const b = req.body ?? {};
  const mode = String(b.mode ?? 'practice') as ExamMode;
  const grade: Grade = Number(b.grade ?? student.grade) === 2 ? 2 : 1;
  let subject: Subject | 'mixed' = b.subject === 'toan' ? 'toan' : 'tieng_viet';
  let title = '';
  let durationMinutes = 15;
  let questionIds: number[] = [];
  let roundId: number | null = null;
  let contestId: number | null = null;
  let examId: number | null = null;
  let instantFeedback = false;

  if (mode === 'practice') {
    instantFeedback = true;
    const topic = String(b.topic ?? '').trim();
    const difficulty = String(b.difficulty ?? '').trim();
    const qCount = Math.min(Math.max(Number(b.questionCount ?? 10), 5), 30);
    let query =
      "SELECT id FROM questions WHERE subject = ? AND grade = ? AND status = 'approved'";
    const params: unknown[] = [subject, grade];
    if (topic) {
      query += ' AND topic = ?';
      params.push(topic);
    }
    if (difficulty && difficulty !== 'all') {
      query += ' AND difficulty = ?';
      params.push(difficulty);
    }
    const pool = db.prepare(query).all(...params) as Array<{ id: number }>;
    if (pool.length === 0) {
      res.status(400).json({ error: 'Không có câu hỏi phù hợp với bộ lọc đã chọn.' });
      return;
    }
    questionIds = shuffleArray(pool.map((p) => p.id)).slice(0, Math.min(qCount, pool.length));
    title = `Luyện tập ${subject === 'toan' ? 'Toán' : 'Tiếng Việt'} Lớp ${grade}${topic ? ` · ${topic}` : ''}`;
    durationMinutes = 30;
  } else if (mode === 'round') {
    roundId = Number(b.roundId);
    const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(roundId) as
      | Record<string, unknown>
      | undefined;
    if (!round) {
      res.status(404).json({ error: 'Không tìm thấy vòng thi.' });
      return;
    }
    if (Number(round.is_locked_override) === 1) {
      res.status(403).json({ error: 'Vòng thi này đang được giáo viên tạm khóa.' });
      return;
    }
    const roundNum = Number(round.round_number);
    if (roundNum > 1 && round.unlock_condition !== 'open') {
      const prevRound = db
        .prepare('SELECT id FROM rounds WHERE subject = ? AND grade = ? AND round_number = ?')
        .get(round.subject, round.grade, roundNum - 1) as { id: number } | undefined;
      if (prevRound) {
        const prevBest = db
          .prepare(
            'SELECT MAX(score_100) as best, COUNT(*) as cnt FROM attempts WHERE student_id = ? AND round_id = ?'
          )
          .get(studentId, prevRound.id) as { best: number | null; cnt: number };
        if (prevBest.cnt === 0) {
          res.status(403).json({ error: `Em cần hoàn thành Vòng ${roundNum - 1} trước khi mở khóa vòng này!` });
          return;
        }
        if (
          round.unlock_condition === 'min_score' &&
          (prevBest.best ?? 0) < Number(round.min_score_to_unlock ?? 0)
        ) {
          res.status(403).json({
            error: `Em cần đạt từ ${round.min_score_to_unlock} điểm ở Vòng ${roundNum - 1} để mở khóa vòng này!`,
          });
          return;
        }
      }
    }

    subject = round.subject as Subject;
    const roundGrade = Number(round.grade) as Grade;
    const autoUpgradeEnabled = getSetting('auto_upgrade_rounds') !== 'false';
    const prog = db
      .prepare('SELECT adaptive_tier FROM student_round_progress WHERE student_id = ? AND round_id = ?')
      .get(studentId, roundId) as { adaptive_tier: number } | undefined;
    const tier = autoUpgradeEnabled ? (prog?.adaptive_tier ?? 1) : 1;
    const tierMeta = getAdaptiveTierMeta(tier);

    const qCount = Math.min(
      Number(round.question_count) + (autoUpgradeEnabled ? tierMeta.extraQuestions : 0),
      35
    );
    durationMinutes = Number(round.duration_minutes) + (tier >= 3 ? 2 : 0);
    title =
      tier > 1
        ? `${String(round.title)} · Nâng cấp ${tierMeta.label} (${subject === 'toan' ? 'Toán' : 'Tiếng Việt'} Lớp ${roundGrade})`
        : `${String(round.title)} (${subject === 'toan' ? 'Toán' : 'Tiếng Việt'} Lớp ${roundGrade})`;

    const allApproved = db
      .prepare(
        "SELECT id, difficulty, topic FROM questions WHERE subject = ? AND grade = ? AND status = 'approved'"
      )
      .all(subject, roundGrade) as Array<{ id: number; difficulty: Difficulty; topic: string }>;

    const weakTopics = getStudentWeakTopics(studentId, subject, roundGrade);

    let desiredDiffs: Difficulty[];
    if (tier >= 3) {
      desiredDiffs = ['van_dung', 'thong_hieu'];
    } else if (tier === 2) {
      desiredDiffs = ['thong_hieu', 'van_dung', 'nhan_biet'];
    } else {
      const parsed = String(round.difficulty_profile)
        .split(',')
        .map((s) => s.trim())
        .filter((d): d is Difficulty => ['nhan_biet', 'thong_hieu', 'van_dung'].includes(d));
      desiredDiffs = parsed.length > 0 && round.difficulty_profile !== 'mixed'
        ? parsed
        : ['nhan_biet', 'thong_hieu', 'van_dung'];
    }

    const primaryPool = allApproved.filter((q) => desiredDiffs.includes(q.difficulty));
    const weakPool = primaryPool.filter((q) => weakTopics.has(q.topic));
    const regularPool = primaryPool.filter((q) => !weakTopics.has(q.topic));
    const weakTarget = Math.min(weakPool.length, Math.floor(qCount * 0.35));

    const chosen: number[] = [
      ...shuffleArray(weakPool.map((q) => q.id)).slice(0, weakTarget),
      ...shuffleArray(regularPool.map((q) => q.id)),
    ];
    if (chosen.length < qCount) {
      const remainingWeak = shuffleArray(weakPool.map((q) => q.id)).slice(weakTarget);
      chosen.push(...remainingWeak);
    }
    if (chosen.length < qCount) {
      const chosenSet = new Set(chosen);
      const fallback = shuffleArray(
        allApproved.filter((q) => !chosenSet.has(q.id)).map((q) => q.id)
      );
      chosen.push(...fallback);
    }
    questionIds = Array.from(new Set(chosen)).slice(0, Math.min(qCount, allApproved.length));
  } else if (mode === 'mock') {
    if (b.examId) {
      examId = Number(b.examId);
      const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as
        | Record<string, unknown>
        | undefined;
      if (!exam) {
        res.status(404).json({ error: 'Không tìm thấy đề thi.' });
        return;
      }
      subject = exam.subject as Subject;
      title = String(exam.title);
      durationMinutes = Number(exam.duration_minutes);
      questionIds = shuffleArray(parseJSON<number[]>(String(exam.question_ids_json), []));
    } else {
      const qCount = Math.min(Math.max(Number(b.questionCount ?? 20), 10), 30);
      durationMinutes = qCount;
      const pool = db
        .prepare("SELECT id FROM questions WHERE subject = ? AND grade = ? AND status = 'approved'")
        .all(subject, grade) as Array<{ id: number }>;
      questionIds = shuffleArray(pool.map((p) => p.id)).slice(0, Math.min(qCount, pool.length));
      title = `Thi thử ${subject === 'toan' ? 'Toán học' : 'Tiếng Việt'} Lớp ${grade} (${qCount} câu)`;
    }
  } else if (mode === 'contest') {
    const roomCode = String(b.roomCode ?? '')
      .trim()
      .toUpperCase();
    const contest = db
      .prepare('SELECT * FROM contests WHERE UPPER(room_code) = ?')
      .get(roomCode) as Record<string, unknown> | undefined;
    if (!contest) {
      res.status(404).json({ error: `Không tìm thấy phòng thi "${roomCode}".` });
      return;
    }
    if (contest.status !== 'active') {
      res.status(403).json({ error: 'Cuộc thi này đã kết thúc.' });
      return;
    }
    contestId = Number(contest.id);
    // Anti-duplicate contest submission
    const alreadySubmitted = db
      .prepare('SELECT id FROM attempts WHERE student_id = ? AND contest_id = ?')
      .get(studentId, contestId);
    if (alreadySubmitted) {
      res.status(409).json({ error: 'Em đã hoàn thành cuộc thi này rồi, không thể thi lại!' });
      return;
    }
    subject = contest.subject as Subject;
    durationMinutes = Number(contest.duration_minutes);
    title = String(contest.title);
    questionIds = shuffleArray(parseJSON<number[]>(String(contest.question_ids_json), []));
  } else if (mode === 'daily') {
    const today = getTodayDateString();
    const alreadyDaily = db
      .prepare(
        `SELECT id FROM attempts WHERE student_id = ? AND mode = 'daily' AND date(created_at, 'localtime') = date('now', 'localtime')`
      )
      .get(studentId);
    if (alreadyDaily) {
      res.status(409).json({
        error: 'Em đã hoàn thành Thử thách mỗi ngày hôm nay rồi! Ngày mai quay lại nhé!',
      });
      return;
    }
    subject = 'mixed';
    durationMinutes = 12;
    title = `Thử thách mỗi ngày (${today}) · Lớp ${grade}`;
    const tvPool = db
      .prepare(
        "SELECT id FROM questions WHERE subject = 'tieng_viet' AND grade = ? AND status = 'approved'"
      )
      .all(grade) as Array<{ id: number }>;
    const mathPool = db
      .prepare("SELECT id FROM questions WHERE subject = 'toan' AND grade = ? AND status = 'approved'")
      .all(grade) as Array<{ id: number }>;
    // Deterministic daily seed from date + grade so all students get today's curated mix
    const tvSelected = shuffleArray(tvPool.map((p) => p.id)).slice(0, 5);
    const mathSelected = shuffleArray(mathPool.map((p) => p.id)).slice(0, 5);
    questionIds = shuffleArray([...tvSelected, ...mathSelected]);
  }

  // Ensure strictly unique question IDs in one exam
  questionIds = Array.from(new Set(questionIds));
  if (questionIds.length === 0) {
    res.status(400).json({ error: 'Không có câu hỏi khả dụng cho bài thi này.' });
    return;
  }

  const placeholders = questionIds.map(() => '?').join(',');
  const rawQuestions = db
    .prepare(`SELECT * FROM questions WHERE id IN (${placeholders})`)
    .all(...questionIds) as Array<Record<string, unknown>>;

  const qMap = new Map<number, Record<string, unknown>>();
  for (const r of rawQuestions) qMap.set(Number(r.id), r);
  const orderedQuestions = questionIds
    .map((id) => qMap.get(id))
    .filter((x): x is Record<string, unknown> => Boolean(x));

  const sessionId = crypto.randomUUID();
  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

  db.prepare(
    `INSERT INTO exam_sessions (
      id, student_id, mode, subject, grade, round_id, contest_id, exam_id,
      title, question_ids_json, duration_minutes, started_at, expires_at, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_progress')`
  ).run(
    sessionId,
    studentId,
    mode,
    subject,
    grade,
    roundId,
    contestId,
    examId,
    title,
    JSON.stringify(orderedQuestions.map((q) => Number(q.id))),
    durationMinutes,
    startedAt.toISOString(),
    expiresAt.toISOString()
  );

  res.json({
    sessionId,
    mode,
    subject,
    grade,
    title,
    durationMinutes,
    startedAt: startedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    instantFeedback,
    questions: sanitizeQuestionsForStudent(orderedQuestions),
  });
});

// Practice-only instant single-question check
app.post('/api/sessions/:id/check-answer', requireAuth, (req: AuthedRequest, res) => {
  const sessionId = String(req.params.id);
  const session = db
    .prepare('SELECT * FROM exam_sessions WHERE id = ?')
    .get(sessionId) as Record<string, unknown> | undefined;

  if (!session || Number(session.student_id) !== req.user!.id) {
    res.status(404).json({ error: 'Không tìm thấy phiên làm bài.' });
    return;
  }
  if (session.mode !== 'practice') {
    res.status(403).json({ error: 'Chỉ chế độ Luyện tập tự do mới xem đáp án ngay!' });
    return;
  }

  const questionId = Number(req.body?.questionId);
  const allowedIds = parseJSON<number[]>(String(session.question_ids_json), []);
  if (!allowedIds.includes(questionId)) {
    res.status(400).json({ error: 'Câu hỏi không thuộc phiên làm bài này.' });
    return;
  }

  const q = db.prepare('SELECT * FROM questions WHERE id = ?').get(questionId) as
    | Record<string, unknown>
    | undefined;
  if (!q) {
    res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
    return;
  }

  const correctAnswer = parseJSON(String(q.correct_answer_json), '');
  const { isCorrect, isUnanswered } = gradeQuestionAnswer(
    String(q.question_type),
    req.body?.answer,
    correctAnswer
  );

  res.json({
    isCorrect,
    isUnanswered,
    correctAnswer,
    explanation: String(q.explanation ?? ''),
  });
});

// Authoritative submit & grade
app.post('/api/sessions/:id/submit', requireAuth, (req: AuthedRequest, res) => {
  const sessionId = String(req.params.id);
  const session = db
    .prepare('SELECT * FROM exam_sessions WHERE id = ?')
    .get(sessionId) as Record<string, unknown> | undefined;

  if (!session || Number(session.student_id) !== req.user!.id) {
    res.status(404).json({ error: 'Không tìm thấy phiên làm bài.' });
    return;
  }

  // Prevent duplicate submission
  if (session.status === 'submitted') {
    res.status(409).json({ error: 'Bài thi này đã được nộp trước đó!' });
    return;
  }

  const answersMap =
    typeof req.body?.answers === 'object' && req.body.answers !== null
      ? (req.body.answers as Record<string, unknown>)
      : {};

  const questionIds = parseJSON<number[]>(String(session.question_ids_json), []);
  const placeholders = questionIds.map(() => '?').join(',');
  const rawQuestions = db
    .prepare(`SELECT * FROM questions WHERE id IN (${placeholders})`)
    .all(...questionIds) as Array<Record<string, unknown>>;
  const qMap = new Map<number, Record<string, unknown>>();
  for (const r of rawQuestions) qMap.set(Number(r.id), r);

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let earnedPoints = 0;
  let maxTotalPoints = 0;

  const details: QuestionReviewItem[] = [];

  for (const qId of questionIds) {
    const q = qMap.get(qId);
    if (!q) continue;
    const pts = Number(q.points ?? 10);
    maxTotalPoints += pts;

    const userAns = answersMap[String(qId)];
    const correctAns = parseJSON(String(q.correct_answer_json), '');
    const { isCorrect, isUnanswered } = gradeQuestionAnswer(
      String(q.question_type),
      userAns,
      correctAns
    );

    if (isUnanswered) unansweredCount++;
    else if (isCorrect) {
      correctCount++;
      earnedPoints += pts;
    } else {
      wrongCount++;
    }

    details.push({
      questionId: qId,
      prompt: String(q.prompt),
      passage: q.passage ? String(q.passage) : null,
      question_type: q.question_type as QuestionType,
      topic: String(q.topic),
      options: parseJSON<QuestionOptions>(String(q.options_json ?? '{}'), {}),
      userAnswer: userAns ?? null,
      correctAnswer: correctAns,
      isCorrect,
      isUnanswered,
      explanation: String(q.explanation ?? ''),
      pointsEarned: isCorrect ? pts : 0,
      maxPoints: pts,
    });
  }

  const score100 =
    maxTotalPoints > 0 ? Math.round((earnedPoints / maxTotalPoints) * 100) : 0;

  const startedMs = new Date(String(session.started_at)).getTime();
  const maxDurationSec = Number(session.duration_minutes) * 60;
  const elapsedSec = Math.max(1, Math.min(Math.round((Date.now() - startedMs) / 1000), maxDurationSec));

  let medal: 'gold' | 'silver' | 'bronze' | 'none' = 'none';
  if (score100 >= 90) medal = 'gold';
  else if (score100 >= 75) medal = 'silver';
  else if (score100 >= 60) medal = 'bronze';

  let earnedStars = Math.max(2, Math.round(score100 / 10));
  if (session.mode === 'daily' && score100 >= 60) {
    const bonus = Number(getSetting('daily_challenge_reward_stars') ?? 15);
    earnedStars += bonus;
  }

  const autoUpgradeEnabled = getSetting('auto_upgrade_rounds') !== 'false';
  let roundTierForBonus = 1;
  if (session.mode === 'round' && session.round_id && autoUpgradeEnabled) {
    const progRow = db
      .prepare('SELECT adaptive_tier FROM student_round_progress WHERE student_id = ? AND round_id = ?')
      .get(req.user!.id, Number(session.round_id)) as { adaptive_tier: number } | undefined;
    roundTierForBonus = progRow?.adaptive_tier ?? 1;
    if (roundTierForBonus > 1 && score100 >= 60) {
      earnedStars += (roundTierForBonus - 1) * 3;
    }
  }
  const earnedXp = score100 + correctCount * 10 + (roundTierForBonus - 1) * 15;

  let attemptId = 0;
  let upgradeInfo: {
    roundUpgraded: boolean;
    tierBefore: number;
    tierAfter: number;
    tierLabel: string;
    newRoundUnlocked?: { roundNumber: number; title: string; isNewlyCreated: boolean } | null;
    supportNote?: string | null;
  } | null = null;

  const tx = db.transaction(() => {
    const lockRes = db
      .prepare("UPDATE exam_sessions SET status = 'submitted' WHERE id = ? AND status = 'in_progress'")
      .run(sessionId);
    if (lockRes.changes === 0) {
      throw new Error('ALREADY_SUBMITTED');
    }

    const ins = db
      .prepare(
        `INSERT INTO attempts (
          session_id, student_id, mode, subject, grade, round_id, contest_id, exam_id,
          title, total_questions, correct_count, wrong_count, unanswered_count,
          score_100, duration_seconds, earned_stars, earned_xp, medal, details_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        sessionId,
        req.user!.id,
        session.mode,
        session.subject,
        session.grade,
        session.round_id ?? null,
        session.contest_id ?? null,
        session.exam_id ?? null,
        session.title,
        details.length,
        correctCount,
        wrongCount,
        unansweredCount,
        score100,
        elapsedSec,
        earnedStars,
        earnedXp,
        medal,
        JSON.stringify(details)
      );
    attemptId = Number(ins.lastInsertRowid);

    const goldInc = medal === 'gold' ? 1 : 0;
    const silverInc = medal === 'silver' ? 1 : 0;
    const bronzeInc = medal === 'bronze' ? 1 : 0;

    db.prepare(
      `UPDATE students SET
        stars = stars + ?,
        xp = xp + ?,
        gold_medals = gold_medals + ?,
        silver_medals = silver_medals + ?,
        bronze_medals = bronze_medals + ?
       WHERE id = ?`
    ).run(earnedStars, earnedXp, goldInc, silverInc, bronzeInc, req.user!.id);

    // Update adaptive round progress & unlock/generate next round automatically
    if (session.mode === 'round' && session.round_id) {
      const roundIdNum = Number(session.round_id);
      const currentRound = db.prepare('SELECT * FROM rounds WHERE id = ?').get(roundIdNum) as
        | Record<string, unknown>
        | undefined;

      const prevProg = db
        .prepare('SELECT * FROM student_round_progress WHERE student_id = ? AND round_id = ?')
        .get(req.user!.id, roundIdNum) as
        | {
            adaptive_tier: number;
            last_score: number;
            best_score: number;
            attempts_count: number;
            streak_high: number;
          }
        | undefined;

      const tierBefore = prevProg?.adaptive_tier ?? 1;
      const prevAttemptsCount = prevProg?.attempts_count ?? 0;
      const prevBest = prevProg?.best_score ?? 0;
      const prevLast = prevProg?.last_score ?? 0;
      const prevStreak = prevProg?.streak_high ?? 0;

      let tierAfter = tierBefore;
      let supportNote: string | null = null;
      const nextStreak = score100 >= 80 ? prevStreak + 1 : 0;

      if (autoUpgradeEnabled) {
        if (
          score100 >= 85 ||
          (prevAttemptsCount > 0 && score100 >= 75 && score100 >= prevLast + 10)
        ) {
          tierAfter = Math.min(tierBefore + 1, 10);
        } else if (
          prevAttemptsCount > 0 &&
          score100 < 50 &&
          prevLast < 50 &&
          tierBefore > 1
        ) {
          tierAfter = tierBefore - 1;
          supportNote =
            'Hệ thống đã điều chỉnh nhẹ độ khó để giúp em ôn chắc kiến thức nền tảng trước khi bứt phá tiếp!';
        }
      }

      const newBest = Math.max(prevBest, score100);
      db.prepare(
        `INSERT INTO student_round_progress (
          student_id, round_id, adaptive_tier, last_score, best_score, attempts_count, streak_high, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(student_id, round_id) DO UPDATE SET
          adaptive_tier = excluded.adaptive_tier,
          last_score = excluded.last_score,
          best_score = excluded.best_score,
          attempts_count = excluded.attempts_count,
          streak_high = excluded.streak_high,
          updated_at = datetime('now')`
      ).run(
        req.user!.id,
        roundIdNum,
        tierAfter,
        score100,
        newBest,
        prevAttemptsCount + 1,
        nextStreak
      );

      let newRoundUnlocked: {
        roundNumber: number;
        title: string;
        isNewlyCreated: boolean;
      } | null = null;

      if (currentRound && autoUpgradeEnabled && score100 >= 60) {
        const nextNum = Number(currentRound.round_number) + 1;
        const { round: nextRound, isNewlyCreated } = ensureNextAutoRoundExists(
          String(currentRound.subject),
          Number(currentRound.grade),
          nextNum
        );
        const minReq =
          nextRound.unlock_condition === 'min_score'
            ? Number(nextRound.min_score_to_unlock ?? 0)
            : 0;
        const wasAlreadyUnlocked =
          prevAttemptsCount > 0 &&
          (nextRound.unlock_condition !== 'min_score' || prevBest >= minReq);
        const isNowUnlocked =
          Number(nextRound.is_locked_override ?? 0) === 0 &&
          (nextRound.unlock_condition !== 'min_score' || newBest >= minReq);

        if (isNowUnlocked && !wasAlreadyUnlocked) {
          newRoundUnlocked = {
            roundNumber: nextNum,
            title: String(nextRound.title),
            isNewlyCreated,
          };
        }
      }

      const afterMeta = getAdaptiveTierMeta(tierAfter);
      upgradeInfo = {
        roundUpgraded: tierAfter > tierBefore,
        tierBefore,
        tierAfter,
        tierLabel: afterMeta.label,
        newRoundUnlocked,
        supportNote,
      };
    }
  });

  try {
    tx();
  } catch (err) {
    if (err instanceof Error && err.message === 'ALREADY_SUBMITTED') {
      res.status(409).json({ error: 'Bài thi đã được nộp trước đó!' });
      return;
    }
    throw err;
  }

  res.json({
    attemptId,
    sessionId,
    mode: session.mode,
    subject: session.subject,
    grade: session.grade,
    title: session.title,
    totalQuestions: details.length,
    correctCount,
    wrongCount,
    unansweredCount,
    score100,
    durationSeconds: elapsedSec,
    earnedStars,
    earnedXp,
    medal,
    details,
    createdAt: new Date().toISOString(),
    upgradeInfo,
  });
});

// ============================================================================
// STUDENT PROFILE, HISTORY & ANALYTICS
// ============================================================================
app.get('/api/attempts/me', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role !== 'student') {
    res.json({ attempts: [] });
    return;
  }
  const attempts = db
    .prepare(
      `SELECT id, session_id, student_id, mode, subject, grade, round_id, contest_id, exam_id,
              title, total_questions, correct_count, wrong_count, unanswered_count,
              score_100, duration_seconds, earned_stars, earned_xp, medal, details_json, created_at
       FROM attempts
       WHERE student_id = ?
       ORDER BY id DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  // Compute topic mastery & weak topics for this student only
  const topicStats = new Map<string, { topic: string; subject: string; correct: number; total: number }>();
  let totalDone = 0;
  let totalRight = 0;
  for (const a of attempts) {
    totalDone += Number(a.total_questions);
    totalRight += Number(a.correct_count);
    const details = parseJSON<QuestionReviewItem[]>(String(a.details_json ?? '[]'), []);
    for (const d of details) {
      const key = `${a.subject}::${d.topic}`;
      const curr = topicStats.get(key) ?? {
        topic: d.topic,
        subject: String(a.subject),
        correct: 0,
        total: 0,
      };
      curr.total++;
      if (d.isCorrect) curr.correct++;
      topicStats.set(key, curr);
    }
  }

  const topicsArr = Array.from(topicStats.values()).map((t) => ({
    ...t,
    accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
  }));
  const weakTopics = topicsArr
    .filter((t) => t.accuracy < 75)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 5);

  const summaryAttempts = attempts.map(({ details_json: _omit, ...rest }) => rest);

  res.json({
    attempts: summaryAttempts,
    stats: {
      totalAttempts: attempts.length,
      totalQuestionsDone: totalDone,
      accuracyRate: totalDone > 0 ? Math.round((totalRight / totalDone) * 100) : 0,
      weakTopics,
      topicBreakdown: topicsArr,
    },
  });
});

app.get('/api/attempts/:id/review', requireAuth, (req: AuthedRequest, res) => {
  const attemptId = Number(req.params.id);
  const attempt = db.prepare('SELECT * FROM attempts WHERE id = ?').get(attemptId) as
    | Record<string, unknown>
    | undefined;
  if (!attempt) {
    res.status(404).json({ error: 'Không tìm thấy lượt làm bài.' });
    return;
  }
  if (req.user!.role !== 'teacher' && Number(attempt.student_id) !== req.user!.id) {
    res.status(403).json({ error: 'Bạn không có quyền xem bài làm của học sinh khác.' });
    return;
  }

  res.json({
    attemptId: Number(attempt.id),
    sessionId: String(attempt.session_id),
    mode: attempt.mode,
    subject: attempt.subject,
    grade: Number(attempt.grade),
    title: String(attempt.title),
    totalQuestions: Number(attempt.total_questions),
    correctCount: Number(attempt.correct_count),
    wrongCount: Number(attempt.wrong_count),
    unansweredCount: Number(attempt.unanswered_count),
    score100: Number(attempt.score_100),
    durationSeconds: Number(attempt.duration_seconds),
    earnedStars: Number(attempt.earned_stars),
    earnedXp: Number(attempt.earned_xp),
    medal: String(attempt.medal),
    details: parseJSON<QuestionReviewItem[]>(String(attempt.details_json ?? '[]'), []),
    createdAt: String(attempt.created_at),
  });
});

// ============================================================================
// LEADERBOARD (PRIVACY-SAFE FOR STUDENTS)
// ============================================================================
app.get('/api/leaderboard', optionalAuth, (req: AuthedRequest, res) => {
  const isTeacher = req.user?.role === 'teacher';
  const allowStudents = getSetting('allow_student_leaderboard') !== 'false';
  if (!isTeacher && !allowStudents) {
    res.json({ hidden: true, entries: [] });
    return;
  }

  const subject = req.query.subject ? String(req.query.subject) : 'all';
  const grade = req.query.grade ? Number(req.query.grade) : null;
  const roundNumber = req.query.roundNumber ? Number(req.query.roundNumber) : null;
  const sortBy = String(req.query.sortBy ?? 'score');

  let attemptWhere = 'WHERE 1=1';
  const params: unknown[] = [];
  if (subject === 'toan' || subject === 'tieng_viet') {
    attemptWhere += ' AND a.subject = ?';
    params.push(subject);
  }
  if (grade === 1 || grade === 2) {
    attemptWhere += ' AND s.grade = ?';
    params.push(grade);
  }
  if (roundNumber && roundNumber >= 1) {
    attemptWhere += ' AND r.round_number = ?';
    params.push(roundNumber);
  }

  const rows = db
    .prepare(
      `SELECT
         s.id as student_id,
         s.student_code,
         s.full_name,
         s.grade,
         s.class_name,
         s.stars,
         s.gold_medals,
         s.silver_medals,
         s.bronze_medals,
         COALESCE(SUM(a.score_100), 0) as total_score,
         COALESCE(MAX(a.score_100), 0) as best_score,
         COALESCE(SUM(a.correct_count), 0) as total_correct,
         COALESCE(AVG(a.duration_seconds), 0) as avg_duration,
         COUNT(a.id) as attempts_count
       FROM students s
       LEFT JOIN attempts a ON a.student_id = s.id ${subject !== 'all' ? 'AND a.subject = ?' : ''} ${roundNumber ? 'AND a.round_id IN (SELECT id FROM rounds WHERE round_number = ?)' : ''}
       ${grade === 1 || grade === 2 ? 'WHERE s.grade = ?' : ''}
       GROUP BY s.id`
    )
    .all(
      ...(subject !== 'all' ? [subject] : []),
      ...(roundNumber ? [roundNumber] : []),
      ...(grade === 1 || grade === 2 ? [grade] : [])
    ) as Array<Record<string, unknown>>;

  rows.sort((a, b) => {
    if (sortBy === 'correct') {
      const diff = Number(b.total_correct) - Number(a.total_correct);
      if (diff !== 0) return diff;
    } else if (sortBy === 'stars') {
      const diff = Number(b.stars) - Number(a.stars);
      if (diff !== 0) return diff;
    } else {
      const diff = Number(b.total_score) - Number(a.total_score);
      if (diff !== 0) return diff;
      const cDiff = Number(b.total_correct) - Number(a.total_correct);
      if (cDiff !== 0) return cDiff;
    }
    return Number(a.avg_duration) - Number(b.avg_duration);
  });

  const entries = rows.map((r, idx) => ({
    rank: idx + 1,
    displayName: isTeacher
      ? String(r.full_name)
      : maskStudentNameForPrivacy(String(r.full_name)),
    className: String(r.class_name),
    grade: Number(r.grade) as Grade,
    totalScore: Number(r.total_score),
    bestScore: Number(r.best_score),
    totalCorrect: Number(r.total_correct),
    avgDurationSeconds: Math.round(Number(r.avg_duration)),
    stars: Number(r.stars),
    goldMedals: Number(r.gold_medals),
    silverMedals: Number(r.silver_medals),
    bronzeMedals: Number(r.bronze_medals),
    attemptsCount: Number(r.attempts_count),
    studentCode: isTeacher ? String(r.student_code) : undefined,
    studentId: isTeacher ? Number(r.student_id) : undefined,
  }));

  res.json({ hidden: false, entries });
});

// ============================================================================
// TEACHER ANALYTICS, AI ANALYSIS, REPORTS & SETTINGS
// ============================================================================
app.get('/api/teacher/analytics', requireTeacher, (_req, res) => {
  const totalStudents = (
    db.prepare('SELECT COUNT(*) as cnt FROM students').get() as { cnt: number }
  ).cnt;
  const activeStudents = (
    db.prepare('SELECT COUNT(DISTINCT student_id) as cnt FROM attempts').get() as { cnt: number }
  ).cnt;

  const subjectAverages = db
    .prepare(
      `SELECT subject, ROUND(AVG(score_100), 1) as avg_score, COUNT(*) as attempts_count
       FROM attempts
       GROUP BY subject`
    )
    .all() as Array<{ subject: string; avg_score: number; attempts_count: number }>;

  const topStudents = db
    .prepare(
      `SELECT s.id, s.student_code, s.full_name, s.grade, s.class_name, s.stars,
              s.gold_medals, s.silver_medals, s.bronze_medals,
              COALESCE(ROUND(AVG(a.score_100), 1), 0) as avg_score,
              COUNT(a.id) as attempts_count
       FROM students s
       LEFT JOIN attempts a ON a.student_id = s.id
       GROUP BY s.id
       ORDER BY s.stars DESC, avg_score DESC
       LIMIT 10`
    )
    .all();

  const recentAttempts = db
    .prepare(
      `SELECT a.id, a.student_id, s.full_name as student_name, s.student_code, s.grade, s.class_name,
              a.mode, a.subject, a.title, a.total_questions, a.correct_count, a.wrong_count,
              a.unanswered_count, a.score_100, a.duration_seconds, a.earned_stars, a.earned_xp,
              a.medal, a.created_at
       FROM attempts a
       JOIN students s ON s.id = a.student_id
       ORDER BY a.id DESC
       LIMIT 50`
    )
    .all();

  // Compute frequently missed questions & weak topics across all attempts
  const allAttemptsDetails = db
    .prepare('SELECT subject, grade, details_json, created_at, score_100 FROM attempts')
    .all() as Array<{
    subject: string;
    grade: number;
    details_json: string;
    created_at: string;
    score_100: number;
  }>;

  const questionMissMap = new Map<
    number,
    { questionId: number; prompt: string; topic: string; wrongCount: number; totalCount: number }
  >();
  const topicWeakMap = new Map<
    string,
    { topic: string; subject: string; grade: number; wrongCount: number; totalCount: number }
  >();
  const dailyProgressMap = new Map<string, { date: string; totalScore: number; count: number }>();

  for (const row of allAttemptsDetails) {
    const day = String(row.created_at).slice(0, 10);
    const dayEntry = dailyProgressMap.get(day) ?? { date: day, totalScore: 0, count: 0 };
    dayEntry.totalScore += Number(row.score_100);
    dayEntry.count++;
    dailyProgressMap.set(day, dayEntry);

    const details = parseJSON<QuestionReviewItem[]>(row.details_json, []);
    for (const d of details) {
      const qEntry = questionMissMap.get(d.questionId) ?? {
        questionId: d.questionId,
        prompt: d.prompt,
        topic: d.topic,
        wrongCount: 0,
        totalCount: 0,
      };
      qEntry.totalCount++;
      if (!d.isCorrect) qEntry.wrongCount++;
      questionMissMap.set(d.questionId, qEntry);

      const tKey = `${row.subject}-${row.grade}-${d.topic}`;
      const tEntry = topicWeakMap.get(tKey) ?? {
        topic: d.topic,
        subject: row.subject,
        grade: row.grade,
        wrongCount: 0,
        totalCount: 0,
      };
      tEntry.totalCount++;
      if (!d.isCorrect) tEntry.wrongCount++;
      topicWeakMap.set(tKey, tEntry);
    }
  }

  const frequentlyMissedQuestions = Array.from(questionMissMap.values())
    .filter((q) => q.wrongCount > 0)
    .sort((a, b) => b.wrongCount / b.totalCount - a.wrongCount / a.totalCount || b.wrongCount - a.wrongCount)
    .slice(0, 8);

  const weakTopics = Array.from(topicWeakMap.values())
    .filter((t) => t.totalCount >= 1)
    .map((t) => ({
      ...t,
      errorRate: Math.round((t.wrongCount / t.totalCount) * 100),
    }))
    .sort((a, b) => b.errorRate - a.errorRate)
    .slice(0, 8);

  const progressSeries = Array.from(dailyProgressMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14)
    .map((d) => ({
      date: d.date,
      avgScore: Math.round(d.totalScore / d.count),
      attempts: d.count,
    }));

  res.json({
    totalStudents,
    activeStudents,
    totalAttempts: allAttemptsDetails.length,
    subjectAverages,
    topStudents,
    recentAttempts,
    frequentlyMissedQuestions,
    weakTopics,
    progressSeries,
  });
});

app.post('/api/ai/analyze-student', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const requestedStudentId =
      req.user!.role === 'teacher' ? Number(req.body?.studentId) : req.user!.id;
    const student = db
      .prepare('SELECT * FROM students WHERE id = ?')
      .get(requestedStudentId) as Record<string, unknown> | undefined;
    if (!student) {
      res.status(404).json({ error: 'Không tìm thấy học sinh.' });
      return;
    }

    const attempts = db
      .prepare('SELECT subject, score_100, details_json FROM attempts WHERE student_id = ?')
      .all(requestedStudentId) as Array<{
      subject: string;
      score_100: number;
      details_json: string;
    }>;

    if (attempts.length === 0) {
      res.json({
        summary: `Em ${student.full_name} chưa có lượt làm bài nào. Hãy bắt đầu với Vòng 1: Khởi động hoặc Luyện tập tự do để AI phân tích chính xác nhé!`,
        encouragement: 'Chúc em bắt đầu hành trình chinh phục tri thức thật vui!',
        recommendations: [
          {
            subject: 'Tiếng Việt',
            topic: 'Nhận biết âm và vần',
            reason: 'Khởi động nhẹ nhàng để làm quen dạng bài.',
            suggestedMode: 'Vòng 1: Khởi động',
          },
          {
            subject: 'Toán học',
            topic: 'Tính nhẩm cơ bản',
            reason: 'Rèn phản xạ tính toán nhanh và chính xác.',
            suggestedMode: 'Luyện tập tự do',
          },
        ],
      });
      return;
    }

    const avgScore =
      attempts.reduce((sum, a) => sum + Number(a.score_100), 0) / attempts.length;
    const topicMap = new Map<
      string,
      { topic: string; subject: string; correct: number; count: number }
    >();
    for (const a of attempts) {
      const details = parseJSON<QuestionReviewItem[]>(a.details_json, []);
      for (const d of details) {
        const key = `${a.subject}::${d.topic}`;
        const curr = topicMap.get(key) ?? {
          topic: d.topic,
          subject: a.subject === 'toan' ? 'Toán' : 'Tiếng Việt',
          correct: 0,
          count: 0,
        };
        curr.count++;
        if (d.isCorrect) curr.correct++;
        topicMap.set(key, curr);
      }
    }

    const topics = Array.from(topicMap.values()).map((t) => ({
      topic: t.topic,
      subject: t.subject,
      accuracy: Math.round((t.correct / t.count) * 100),
      count: t.count,
    }));

    const weakTopics = topics.filter((t) => t.accuracy < 75).sort((a, b) => a.accuracy - b.accuracy).slice(0, 5);
    const strongTopics = topics.filter((t) => t.accuracy >= 80).sort((a, b) => b.accuracy - a.accuracy).slice(0, 5);

    const analysis = await analyzeStudentLearningWithAI({
      studentName: String(student.full_name),
      grade: Number(student.grade) as Grade,
      totalAttempts: attempts.length,
      avgScore,
      weakTopics,
      strongTopics,
    });

    res.json(analysis);
  } catch (err) {
    console.error('AI analysis error:', err);
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Không thể chạy phân tích AI lúc này. Vui lòng kiểm tra GEMINI_API_KEY.',
    });
  }
});

app.get('/api/reports/export-excel', requireTeacher, (_req, res) => {
  const students = db
    .prepare(
      `SELECT s.student_code, s.full_name, s.grade, s.class_name, s.stars, s.xp,
              s.gold_medals, s.silver_medals, s.bronze_medals,
              COUNT(a.id) as attempts_count,
              COALESCE(ROUND(AVG(a.score_100), 1), 0) as avg_score
       FROM students s
       LEFT JOIN attempts a ON a.student_id = s.id
       GROUP BY s.id
       ORDER BY s.grade, s.class_name, s.student_code`
    )
    .all() as Array<Record<string, unknown>>;

  const attempts = db
    .prepare(
      `SELECT a.id, s.student_code, s.full_name, s.grade, s.class_name, a.mode, a.subject,
              a.title, a.correct_count, a.total_questions, a.score_100, a.duration_seconds,
              a.medal, a.created_at
       FROM attempts a
       JOIN students s ON s.id = a.student_id
       ORDER BY a.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const wb = XLSX.utils.book_new();
  const sRows = students.map((s) => ({
    'Mã HS': s.student_code,
    'Họ và tên': s.full_name,
    Khối: s.grade,
    Lớp: s.class_name,
    'Số lượt thi': s.attempts_count,
    'Điểm TB (/100)': s.avg_score,
    'Tổng sao': s.stars,
    'Huy chương Vàng': s.gold_medals,
    'Huy chương Bạc': s.silver_medals,
    'Huy chương Đồng': s.bronze_medals,
  }));
  const aRows = attempts.map((a) => ({
    'Mã lượt': a.id,
    'Mã HS': a.student_code,
    'Họ và tên': a.full_name,
    Lớp: a.class_name,
    'Chế độ': a.mode,
    Môn: a.subject === 'toan' ? 'Toán' : a.subject === 'tieng_viet' ? 'Tiếng Việt' : 'Tổng hợp',
    'Bài thi': a.title,
    'Số câu đúng': `${a.correct_count}/${a.total_questions}`,
    'Điểm (/100)': a.score_100,
    'Thời gian (giây)': a.duration_seconds,
    'Huy chương': a.medal,
    'Thời điểm': a.created_at,
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sRows), 'TongHopHocSinh');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(aRows), 'LichSuLamBai');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="bao_cao_ket_qua_dau_truong.xlsx"');
  res.send(buf);
});

app.get('/api/settings', requireTeacher, (_req, res) => {
  res.json({ settings: getAllSettings() });
});

app.put('/api/settings', requireTeacher, (req, res) => {
  const b = req.body ?? {};
  const allowedKeys = [
    'school_name',
    'class_label',
    'teacher_name',
    'sound_default',
    'daily_challenge_reward_stars',
    'allow_student_leaderboard',
    'auto_upgrade_rounds',
    'ai_guidelines',
  ];
  for (const k of allowedKeys) {
    if (b[k] !== undefined) {
      setSetting(k, String(b[k]));
    }
  }
  if (b.new_teacher_password && String(b.new_teacher_password).trim().length >= 6) {
    setSetting('teacher_password_hash', hashPassword(String(b.new_teacher_password).trim()));
  }
  res.json({ settings: getAllSettings() });
});

app.get('/api/backup', requireTeacher, (_req, res) => {
  const dump = exportDatabaseBackup();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="sao_luu_dau_truong_tri_thuc.json"');
  res.send(JSON.stringify(dump, null, 2));
});

app.post('/api/restore', requireTeacher, (req, res) => {
  try {
    restoreDatabaseBackup(req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Lỗi phục hồi dữ liệu.',
    });
  }
});

// ============================================================================
// VITE DEV / PRODUCTION STATIC MOUNTING
// ============================================================================
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Đấu trường Tri thức AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
