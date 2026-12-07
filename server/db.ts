import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { buildAllSeedQuestions } from './seedQuestions';
import type { Grade, Subject } from '../src/types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'arena.db');
export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_code TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      grade INTEGER NOT NULL CHECK (grade IN (1, 2)),
      class_name TEXT NOT NULL,
      pin_hash TEXT DEFAULT '',
      avatar_id TEXT NOT NULL DEFAULT 'owl',
      stars INTEGER NOT NULL DEFAULT 0,
      xp INTEGER NOT NULL DEFAULT 0,
      gold_medals INTEGER NOT NULL DEFAULT 0,
      silver_medals INTEGER NOT NULL DEFAULT 0,
      bronze_medals INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject TEXT NOT NULL CHECK (subject IN ('tieng_viet', 'toan')),
      grade INTEGER NOT NULL CHECK (grade IN (1, 2)),
      topic TEXT NOT NULL,
      lesson TEXT NOT NULL DEFAULT '',
      difficulty TEXT NOT NULL CHECK (difficulty IN ('nhan_biet', 'thong_hieu', 'van_dung')),
      question_type TEXT NOT NULL,
      prompt TEXT NOT NULL,
      passage TEXT,
      image_svg TEXT,
      audio_text TEXT,
      options_json TEXT NOT NULL DEFAULT '{}',
      correct_answer_json TEXT NOT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      points INTEGER NOT NULL DEFAULT 10,
      status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'pending_ai')),
      source TEXT NOT NULL DEFAULT 'seed',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject TEXT NOT NULL CHECK (subject IN ('tieng_viet', 'toan')),
      grade INTEGER NOT NULL CHECK (grade IN (1, 2)),
      round_number INTEGER NOT NULL CHECK (round_number >= 1),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL,
      difficulty_profile TEXT NOT NULL,
      unlock_condition TEXT NOT NULL DEFAULT 'open' CHECK (unlock_condition IN ('open', 'prev_completed', 'min_score')),
      min_score_to_unlock INTEGER NOT NULL DEFAULT 0,
      is_locked_override INTEGER NOT NULL DEFAULT 0,
      UNIQUE(subject, grade, round_number)
    );

    CREATE TABLE IF NOT EXISTS student_round_progress (
      student_id INTEGER NOT NULL,
      round_id INTEGER NOT NULL,
      adaptive_tier INTEGER NOT NULL DEFAULT 1,
      last_score INTEGER NOT NULL DEFAULT 0,
      best_score INTEGER NOT NULL DEFAULT 0,
      attempts_count INTEGER NOT NULL DEFAULT 0,
      streak_high INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (student_id, round_id),
      FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY(round_id) REFERENCES rounds(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subject TEXT NOT NULL CHECK (subject IN ('tieng_viet', 'toan')),
      grade INTEGER NOT NULL CHECK (grade IN (1, 2)),
      mode TEXT NOT NULL CHECK (mode IN ('practice', 'mock', 'assigned')),
      question_ids_json TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 15,
      variant_code TEXT NOT NULL DEFAULT 'MĐ-01',
      assigned_class TEXT NOT NULL DEFAULT 'Tất cả',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subject TEXT NOT NULL CHECK (subject IN ('tieng_viet', 'toan')),
      grade INTEGER NOT NULL CHECK (grade IN (1, 2)),
      question_ids_json TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 15,
      show_live_leaderboard INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS exam_sessions (
      id TEXT PRIMARY KEY,
      student_id INTEGER NOT NULL,
      mode TEXT NOT NULL CHECK (mode IN ('practice', 'round', 'mock', 'contest', 'daily')),
      subject TEXT NOT NULL,
      grade INTEGER NOT NULL,
      round_id INTEGER,
      contest_id INTEGER,
      exam_id INTEGER,
      title TEXT NOT NULL,
      question_ids_json TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      started_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted')),
      FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT UNIQUE NOT NULL,
      student_id INTEGER NOT NULL,
      mode TEXT NOT NULL,
      subject TEXT NOT NULL,
      grade INTEGER NOT NULL,
      round_id INTEGER,
      contest_id INTEGER,
      exam_id INTEGER,
      title TEXT NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      wrong_count INTEGER NOT NULL,
      unanswered_count INTEGER NOT NULL,
      score_100 INTEGER NOT NULL,
      duration_seconds INTEGER NOT NULL,
      earned_stars INTEGER NOT NULL,
      earned_xp INTEGER NOT NULL,
      medal TEXT NOT NULL CHECK (medal IN ('gold', 'silver', 'bronze', 'none')),
      details_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_questions_sub_grade ON questions(subject, grade, status);
    CREATE INDEX IF NOT EXISTS idx_attempts_student ON attempts(student_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_attempts_contest ON attempts(contest_id);
  `);

  migrateRoundsTableConstraint();
  seedDefaultSettings();
  seedDefaultStudents();
  seedDefaultRounds();
  seedQuestionBankIfEmpty();
}

function migrateRoundsTableConstraint(): void {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'rounds'")
    .get() as { sql?: string } | undefined;
  if (!row?.sql || !row.sql.includes('BETWEEN 1 AND 6')) return;

  db.pragma('foreign_keys = OFF');
  const tx = db.transaction(() => {
    db.exec(`
      CREATE TABLE rounds_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject TEXT NOT NULL CHECK (subject IN ('tieng_viet', 'toan')),
        grade INTEGER NOT NULL CHECK (grade IN (1, 2)),
        round_number INTEGER NOT NULL CHECK (round_number >= 1),
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        question_count INTEGER NOT NULL,
        duration_minutes INTEGER NOT NULL,
        difficulty_profile TEXT NOT NULL,
        unlock_condition TEXT NOT NULL DEFAULT 'open' CHECK (unlock_condition IN ('open', 'prev_completed', 'min_score')),
        min_score_to_unlock INTEGER NOT NULL DEFAULT 0,
        is_locked_override INTEGER NOT NULL DEFAULT 0,
        UNIQUE(subject, grade, round_number)
      );
      INSERT INTO rounds_new (
        id, subject, grade, round_number, title, description,
        question_count, duration_minutes, difficulty_profile,
        unlock_condition, min_score_to_unlock, is_locked_override
      )
      SELECT
        id, subject, grade, round_number, title, description,
        question_count, duration_minutes, difficulty_profile,
        unlock_condition, min_score_to_unlock, is_locked_override
      FROM rounds;
      DROP TABLE rounds;
      ALTER TABLE rounds_new RENAME TO rounds;
    `);
  });
  try {
    tx();
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

function seedDefaultSettings(): void {
  const defaults: Record<string, string> = {
    school_name: 'Trường Tiểu học Phạm Phi Hùng',
    class_label: 'Lớp 1/2',
    teacher_name: 'Giáo viên chủ nhiệm lớp 1/2',
    teacher_username: 'giaovien',
    sound_default: 'true',
    daily_challenge_reward_stars: '15',
    allow_student_leaderboard: 'true',
    auto_upgrade_rounds: 'true',
    ai_guidelines:
      'Bám sát Chương trình Giáo dục phổ thông 2018 môn Tiếng Việt và Toán lớp 1, lớp 2. Không đưa kiến thức vượt chương trình.',
  };

  const stmt = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaults)) {
    stmt.run(k, v);
  }
}

function seedDefaultStudents(): void {
  const row = db.prepare('SELECT COUNT(*) as cnt FROM students').get() as { cnt: number };
  if (row.cnt > 0) return;

  const initialStudents: Array<{
    code: string;
    name: string;
    grade: Grade;
    className: string;
    avatar: string;
    stars: number;
    xp: number;
    gold: number;
    silver: number;
    bronze: number;
  }> = [
    { code: 'HS101', name: 'Nguyễn Minh Anh', grade: 1, className: '1/2', avatar: 'owl', stars: 45, xp: 420, gold: 2, silver: 1, bronze: 0 },
    { code: 'HS102', name: 'Trần Bảo Nam', grade: 1, className: '1/2', avatar: 'fox', stars: 38, xp: 360, gold: 1, silver: 2, bronze: 1 },
    { code: 'HS103', name: 'Lê Ngọc Hân', grade: 1, className: '1/2', avatar: 'bunny', stars: 32, xp: 310, gold: 1, silver: 1, bronze: 1 },
    { code: 'HS104', name: 'Phạm Gia Huy', grade: 1, className: '1/2', avatar: 'bear', stars: 26, xp: 250, gold: 0, silver: 2, bronze: 1 },
    { code: 'HS201', name: 'Võ Khánh Vy', grade: 2, className: '2/1', avatar: 'owl', stars: 52, xp: 490, gold: 3, silver: 0, bronze: 1 },
    { code: 'HS202', name: 'Đặng Hoàng Phúc', grade: 2, className: '2/1', avatar: 'fox', stars: 40, xp: 390, gold: 1, silver: 2, bronze: 0 },
    { code: 'HS203', name: 'Bùi Thảo Nhi', grade: 2, className: '2/1', avatar: 'bunny', stars: 34, xp: 330, gold: 1, silver: 1, bronze: 2 },
    { code: 'HS204', name: 'Hoàng Tuấn Kiệt', grade: 2, className: '2/1', avatar: 'bear', stars: 28, xp: 260, gold: 0, silver: 1, bronze: 2 },
  ];

  const insert = db.prepare(`
    INSERT INTO students (student_code, full_name, grade, class_name, avatar_id, stars, xp, gold_medals, silver_medals, bronze_medals)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    for (const s of initialStudents) {
      insert.run(s.code, s.name, s.grade, s.className, s.avatar, s.stars, s.xp, s.gold, s.silver, s.bronze);
    }
  });
  tx();
}

function seedDefaultRounds(): void {
  const row = db.prepare('SELECT COUNT(*) as cnt FROM rounds').get() as { cnt: number };
  if (row.cnt > 0) return;

  const roundTemplates = [
    {
      num: 1,
      title: 'Vòng 1: KHỞI ĐỘNG',
      desc: 'Kiểm tra kiến thức cơ bản, làm quen nhẹ nhàng.',
      qCount: 10,
      mins: 10,
      diff: 'nhan_biet',
      unlock: 'open',
      minScore: 0,
    },
    {
      num: 2,
      title: 'Vòng 2: VƯỢT CHƯỚNG NGẠI VẬT',
      desc: 'Mức độ dễ và trung bình, có câu hỏi hình ảnh và điền đáp án.',
      qCount: 15,
      mins: 15,
      diff: 'nhan_biet,thong_hieu',
      unlock: 'prev_completed',
      minScore: 0,
    },
    {
      num: 3,
      title: 'Vòng 3: TĂNG TỐC',
      desc: 'Mức độ trung bình, rèn tính nhanh, tìm từ và tìm quy luật.',
      qCount: 20,
      mins: 20,
      diff: 'thong_hieu',
      unlock: 'prev_completed',
      minScore: 0,
    },
    {
      num: 4,
      title: 'Vòng 4: CHINH PHỤC',
      desc: 'Trung bình và nâng cao, kết hợp nhiều dạng bài đa dạng.',
      qCount: 25,
      mins: 25,
      diff: 'thong_hieu,van_dung',
      unlock: 'prev_completed',
      minScore: 50,
    },
    {
      num: 5,
      title: 'Vòng 5: VỀ ĐÍCH',
      desc: 'Mức độ nâng cao với câu hỏi tư duy và vận dụng thực tế.',
      qCount: 30,
      mins: 30,
      diff: 'van_dung',
      unlock: 'prev_completed',
      minScore: 50,
    },
    {
      num: 6,
      title: 'Vòng 6: TRẠNG NGUYÊN NHÍ',
      desc: 'Đề thi tổng hợp đánh giá toàn diện kiến thức và vận dụng.',
      qCount: 30,
      mins: 30,
      diff: 'mixed',
      unlock: 'prev_completed',
      minScore: 60,
    },
  ];

  const insert = db.prepare(`
    INSERT INTO rounds (
      subject, grade, round_number, title, description,
      question_count, duration_minutes, difficulty_profile,
      unlock_condition, min_score_to_unlock, is_locked_override
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);

  const subjects: Subject[] = ['tieng_viet', 'toan'];
  const grades: Grade[] = [1, 2];

  const tx = db.transaction(() => {
    for (const sub of subjects) {
      for (const gr of grades) {
        for (const r of roundTemplates) {
          insert.run(sub, gr, r.num, r.title, r.desc, r.qCount, r.mins, r.diff, r.unlock, r.minScore);
        }
      }
    }
  });
  tx();
}

function seedQuestionBankIfEmpty(): void {
  const row = db.prepare('SELECT COUNT(*) as cnt FROM questions').get() as { cnt: number };
  if (row.cnt >= 800) return;

  const allQuestions = buildAllSeedQuestions();
  const insert = db.prepare(`
    INSERT INTO questions (
      subject, grade, topic, lesson, difficulty, question_type,
      prompt, passage, image_svg, audio_text, options_json,
      correct_answer_json, explanation, points, status, source
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    if (row.cnt > 0) {
      db.prepare("DELETE FROM questions WHERE source = 'seed'").run();
    }
    for (const q of allQuestions) {
      insert.run(
        q.subject,
        q.grade,
        q.topic,
        q.lesson,
        q.difficulty,
        q.question_type,
        q.prompt,
        q.passage ?? null,
        q.image_svg ?? null,
        q.audio_text ?? null,
        JSON.stringify(q.options ?? {}),
        JSON.stringify(q.correct_answer),
        q.explanation,
        q.points,
        q.status,
        q.source
      );
    }
  });
  tx();
}

export function getSetting(key: string): string | null {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

export function setSetting(key: string, value: string): void {
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value);
}

export function getAllSettings(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
  const result: Record<string, string> = {};
  for (const r of rows) {
    if (r.key === 'teacher_password_hash') continue;
    result[r.key] = r.value;
  }
  return result;
}

export function exportDatabaseBackup() {
  const settings = db.prepare('SELECT key, value FROM settings').all();
  const students = db.prepare('SELECT * FROM students').all();
  const questions = db.prepare('SELECT * FROM questions').all();
  const rounds = db.prepare('SELECT * FROM rounds').all();
  const exams = db.prepare('SELECT * FROM exams').all();
  const contests = db.prepare('SELECT * FROM contests').all();
  const attempts = db.prepare('SELECT * FROM attempts').all();
  const studentRoundProgress = db.prepare('SELECT * FROM student_round_progress').all();
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    data: { settings, students, questions, rounds, exams, contests, attempts, studentRoundProgress },
  };
}

export function restoreDatabaseBackup(payload: {
  data: {
    settings?: Array<{ key: string; value: string }>;
    students?: Array<Record<string, unknown>>;
    questions?: Array<Record<string, unknown>>;
    rounds?: Array<Record<string, unknown>>;
    exams?: Array<Record<string, unknown>>;
    contests?: Array<Record<string, unknown>>;
    attempts?: Array<Record<string, unknown>>;
    studentRoundProgress?: Array<Record<string, unknown>>;
  };
}): void {
  const d = payload.data;
  if (!d || !Array.isArray(d.students) || !Array.isArray(d.questions)) {
    throw new Error('Tệp sao lưu không đúng định dạng.');
  }

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM student_round_progress').run();
    db.prepare('DELETE FROM exam_sessions').run();
    db.prepare('DELETE FROM attempts').run();
    db.prepare('DELETE FROM contests').run();
    db.prepare('DELETE FROM exams').run();
    db.prepare('DELETE FROM rounds').run();
    db.prepare('DELETE FROM questions').run();
    db.prepare('DELETE FROM students').run();
    if (Array.isArray(d.settings)) {
      const upsertSetting = db.prepare(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
      );
      for (const s of d.settings) {
        if (s.key && typeof s.value === 'string' && s.key !== 'teacher_password_hash') {
          upsertSetting.run(s.key, s.value);
        }
      }
    }

    const insStudent = db.prepare(`
      INSERT INTO students (id, student_code, full_name, grade, class_name, pin_hash, avatar_id, stars, xp, gold_medals, silver_medals, bronze_medals, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of d.students!) {
      insStudent.run(
        s.id,
        s.student_code,
        s.full_name,
        s.grade,
        s.class_name,
        s.pin_hash ?? '',
        s.avatar_id ?? 'owl',
        s.stars ?? 0,
        s.xp ?? 0,
        s.gold_medals ?? 0,
        s.silver_medals ?? 0,
        s.bronze_medals ?? 0,
        s.created_at ?? new Date().toISOString()
      );
    }

    const insQuestion = db.prepare(`
      INSERT INTO questions (id, subject, grade, topic, lesson, difficulty, question_type, prompt, passage, image_svg, audio_text, options_json, correct_answer_json, explanation, points, status, source, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const q of d.questions!) {
      insQuestion.run(
        q.id,
        q.subject,
        q.grade,
        q.topic,
        q.lesson ?? '',
        q.difficulty,
        q.question_type,
        q.prompt,
        q.passage ?? null,
        q.image_svg ?? null,
        q.audio_text ?? null,
        q.options_json ?? '{}',
        q.correct_answer_json,
        q.explanation ?? '',
        q.points ?? 10,
        q.status ?? 'approved',
        q.source ?? 'seed',
        q.created_at ?? new Date().toISOString()
      );
    }

    if (Array.isArray(d.rounds)) {
      const insRound = db.prepare(`
        INSERT INTO rounds (id, subject, grade, round_number, title, description, question_count, duration_minutes, difficulty_profile, unlock_condition, min_score_to_unlock, is_locked_override)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const r of d.rounds) {
        insRound.run(
          r.id,
          r.subject,
          r.grade,
          r.round_number,
          r.title,
          r.description,
          r.question_count,
          r.duration_minutes,
          r.difficulty_profile,
          r.unlock_condition,
          r.min_score_to_unlock ?? 0,
          r.is_locked_override ?? 0
        );
      }
    }

    if (Array.isArray(d.exams)) {
      const insExam = db.prepare(`
        INSERT INTO exams (id, title, subject, grade, mode, question_ids_json, duration_minutes, variant_code, assigned_class, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const e of d.exams) {
        insExam.run(
          e.id,
          e.title,
          e.subject,
          e.grade,
          e.mode,
          e.question_ids_json,
          e.duration_minutes,
          e.variant_code ?? 'MĐ-01',
          e.assigned_class ?? 'Tất cả',
          e.created_at ?? new Date().toISOString()
        );
      }
    }

    if (Array.isArray(d.contests)) {
      const insContest = db.prepare(`
        INSERT INTO contests (id, room_code, title, subject, grade, question_ids_json, duration_minutes, show_live_leaderboard, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const c of d.contests) {
        insContest.run(
          c.id,
          c.room_code,
          c.title,
          c.subject,
          c.grade,
          c.question_ids_json,
          c.duration_minutes,
          c.show_live_leaderboard ?? 1,
          c.status ?? 'active',
          c.created_at ?? new Date().toISOString()
        );
      }
    }

    if (Array.isArray(d.attempts)) {
      const insAttempt = db.prepare(`
        INSERT INTO attempts (id, session_id, student_id, mode, subject, grade, round_id, contest_id, exam_id, title, total_questions, correct_count, wrong_count, unanswered_count, score_100, duration_seconds, earned_stars, earned_xp, medal, details_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const a of d.attempts) {
        insAttempt.run(
          a.id,
          a.session_id,
          a.student_id,
          a.mode,
          a.subject,
          a.grade,
          a.round_id ?? null,
          a.contest_id ?? null,
          a.exam_id ?? null,
          a.title,
          a.total_questions,
          a.correct_count,
          a.wrong_count,
          a.unanswered_count,
          a.score_100,
          a.duration_seconds,
          a.earned_stars,
          a.earned_xp,
          a.medal,
          a.details_json,
          a.created_at ?? new Date().toISOString()
        );
      }
    }

    if (Array.isArray(d.studentRoundProgress)) {
      const insProg = db.prepare(`
        INSERT INTO student_round_progress (student_id, round_id, adaptive_tier, last_score, best_score, attempts_count, streak_high, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const p of d.studentRoundProgress) {
        insProg.run(
          p.student_id,
          p.round_id,
          p.adaptive_tier ?? 1,
          p.last_score ?? 0,
          p.best_score ?? 0,
          p.attempts_count ?? 0,
          p.streak_high ?? 0,
          p.updated_at ?? new Date().toISOString()
        );
      }
    }
  });
  tx();
}
