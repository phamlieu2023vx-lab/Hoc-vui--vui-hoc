import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Check,
  Database,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Layers,
  LayoutDashboard,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Users,
  Swords,
} from 'lucide-react';
import type {
  AppSettings,
  AttemptResult,
  AttemptSummary,
  ContestRoom,
  CustomExam,
  Difficulty,
  Grade,
  LeaderboardEntry,
  Question,
  QuestionType,
  RoundConfig,
  Student,
  Subject,
} from '../types';
import { apiFetch, downloadAuthorizedFile } from '../utils/api';

type TeacherSection =
  | 'overview'
  | 'students'
  | 'subjects'
  | 'questions'
  | 'exams'
  | 'rounds'
  | 'contests'
  | 'results'
  | 'leaderboard'
  | 'reports'
  | 'settings';

interface TeacherDashboardProps {
  onSettingsUpdated: () => Promise<void>;
}

const MENU_ITEMS: Array<{ id: TeacherSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: '1. Tổng quan', icon: LayoutDashboard },
  { id: 'students', label: '2. Danh sách học sinh', icon: Users },
  { id: 'subjects', label: '3. Quản lý môn học', icon: BookOpen },
  { id: 'questions', label: '4. Ngân hàng câu hỏi', icon: Database },
  { id: 'exams', label: '5. Tạo đề thi', icon: FileText },
  { id: 'rounds', label: '6. Quản lý vòng thi', icon: Layers },
  { id: 'contests', label: '7. Quản lý cuộc thi', icon: Swords },
  { id: 'results', label: '8. Kết quả học tập', icon: Award },
  { id: 'leaderboard', label: '9. Bảng xếp hạng', icon: Trophy },
  { id: 'reports', label: '10. Báo cáo thống kê', icon: BarChart3 },
  { id: 'settings', label: '11. Cài đặt ứng dụng', icon: Settings },
];

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ onSettingsUpdated }) => {
  const [section, setSection] = useState<TeacherSection>('overview');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Analytics & Overview
  const [analytics, setAnalytics] = useState<{
    totalStudents: number;
    activeStudents: number;
    totalAttempts: number;
    subjectAverages: Array<{ subject: string; avg_score: number; attempts_count: number }>;
    topStudents: Array<Record<string, unknown>>;
    recentAttempts: AttemptSummary[];
    frequentlyMissedQuestions: Array<{ questionId: number; prompt: string; topic: string; wrongCount: number; totalCount: number }>;
    weakTopics: Array<{ topic: string; subject: string; grade: number; wrongCount: number; totalCount: number; errorRate: number }>;
    progressSeries: Array<{ date: string; avgScore: number; attempts: number }>;
  } | null>(null);

  // Students
  const [students, setStudents] = useState<Student[]>([]);
  const [studentGradeFilter, setStudentGradeFilter] = useState<string>('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentForm, setStudentForm] = useState<{
    id?: number;
    student_code: string;
    full_name: string;
    grade: Grade;
    class_name: string;
    pin: string;
  }>({ student_code: '', full_name: '', grade: 1, class_name: '1/2', pin: '' });
  const [showStudentForm, setShowStudentForm] = useState(false);

  // Questions & AI
  const [qStats, setQStats] = useState<{
    counts: Array<{ subject: Subject; grade: Grade; status: string; count: number }>;
    topics: Array<{ subject: Subject; grade: Grade; topic: string; count: number }>;
  }>({ counts: [], topics: [] });
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qTotal, setQTotal] = useState(0);
  const [qFilter, setQFilter] = useState({
    subject: 'all',
    grade: 'all',
    status: 'all',
    search: '',
  });
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [qForm, setQForm] = useState<{
    id?: number;
    subject: Subject;
    grade: Grade;
    topic: string;
    difficulty: Difficulty;
    question_type: QuestionType;
    prompt: string;
    passage: string;
    choicesText: string;
    correctAnswer: string;
    explanation: string;
  }>({
    subject: 'toan',
    grade: 1,
    topic: 'Cộng trừ phạm vi 20',
    difficulty: 'nhan_biet',
    question_type: 'math_mcq',
    prompt: '',
    passage: '',
    choicesText: '',
    correctAnswer: '',
    explanation: '',
  });

  // AI Question Generator
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiForm, setAiForm] = useState({
    subject: 'tieng_viet' as Subject,
    grade: 1 as Grade,
    topic: 'Âm vần và chính tả',
    questionType: 'mcq' as QuestionType,
    difficulty: 'nhan_biet' as Difficulty,
    count: 5,
    curriculumNotes: 'Chương trình GDPT 2018 Lớp 1',
  });
  const [aiGenerating, setAiGenerating] = useState(false);

  // Exams
  const [exams, setExams] = useState<CustomExam[]>([]);
  const [examForm, setExamForm] = useState({
    title: '',
    subject: 'toan' as Subject,
    grade: 1 as Grade,
    mode: 'mock' as 'practice' | 'mock' | 'assigned',
    topic: '',
    question_count: 15,
    duration_minutes: 15,
    variant_count: 1,
    assigned_class: '1/2',
  });

  // Rounds
  const [rounds, setRounds] = useState<RoundConfig[]>([]);
  const [roundFilterSubject, setRoundFilterSubject] = useState<Subject>('tieng_viet');
  const [roundFilterGrade, setRoundFilterGrade] = useState<Grade>(1);
  const [editingRound, setEditingRound] = useState<RoundConfig | null>(null);
  const [showAddRoundModal, setShowAddRoundModal] = useState(false);
  const [newRoundForm, setNewRoundForm] = useState({
    title: '',
    description: '',
    question_count: 30,
    duration_minutes: 30,
    difficulty_profile: 'thong_hieu,van_dung',
    unlock_condition: 'min_score' as RoundConfig['unlock_condition'],
    min_score_to_unlock: 65,
  });

  // Contests
  const [contests, setContests] = useState<ContestRoom[]>([]);
  const [contestForm, setContestForm] = useState({
    title: '',
    room_code: '',
    subject: 'toan' as Subject,
    grade: 1 as Grade,
    question_count: 15,
    duration_minutes: 15,
    show_live_leaderboard: true,
  });

  // Results & AI Student Analysis
  const [reviewAttempt, setReviewAttempt] = useState<AttemptResult | null>(null);
  const [selectedAnalysisStudentId, setSelectedAnalysisStudentId] = useState<number | null>(null);
  const [studentAiReport, setStudentAiReport] = useState<{
    summary: string;
    encouragement: string;
    recommendations: Array<{ subject: string; topic: string; reason: string; suggestedMode: string }>;
  } | null>(null);
  const [analyzingStudent, setAnalyzingStudent] = useState(false);

  // Leaderboard
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [lbFilter, setLbFilter] = useState({ subject: 'all', grade: 'all', roundNumber: '', sortBy: 'score' });

  // Settings
  const [settingsForm, setSettingsForm] = useState<AppSettings>({
    school_name: '',
    class_label: '',
    teacher_name: '',
    sound_default: 'true',
    daily_challenge_reward_stars: '15',
    ai_guidelines: '',
    allow_student_leaderboard: 'true',
    auto_upgrade_rounds: 'true',
  });
  const [newTeacherPassword, setNewTeacherPassword] = useState('');

  const showToast = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 5000);
  };

  const loadAnalytics = useCallback(async () => {
    try {
      const data = await apiFetch<typeof analytics>('/api/teacher/analytics');
      setAnalytics(data);
    } catch {
      // ignore
    }
  }, []);

  const loadStudents = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (studentGradeFilter !== 'all') params.set('grade', studentGradeFilter);
      if (studentSearch.trim()) params.set('search', studentSearch.trim());
      const res = await apiFetch<{ students: Student[] }>(`/api/students?${params.toString()}`);
      setStudents(res.students);
    } catch {
      // ignore
    }
  }, [studentGradeFilter, studentSearch]);

  const loadQuestions = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: '80' });
      if (qFilter.subject !== 'all') params.set('subject', qFilter.subject);
      if (qFilter.grade !== 'all') params.set('grade', qFilter.grade);
      if (qFilter.status !== 'all') params.set('status', qFilter.status);
      if (qFilter.search.trim()) params.set('search', qFilter.search.trim());
      const [qRes, statsRes] = await Promise.all([
        apiFetch<{ total: number; questions: Question[] }>(`/api/questions?${params.toString()}`),
        apiFetch<typeof qStats>('/api/questions/stats'),
      ]);
      setQuestions(qRes.questions);
      setQTotal(qRes.total);
      setQStats(statsRes);
    } catch {
      // ignore
    }
  }, [qFilter]);

  const loadExamsAndContests = useCallback(async () => {
    try {
      const [exRes, ctRes] = await Promise.all([
        apiFetch<{ exams: CustomExam[] }>('/api/exams'),
        apiFetch<{ contests: ContestRoom[] }>('/api/contests'),
      ]);
      setExams(exRes.exams);
      setContests(ctRes.contests);
    } catch {
      // ignore
    }
  }, []);

  const loadRounds = useCallback(async () => {
    try {
      const res = await apiFetch<{ rounds: RoundConfig[] }>(
        `/api/rounds?subject=${roundFilterSubject}&grade=${roundFilterGrade}`
      );
      setRounds(res.rounds);
    } catch {
      // ignore
    }
  }, [roundFilterSubject, roundFilterGrade]);

  const loadLeaderboard = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        subject: lbFilter.subject,
        sortBy: lbFilter.sortBy,
      });
      if (lbFilter.grade !== 'all') params.set('grade', lbFilter.grade);
      if (lbFilter.roundNumber) params.set('roundNumber', lbFilter.roundNumber);
      const res = await apiFetch<{ entries: LeaderboardEntry[] }>(
        `/api/leaderboard?${params.toString()}`
      );
      setLeaderboard(res.entries);
    } catch {
      // ignore
    }
  }, [lbFilter]);

  const loadSettings = useCallback(async () => {
    try {
      const res = await apiFetch<{ settings: AppSettings }>('/api/settings');
      setSettingsForm(res.settings);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
    void loadStudents();
    void loadQuestions();
    void loadExamsAndContests();
    void loadRounds();
    void loadLeaderboard();
    void loadSettings();
  }, [
    loadAnalytics,
    loadStudents,
    loadQuestions,
    loadExamsAndContests,
    loadRounds,
    loadLeaderboard,
    loadSettings,
  ]);

  // Helper to read file as base64
  const readFileBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const b64 = res.includes(',') ? res.split(',')[1] : res;
        resolve(b64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (studentForm.id) {
        await apiFetch(`/api/students/${studentForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(studentForm),
        });
        showToast('ok', 'Đã cập nhật thông tin học sinh.');
      } else {
        await apiFetch('/api/students', {
          method: 'POST',
          body: JSON.stringify(studentForm),
        });
        showToast('ok', 'Đã thêm học sinh mới.');
      }
      setShowStudentForm(false);
      setStudentForm({ student_code: '', full_name: '', grade: 1, class_name: '1/2', pin: '' });
      await loadStudents();
      await loadAnalytics();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Lỗi lưu học sinh.');
    }
  };

  const handleImportStudentsExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const b64 = await readFileBase64(file);
      const res = await apiFetch<{ imported: number; skipped: number }>(
        '/api/students/import-excel',
        { method: 'POST', body: JSON.stringify({ fileBase64: b64 }) }
      );
      showToast('ok', `Đã nhập ${res.imported} học sinh (bỏ qua ${res.skipped} dòng trùng/trống).`);
      await loadStudents();
      await loadAnalytics();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Lỗi nhập Excel.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const choices = qForm.choicesText
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        subject: qForm.subject,
        grade: qForm.grade,
        topic: qForm.topic,
        lesson: qForm.topic,
        difficulty: qForm.difficulty,
        question_type: qForm.question_type,
        prompt: qForm.prompt,
        passage: qForm.passage || null,
        options: choices.length > 0 ? { choices } : {},
        correct_answer: qForm.correctAnswer.trim(),
        explanation: qForm.explanation,
        status: 'approved',
      };
      if (qForm.id) {
        await apiFetch(`/api/questions/${qForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('ok', 'Đã cập nhật câu hỏi.');
      } else {
        await apiFetch('/api/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('ok', 'Đã thêm câu hỏi mới vào ngân hàng.');
      }
      setShowQuestionForm(false);
      await loadQuestions();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Lỗi lưu câu hỏi.');
    }
  };

  const handleGenerateAIQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiGenerating(true);
    try {
      const res = await apiFetch<{ generated: number }>('/api/ai/generate-questions', {
        method: 'POST',
        body: JSON.stringify(aiForm),
      });
      showToast(
        'ok',
        `AI đã tạo ${res.generated} câu hỏi mới! Vui lòng kiểm tra ở mục "Chờ duyệt AI" trước khi đưa vào đề thi chính thức.`
      );
      setShowAiModal(false);
      setQFilter((f) => ({ ...f, status: 'pending_ai' }));
      await loadQuestions();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Lỗi tạo câu hỏi bằng AI.');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleImportQuestionsExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const b64 = await readFileBase64(file);
      const res = await apiFetch<{ imported: number }>('/api/questions/import-excel', {
        method: 'POST',
        body: JSON.stringify({ fileBase64: b64 }),
      });
      showToast('ok', `Đã nhập ${res.imported} câu hỏi từ Excel.`);
      await loadQuestions();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Lỗi nhập Excel câu hỏi.');
    } finally {
      e.target.value = '';
    }
  };

  const handleRestoreJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await apiFetch('/api/restore', { method: 'POST', body: JSON.stringify(parsed) });
      showToast('ok', 'Đã phục hồi toàn bộ dữ liệu thành công!');
      await Promise.all([
        loadAnalytics(),
        loadStudents(),
        loadQuestions(),
        loadExamsAndContests(),
        loadRounds(),
        loadSettings(),
        onSettingsUpdated(),
      ]);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Lỗi tệp phục hồi JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const pendingAiCount = qStats.counts
    .filter((c) => c.status === 'pending_ai')
    .reduce((sum, c) => sum + c.count, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {notice && (
        <div
          className={`mb-4 rounded-2xl px-4 py-3 text-sm font-bold border ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Navigation (11 Teacher Sections) */}
        <aside className="lg:w-64 shrink-0">
          <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1">
            <div className="px-3 py-2 text-xs font-extrabold text-slate-400">
              BẢNG QUẢN TRỊ GIÁO VIÊN
            </div>
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer text-left ${
                    active
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-700 hover:bg-sky-50 hover:text-sky-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'questions' && pendingAiCount > 0 && (
                    <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-amber-300 text-slate-900 tabular-nums">
                      {pendingAiCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* 1. TỔNG QUAN */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="text-xs font-semibold text-slate-500">Tổng số học sinh</div>
                  <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
                    {analytics?.totalStudents ?? 0}
                  </div>
                  <div className="text-xs text-sky-700 font-semibold mt-1 tabular-nums">
                    Đã tham gia thi: {analytics?.activeStudents ?? 0} em
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="text-xs font-semibold text-slate-500">Lượt làm bài đã lưu</div>
                  <div className="text-3xl font-extrabold text-sky-700 tabular-nums mt-1">
                    {analytics?.totalAttempts ?? 0}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Tự động chấm & lưu SQLite</div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="text-xs font-semibold text-slate-500">Ngân hàng câu hỏi đã duyệt</div>
                  <div className="text-3xl font-extrabold text-orange-600 tabular-nums mt-1">
                    {qStats.counts
                      .filter((c) => c.status === 'approved')
                      .reduce((s, c) => s + c.count, 0)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Chờ duyệt AI: {pendingAiCount} câu
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="text-xs font-semibold text-slate-500">Cuộc thi lớp đang mở</div>
                  <div className="text-3xl font-extrabold text-emerald-600 tabular-nums mt-1">
                    {contests.filter((c) => c.status === 'active').length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Tổng {exams.length} đề thi đã tạo</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="text-lg font-extrabold text-slate-900 mb-3">
                    Thao tác nhanh cho Giáo viên
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSection('questions');
                        setShowAiModal(true);
                      }}
                      className="p-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-left cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-5 h-5 mb-2" />
                      <div className="font-bold text-sm">Tạo câu hỏi bằng AI</div>
                      <div className="text-xs text-sky-100 mt-0.5">Bám sát chương trình Lớp 1 & 2</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('students')}
                      className="p-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-left cursor-pointer transition-colors"
                    >
                      <Users className="w-5 h-5 mb-2" />
                      <div className="font-bold text-sm">Quản lý & Nhập Excel HS</div>
                      <div className="text-xs text-orange-100 mt-0.5">Cấp mã đăng nhập cho học sinh</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('contests')}
                      className="p-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 text-left cursor-pointer transition-colors"
                    >
                      <Swords className="w-5 h-5 mb-2" />
                      <div className="font-bold text-sm">Mở phòng thi theo lớp</div>
                      <div className="text-xs text-amber-950 mt-0.5">Tạo mã phòng thi trực tiếp</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void downloadAuthorizedFile(
                          '/api/reports/export-excel',
                          'bao_cao_ket_qua_dau_truong.xlsx'
                        )
                      }
                      className="p-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-left cursor-pointer transition-colors"
                    >
                      <Download className="w-5 h-5 mb-2" />
                      <div className="font-bold text-sm">Xuất báo cáo Excel</div>
                      <div className="text-xs text-slate-300 mt-0.5">Tổng hợp điểm & lịch sử</div>
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="text-lg font-extrabold text-slate-900 mb-3">
                    Lượt nộp bài gần nhất
                  </h3>
                  {!analytics?.recentAttempts.length ? (
                    <p className="text-sm text-slate-500 py-8 text-center">
                      Chưa có lượt làm bài nào.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {analytics.recentAttempts.slice(0, 5).map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              {a.student_name} ({a.class_name})
                            </div>
                            <div className="text-xs text-slate-500 truncate">{a.title}</div>
                          </div>
                          <div className="font-extrabold text-sky-700 tabular-nums shrink-0">
                            {a.score_100}/100
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. DANH SÁCH HỌC SINH */}
          {section === 'students' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Quản lý Danh sách Học sinh</h2>
                  <p className="text-sm text-slate-500">
                    Thêm, sửa, xóa hồ sơ học sinh hoặc nhập/xuất hàng loạt bằng Excel.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStudentForm({ student_code: '', full_name: '', grade: 1, class_name: '1/2', pin: '' });
                      setShowStudentForm(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm học sinh
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthorizedFile('/api/students/template-excel', 'mau_nhap_hoc_sinh.xlsx')
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    Tải file mẫu Excel
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold hover:bg-amber-200 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Nhập Excel
                    <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImportStudentsExcel} />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthorizedFile('/api/students/export-excel', 'danh_sach_hoc_sinh.xlsx')
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Xuất Excel
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Tìm theo tên, mã học sinh hoặc lớp..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <select
                  value={studentGradeFilter}
                  onChange={(e) => setStudentGradeFilter(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="all">Tất cả khối lớp</option>
                  <option value="1">Khối Lớp 1</option>
                  <option value="2">Khối Lớp 2</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                      <th className="py-3 px-3">Mã HS</th>
                      <th className="py-3 px-3">Họ và tên</th>
                      <th className="py-3 px-3">Khối / Lớp</th>
                      <th className="py-3 px-3 text-right">Sao</th>
                      <th className="py-3 px-3 text-right">Huy chương</th>
                      <th className="py-3 px-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {students.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-mono font-bold text-sky-700">{s.student_code}</td>
                        <td className="py-3 px-3 font-bold text-slate-900">{s.full_name}</td>
                        <td className="py-3 px-3 text-slate-600">
                          Khối {s.grade} · Lớp {s.class_name}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-amber-600 tabular-nums">
                          {s.stars}
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-slate-600 tabular-nums">
                          {s.gold_medals}V / {s.silver_medals}B / {s.bronze_medals}Đ
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setStudentForm({
                                  id: s.id,
                                  student_code: s.student_code,
                                  full_name: s.full_name,
                                  grade: s.grade,
                                  class_name: s.class_name,
                                  pin: '',
                                });
                                setShowStudentForm(true);
                              }}
                              className="p-1.5 rounded-lg text-sky-700 hover:bg-sky-50 cursor-pointer"
                              title="Sửa"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/students/${s.id}`, { method: 'DELETE' });
                                showToast('ok', `Đã xóa học sinh ${s.full_name}.`);
                                await loadStudents();
                              }}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Xóa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. QUẢN LÝ MÔN HỌC */}
          {section === 'subjects' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Quản lý Môn học & Chủ đề</h2>
                <p className="text-sm text-slate-500">
                  Phân bố ngân hàng câu hỏi theo từng môn học, khối lớp và chuyên đề giảng dạy.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(['tieng_viet', 'toan'] as const).map((sub) => (
                  <div key={sub} className="rounded-2xl border border-slate-200 p-5 space-y-4">
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {sub === 'tieng_viet' ? 'Đấu trường Tiếng Việt' : 'Đấu trường Toán học'}
                    </h3>
                    {([1, 2] as const).map((gr) => {
                      const approvedCount =
                        qStats.counts.find(
                          (c) => c.subject === sub && c.grade === gr && c.status === 'approved'
                        )?.count ?? 0;
                      const subTopics = qStats.topics.filter(
                        (t) => t.subject === sub && t.grade === gr
                      );
                      return (
                        <div key={gr} className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-bold text-slate-900">Khối Lớp {gr}</span>
                            <span className="text-sm font-extrabold text-sky-700 tabular-nums">
                              {approvedCount} câu hỏi sẵn sàng
                            </span>
                          </div>
                          <div className="space-y-1 text-xs text-slate-600">
                            {subTopics.map((t) => (
                              <div key={t.topic} className="flex justify-between">
                                <span>{t.topic}</span>
                                <span className="font-bold tabular-nums">{t.count} câu</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. NGÂN HÀNG CÂU HỎI */}
          {section === 'questions' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Ngân hàng Câu hỏi Thông minh ({qTotal} câu phù hợp)
                  </h2>
                  <p className="text-sm text-slate-500">
                    Tạo mới thủ công, tạo tự động bằng AI (duyệt trước khi phát hành) hoặc nhập/xuất Excel.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAiModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Tạo câu hỏi bằng AI
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQForm({
                        subject: 'toan',
                        grade: 1,
                        topic: 'Cộng trừ phạm vi 20',
                        difficulty: 'nhan_biet',
                        question_type: 'math_mcq',
                        prompt: '',
                        passage: '',
                        choicesText: '',
                        correctAnswer: '',
                        explanation: '',
                      });
                      setShowQuestionForm(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm câu hỏi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthorizedFile('/api/questions/template-excel', 'mau_nhap_cau_hoi.xlsx')
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
                  >
                    File mẫu
                  </button>
                  <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold hover:bg-amber-200 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Nhập Excel
                    <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImportQuestionsExcel} />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthorizedFile('/api/questions/export-excel', 'ngan_hang_cau_hoi.xlsx')
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Xuất Excel
                  </button>
                </div>
              </div>

              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={qFilter.search}
                  onChange={(e) => setQFilter({ ...qFilter, search: e.target.value })}
                  placeholder="Tìm nội dung hoặc chủ đề..."
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={qFilter.subject}
                  onChange={(e) => setQFilter({ ...qFilter, subject: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="all">Tất cả môn</option>
                  <option value="tieng_viet">Tiếng Việt</option>
                  <option value="toan">Toán học</option>
                </select>
                <select
                  value={qFilter.grade}
                  onChange={(e) => setQFilter({ ...qFilter, grade: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="all">Lớp 1 & Lớp 2</option>
                  <option value="1">Lớp 1</option>
                  <option value="2">Lớp 2</option>
                </select>
                <select
                  value={qFilter.status}
                  onChange={(e) => setQFilter({ ...qFilter, status: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="approved">Đã duyệt (Chính thức)</option>
                  <option value="pending_ai">Chờ duyệt AI ({pendingAiCount})</option>
                </select>
              </div>

              <div className="space-y-3">
                {questions.map((q) => (
                  <div
                    key={q.id}
                    className={`rounded-2xl border p-4 ${
                      q.status === 'pending_ai'
                        ? 'bg-amber-50/70 border-amber-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 flex-1">
                        <div className="text-xs font-semibold text-slate-500">
                          #{q.id} · {q.subject === 'toan' ? 'Toán' : 'Tiếng Việt'} · Lớp {q.grade} ·{' '}
                          {q.topic} · Dạng {q.question_type} ·{' '}
                          {q.status === 'pending_ai' ? 'Chờ giáo viên duyệt' : 'Đã duyệt'}
                        </div>
                        <div className="font-bold text-slate-900">{q.prompt}</div>
                        <div className="text-xs text-emerald-700 font-semibold">
                          Đáp án:{' '}
                          {typeof q.correct_answer === 'string'
                            ? q.correct_answer
                            : JSON.stringify(q.correct_answer)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {q.status === 'pending_ai' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/questions/${q.id}`, {
                                method: 'PUT',
                                body: JSON.stringify({ status: 'approved' }),
                              });
                              showToast('ok', 'Đã duyệt câu hỏi AI vào ngân hàng chính thức.');
                              await loadQuestions();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Duyệt
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setQForm({
                              id: q.id,
                              subject: q.subject,
                              grade: q.grade,
                              topic: q.topic,
                              difficulty: q.difficulty,
                              question_type: q.question_type,
                              prompt: q.prompt,
                              passage: q.passage || '',
                              choicesText: q.options?.choices ? q.options.choices.join(' | ') : '',
                              correctAnswer:
                                typeof q.correct_answer === 'string'
                                  ? q.correct_answer
                                  : JSON.stringify(q.correct_answer),
                              explanation: q.explanation || '',
                            });
                            setShowQuestionForm(true);
                          }}
                          className="p-1.5 rounded-lg text-sky-700 hover:bg-sky-50 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/questions/${q.id}`, { method: 'DELETE' });
                            showToast('ok', 'Đã xóa câu hỏi.');
                            await loadQuestions();
                          }}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. TẠO ĐỀ THI & GIAO BÀI */}
          {section === 'exams' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="text-xl font-extrabold text-slate-900 mb-1">
                  Tạo Đề thi / Giao bài Luyện tập
                </h2>
                <p className="text-sm text-slate-500 mb-5">
                  Có thể sinh cùng lúc nhiều mã đề khác nhau (MĐ-01, MĐ-02...) từ một chủ đề.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await apiFetch('/api/exams', {
                        method: 'POST',
                        body: JSON.stringify(examForm),
                      });
                      showToast('ok', 'Đã tạo đề thi và giao cho học sinh!');
                      setExamForm({ ...examForm, title: '' });
                      await loadExamsAndContests();
                    } catch (err) {
                      showToast('err', err instanceof Error ? err.message : 'Lỗi tạo đề thi.');
                    }
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tên đề thi</label>
                    <input
                      type="text"
                      required
                      value={examForm.title}
                      onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                      placeholder="Ví dụ: Đề ôn tập giữa kỳ I môn Toán"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Môn học</label>
                      <select
                        value={examForm.subject}
                        onChange={(e) => setExamForm({ ...examForm, subject: e.target.value as Subject })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                      >
                        <option value="toan">Toán học</option>
                        <option value="tieng_viet">Tiếng Việt</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Khối lớp</label>
                      <select
                        value={examForm.grade}
                        onChange={(e) => setExamForm({ ...examForm, grade: Number(e.target.value) as Grade })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                      >
                        <option value={1}>Lớp 1</option>
                        <option value={2}>Lớp 2</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Số câu</label>
                      <input
                        type="number"
                        min={5}
                        max={40}
                        value={examForm.question_count}
                        onChange={(e) => setExamForm({ ...examForm, question_count: Number(e.target.value) })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Phút</label>
                      <input
                        type="number"
                        min={5}
                        max={60}
                        value={examForm.duration_minutes}
                        onChange={(e) => setExamForm({ ...examForm, duration_minutes: Number(e.target.value) })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Số mã đề</label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={examForm.variant_count}
                        onChange={(e) => setExamForm({ ...examForm, variant_count: Number(e.target.value) })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
                  >
                    Tạo đề thi ngay
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="text-lg font-extrabold text-slate-900 mb-4">
                  Danh sách đề thi đã tạo ({exams.length})
                </h3>
                <div className="space-y-3 max-h-[420px] overflow-y-auto">
                  {exams.map((ex) => (
                    <div
                      key={ex.id}
                      className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{ex.title}</div>
                        <div className="text-xs text-slate-500">
                          {ex.subject === 'toan' ? 'Toán' : 'Tiếng Việt'} · Lớp {ex.grade} ·{' '}
                          {ex.question_ids.length} câu · {ex.duration_minutes} phút · {ex.variant_code}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/exams/${ex.id}`, { method: 'DELETE' });
                          await loadExamsAndContests();
                        }}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. QUẢN LÝ VÒNG THI & NÂNG CẤP TỰ ĐỘNG */}
          {section === 'rounds' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Quản lý Vòng thi &amp; Nâng cấp Tự động ({rounds.length} vòng)
                  </h2>
                  <p className="text-sm text-slate-500">
                    Các vòng thi không giới hạn ở 6 vòng và tự động nâng cấp độ khó, số câu, cũng như mở thêm vòng mới theo tiến bộ làm bài của từng học sinh.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={roundFilterSubject}
                    onChange={(e) => setRoundFilterSubject(e.target.value as Subject)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  >
                    <option value="tieng_viet">Tiếng Việt</option>
                    <option value="toan">Toán học</option>
                  </select>
                  <select
                    value={roundFilterGrade}
                    onChange={(e) => setRoundFilterGrade(Number(e.target.value) as Grade)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  >
                    <option value={1}>Lớp 1</option>
                    <option value={2}>Lớp 2</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const nextNum =
                        rounds.length > 0
                          ? Math.max(...rounds.map((r) => r.round_number)) + 1
                          : 7;
                      setNewRoundForm({
                        title: `Vòng ${nextNum}: THỬ THÁCH MỞ RỘNG`,
                        description:
                          'Vòng thi nâng cao dành cho học sinh hoàn thành xuất sắc các vòng trước.',
                        question_count: 30,
                        duration_minutes: 30,
                        difficulty_profile: 'thong_hieu,van_dung',
                        unlock_condition: 'min_score',
                        min_score_to_unlock: 65,
                      });
                      setShowAddRoundModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm vòng thi mới
                  </button>
                </div>
              </div>

              {/* Adaptive Auto-Upgrade Toggle Card */}
              <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-slate-900 text-sm">
                    Tự động nâng cấp vòng thi theo tiến bộ học sinh
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Khi bật: học sinh đạt từ 85 điểm (hoặc tiến bộ rõ rệt) sẽ tự động nâng cấp độ khó, tăng câu thử thách, ưu tiên ôn chủ đề yếu và tự động mở thêm Vòng 7, Vòng 8, Vòng 9+ không giới hạn.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const nextVal = settingsForm.auto_upgrade_rounds === 'false' ? 'true' : 'false';
                    try {
                      await apiFetch('/api/settings', {
                        method: 'PUT',
                        body: JSON.stringify({ auto_upgrade_rounds: nextVal }),
                      });
                      setSettingsForm({ ...settingsForm, auto_upgrade_rounds: nextVal });
                      showToast(
                        'ok',
                        nextVal === 'true'
                          ? 'Đã bật chế độ tự động nâng cấp vòng thi theo tiến bộ!'
                          : 'Đã chuyển về chế độ vòng thi cố định.'
                      );
                      await onSettingsUpdated();
                    } catch (err) {
                      showToast('err', err instanceof Error ? err.message : 'Không thể lưu cài đặt.');
                    }
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer shrink-0 ${
                    settingsForm.auto_upgrade_rounds !== 'false'
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  {settingsForm.auto_upgrade_rounds !== 'false' ? 'Đang bật tự động nâng cấp' : 'Đang tắt tự động nâng cấp'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rounds.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-slate-900">{r.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{r.description}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingRound(r)}
                          className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-bold hover:bg-sky-100 cursor-pointer"
                        >
                          Chỉnh sửa
                        </button>
                        {r.round_number > 6 && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await apiFetch(`/api/rounds/${r.id}`, { method: 'DELETE' });
                                showToast('ok', `Đã xóa ${r.title}.`);
                                await loadRounds();
                              } catch (err) {
                                showToast('err', err instanceof Error ? err.message : 'Lỗi xóa vòng thi.');
                              }
                            }}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Xóa vòng mở rộng"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-slate-700 font-semibold flex flex-wrap gap-3 tabular-nums">
                      <span>{r.question_count} câu hỏi</span>
                      <span>·</span>
                      <span>{r.duration_minutes} phút</span>
                      <span>·</span>
                      <span>
                        Mở khóa:{' '}
                        {r.is_locked_override
                          ? 'Đang khóa'
                          : r.unlock_condition === 'open'
                            ? 'Mở tự do'
                            : r.unlock_condition === 'prev_completed'
                              ? 'Hoàn thành vòng trước'
                              : `Đạt ≥ ${r.min_score_to_unlock} điểm`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. QUẢN LÝ CUỘC THI THEO LỚP */}
          {section === 'contests' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="text-xl font-extrabold text-slate-900 mb-1">
                  Tạo Cuộc thi Đấu trường theo Lớp
                </h2>
                <p className="text-sm text-slate-500 mb-5">
                  Học sinh nhập mã phòng thi để cùng thi đua trực tiếp trong tiết học.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      const res = await apiFetch<{ room_code: string }>('/api/contests', {
                        method: 'POST',
                        body: JSON.stringify(contestForm),
                      });
                      showToast('ok', `Đã tạo phòng thi mã ${res.room_code}!`);
                      setContestForm({ ...contestForm, title: '', room_code: '' });
                      await loadExamsAndContests();
                    } catch (err) {
                      showToast('err', err instanceof Error ? err.message : 'Lỗi tạo cuộc thi.');
                    }
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tên cuộc thi</label>
                    <input
                      type="text"
                      required
                      value={contestForm.title}
                      onChange={(e) => setContestForm({ ...contestForm, title: e.target.value })}
                      placeholder="Ví dụ: Rung chuông vàng Lớp 1/2"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mã phòng (để trống tự tạo)
                      </label>
                      <input
                        type="text"
                        value={contestForm.room_code}
                        onChange={(e) =>
                          setContestForm({ ...contestForm, room_code: e.target.value.toUpperCase() })
                        }
                        placeholder="L1-101"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Môn & Khối</label>
                      <select
                        value={`${contestForm.subject}-${contestForm.grade}`}
                        onChange={(e) => {
                          const [sub, gr] = e.target.value.split('-');
                          setContestForm({
                            ...contestForm,
                            subject: sub as Subject,
                            grade: Number(gr) as Grade,
                          });
                        }}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                      >
                        <option value="tieng_viet-1">Tiếng Việt Lớp 1</option>
                        <option value="toan-1">Toán Lớp 1</option>
                        <option value="tieng_viet-2">Tiếng Việt Lớp 2</option>
                        <option value="toan-2">Toán Lớp 2</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Số câu hỏi</label>
                      <input
                        type="number"
                        min={5}
                        max={40}
                        value={contestForm.question_count}
                        onChange={(e) =>
                          setContestForm({ ...contestForm, question_count: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Thời gian (phút)</label>
                      <input
                        type="number"
                        min={5}
                        max={60}
                        value={contestForm.duration_minutes}
                        onChange={(e) =>
                          setContestForm({ ...contestForm, duration_minutes: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={contestForm.show_live_leaderboard}
                      onChange={(e) =>
                        setContestForm({ ...contestForm, show_live_leaderboard: e.target.checked })
                      }
                    />
                    Cho phép học sinh xem bảng xếp hạng trực tiếp
                  </label>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm cursor-pointer"
                  >
                    Mở phòng thi mới
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="text-lg font-extrabold text-slate-900 mb-4">
                  Danh sách phòng thi ({contests.length})
                </h3>
                <div className="space-y-3">
                  {contests.map((c) => (
                    <div key={c.id} className="p-4 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900">{c.title}</div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            Mã phòng:{' '}
                            <span className="font-mono font-extrabold text-sky-700">{c.room_code}</span> ·{' '}
                            {c.subject === 'toan' ? 'Toán' : 'Tiếng Việt'} Lớp {c.grade} ·{' '}
                            {c.status === 'active' ? 'Đang mở' : 'Đã đóng'}
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/contests/${c.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  status: c.status === 'active' ? 'ended' : 'active',
                                }),
                              });
                              await loadExamsAndContests();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
                          >
                            {c.status === 'active' ? 'Đóng phòng' : 'Mở lại'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/contests/${c.id}`, { method: 'DELETE' });
                              await loadExamsAndContests();
                            }}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 8. KẾT QUẢ HỌC TẬP */}
          {section === 'results' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Kết quả & Lịch sử làm bài của Học sinh
                  </h2>
                  <p className="text-sm text-slate-500">
                    Nhấn "Xem bài làm" để kiểm tra từng câu đúng/sai hoặc dùng AI phân tích học sinh.
                  </p>
                </div>
              </div>

              {/* AI Student Analysis Box */}
              <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 flex flex-wrap items-center gap-3">
                <select
                  value={selectedAnalysisStudentId ?? ''}
                  onChange={(e) => setSelectedAnalysisStudentId(Number(e.target.value) || null)}
                  className="flex-1 min-w-[220px] rounded-xl border border-sky-300 bg-white px-3 py-2 text-sm font-semibold"
                >
                  <option value="">-- Chọn học sinh để AI phân tích tiến bộ --</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.student_code} - {s.full_name} (Lớp {s.class_name})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedAnalysisStudentId || analyzingStudent}
                  onClick={async () => {
                    if (!selectedAnalysisStudentId) return;
                    setAnalyzingStudent(true);
                    try {
                      const data = await apiFetch<typeof studentAiReport>('/api/ai/analyze-student', {
                        method: 'POST',
                        body: JSON.stringify({ studentId: selectedAnalysisStudentId }),
                      });
                      setStudentAiReport(data);
                    } catch (err) {
                      showToast('err', err instanceof Error ? err.message : 'Lỗi phân tích AI.');
                    } finally {
                      setAnalyzingStudent(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {analyzingStudent ? 'Đang phân tích...' : 'Phân tích bằng AI'}
                </button>
              </div>

              {studentAiReport && (
                <div className="rounded-2xl bg-white border border-sky-300 p-4 space-y-2 text-sm">
                  <div className="font-bold text-slate-900">Nhận xét từ AI:</div>
                  <p className="text-slate-700">{studentAiReport.summary}</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                    {studentAiReport.recommendations.map((rec, i) => (
                      <div key={i} className="rounded-xl bg-sky-50 p-3 border border-sky-100">
                        <div className="font-bold text-sky-900">
                          {rec.subject}: {rec.topic}
                        </div>
                        <div className="text-xs text-slate-600 mt-1">{rec.reason}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                      <th className="py-3 px-3">Học sinh</th>
                      <th className="py-3 px-3">Bài thi</th>
                      <th className="py-3 px-3 text-right">Đúng</th>
                      <th className="py-3 px-3 text-right">Điểm</th>
                      <th className="py-3 px-3 text-right">Thời gian</th>
                      <th className="py-3 px-3 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {(analytics?.recentAttempts ?? []).map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{a.student_name}</div>
                          <div className="text-xs text-slate-500">
                            {a.student_code} · Lớp {a.class_name}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700">{a.title}</td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {a.correct_count}/{a.total_questions}
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold text-sky-700 tabular-nums">
                          {a.score_100}/100
                        </td>
                        <td className="py-3 px-3 text-right text-slate-600 tabular-nums">
                          {a.duration_seconds}s
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await apiFetch<AttemptResult>(`/api/attempts/${a.id}/review`);
                              setReviewAttempt(res);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-bold hover:bg-sky-100 cursor-pointer"
                          >
                            Xem bài làm
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 9. BẢNG XẾP HẠNG */}
          {section === 'leaderboard' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-slate-900">Bảng xếp hạng Học sinh</h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={lbFilter.grade}
                    onChange={(e) => setLbFilter({ ...lbFilter, grade: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  >
                    <option value="all">Cả 2 khối</option>
                    <option value="1">Khối 1</option>
                    <option value="2">Khối 2</option>
                  </select>
                  <select
                    value={lbFilter.subject}
                    onChange={(e) => setLbFilter({ ...lbFilter, subject: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  >
                    <option value="all">Tất cả môn</option>
                    <option value="tieng_viet">Tiếng Việt</option>
                    <option value="toan">Toán học</option>
                  </select>
                  <select
                    value={lbFilter.roundNumber}
                    onChange={(e) => setLbFilter({ ...lbFilter, roundNumber: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  >
                    <option value="">Tất cả vòng thi</option>
                    {Array.from(
                      { length: Math.max(6, ...rounds.map((r) => r.round_number)) },
                      (_, i) => i + 1
                    ).map((n) => (
                      <option key={n} value={String(n)}>
                        Vòng {n}
                      </option>
                    ))}
                  </select>
                  <select
                    value={lbFilter.sortBy}
                    onChange={(e) => setLbFilter({ ...lbFilter, sortBy: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  >
                    <option value="score">Theo Tổng điểm</option>
                    <option value="correct">Theo Số câu đúng</option>
                    <option value="stars">Theo Sao thưởng</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                      <th className="py-3 px-3">Hạng</th>
                      <th className="py-3 px-3">Mã HS</th>
                      <th className="py-3 px-3">Họ và tên</th>
                      <th className="py-3 px-3">Lớp</th>
                      <th className="py-3 px-3 text-right">Tổng điểm</th>
                      <th className="py-3 px-3 text-right">Câu đúng</th>
                      <th className="py-3 px-3 text-right">TG TB</th>
                      <th className="py-3 px-3 text-right">Huy chương</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {leaderboard.map((e) => (
                      <tr key={`${e.rank}-${e.studentCode}`} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-extrabold tabular-nums">#{e.rank}</td>
                        <td className="py-3 px-3 font-mono text-sky-700 font-bold">{e.studentCode}</td>
                        <td className="py-3 px-3 font-bold text-slate-900">{e.displayName}</td>
                        <td className="py-3 px-3 text-slate-600">{e.className}</td>
                        <td className="py-3 px-3 text-right font-extrabold text-sky-700 tabular-nums">
                          {e.totalScore}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">{e.totalCorrect}</td>
                        <td className="py-3 px-3 text-right text-slate-600 tabular-nums">
                          {e.avgDurationSeconds}s
                        </td>
                        <td className="py-3 px-3 text-right text-xs font-semibold tabular-nums">
                          {e.goldMedals}V / {e.silverMedals}B / {e.bronzeMedals}Đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 10. BÁO CÁO THỐNG KÊ */}
          {section === 'reports' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Báo cáo Thống kê Học tập</h2>
                  <p className="text-sm text-slate-500">
                    Theo dõi điểm trung bình, câu hỏi hay sai, chủ đề cần hỗ trợ và tiến bộ theo ngày.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void downloadAuthorizedFile(
                      '/api/reports/export-excel',
                      'bao_cao_ket_qua_dau_truong.xlsx'
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Xuất báo cáo Excel tổng hợp
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(analytics?.subjectAverages ?? []).map((sa) => (
                  <div key={sa.subject} className="bg-white rounded-2xl border border-slate-200 p-5">
                    <div className="text-xs font-bold text-slate-500">
                      Điểm trung bình{' '}
                      {sa.subject === 'toan'
                        ? 'Toán học'
                        : sa.subject === 'tieng_viet'
                          ? 'Tiếng Việt'
                          : 'Tổng hợp'}
                    </div>
                    <div className="text-3xl font-extrabold text-sky-700 tabular-nums mt-1">
                      {sa.avg_score}/100
                    </div>
                    <div className="text-xs text-slate-500 mt-1 tabular-nums">
                      Trên {sa.attempts_count} lượt thi
                    </div>
                  </div>
                ))}
              </div>

              {/* Progress chart */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="text-lg font-extrabold text-slate-900 mb-4">
                  Biểu đồ điểm trung bình theo ngày
                </h3>
                {!analytics?.progressSeries.length ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    Biểu đồ sẽ hiển thị ngay sau khi có học sinh hoàn thành bài thi.
                  </p>
                ) : (
                  <div className="flex items-end gap-3 h-44 pt-4 overflow-x-auto">
                    {analytics.progressSeries.map((pt) => (
                      <div key={pt.date} className="flex flex-col items-center min-w-[56px] flex-1">
                        <span className="text-xs font-bold text-sky-700 tabular-nums mb-1">
                          {pt.avgScore}
                        </span>
                        <div className="w-full max-w-[40px] bg-slate-100 rounded-t-lg h-28 flex items-end overflow-hidden">
                          <div
                            className="w-full bg-sky-500 rounded-t-lg"
                            style={{ height: `${Math.max(8, pt.avgScore)}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
                          {pt.date.slice(5)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6">
                  <h3 className="text-lg font-extrabold text-slate-900 mb-3">
                    Câu hỏi học sinh hay trả lời sai
                  </h3>
                  {!analytics?.frequentlyMissedQuestions.length ? (
                    <p className="text-sm text-slate-500">Chưa có dữ liệu câu sai.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {analytics.frequentlyMissedQuestions.map((fq) => (
                        <div key={fq.questionId} className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 text-sm">
                          <div className="font-bold text-slate-900">{fq.prompt}</div>
                          <div className="text-xs text-rose-700 mt-1 tabular-nums">
                            {fq.topic} · Sai {fq.wrongCount}/{fq.totalCount} lượt
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6">
                  <h3 className="text-lg font-extrabold text-slate-900 mb-3">
                    Chủ đề học sinh cần được hỗ trợ thêm
                  </h3>
                  {!analytics?.weakTopics.length ? (
                    <p className="text-sm text-slate-500">Chưa có dữ liệu thống kê chủ đề.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {analytics.weakTopics.map((wt, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-sm"
                        >
                          <div>
                            <div className="font-bold text-slate-900">{wt.topic}</div>
                            <div className="text-xs text-slate-600">
                              {wt.subject === 'toan' ? 'Toán' : 'Tiếng Việt'} · Lớp {wt.grade}
                            </div>
                          </div>
                          <span className="font-bold text-orange-700 tabular-nums">
                            Tỉ lệ sai {wt.errorRate}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 11. CÀI ĐẶT ỨNG DỤNG + SAO LƯU / PHỤC HỒI */}
          {section === 'settings' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="text-xl font-extrabold text-slate-900 mb-4">Cài đặt Ứng dụng</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await apiFetch('/api/settings', {
                        method: 'PUT',
                        body: JSON.stringify({
                          ...settingsForm,
                          new_teacher_password: newTeacherPassword || undefined,
                        }),
                      });
                      setNewTeacherPassword('');
                      showToast('ok', 'Đã lưu cài đặt hệ thống.');
                      await onSettingsUpdated();
                    } catch (err) {
                      showToast('err', err instanceof Error ? err.message : 'Lỗi lưu cài đặt.');
                    }
                  }}
                  className="space-y-4 max-w-2xl"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Tên trường</label>
                      <input
                        type="text"
                        value={settingsForm.school_name}
                        onChange={(e) => setSettingsForm({ ...settingsForm, school_name: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Đơn vị lớp quản lý</label>
                      <input
                        type="text"
                        value={settingsForm.class_label}
                        onChange={(e) => setSettingsForm({ ...settingsForm, class_label: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Tên giáo viên hiển thị</label>
                      <input
                        type="text"
                        value={settingsForm.teacher_name}
                        onChange={(e) => setSettingsForm({ ...settingsForm, teacher_name: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Sao thưởng Thử thách mỗi ngày
                      </label>
                      <input
                        type="number"
                        value={settingsForm.daily_challenge_reward_stars}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, daily_challenge_reward_stars: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Định hướng chương trình khi AI tạo câu hỏi
                    </label>
                    <textarea
                      rows={2}
                      value={settingsForm.ai_guidelines}
                      onChange={(e) => setSettingsForm({ ...settingsForm, ai_guidelines: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-3">
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={settingsForm.allow_student_leaderboard === 'true'}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            allow_student_leaderboard: e.target.checked ? 'true' : 'false',
                          })
                        }
                      />
                      Cho phép học sinh xem Bảng xếp hạng chung (đã ẩn thông tin riêng tư)
                    </label>
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={settingsForm.auto_upgrade_rounds !== 'false'}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            auto_upgrade_rounds: e.target.checked ? 'true' : 'false',
                          })
                        }
                      />
                      Tự động nâng cấp vòng thi &amp; mở thêm vòng mới theo tiến bộ của học sinh
                    </label>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Đổi mật khẩu giáo viên (để trống nếu giữ nguyên)
                    </label>
                    <input
                      type="password"
                      value={newTeacherPassword}
                      onChange={(e) => setNewTeacherPassword(e.target.value)}
                      placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
                  >
                    Lưu cài đặt
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="text-lg font-extrabold text-slate-900 mb-2">
                  Sao lưu & Phục hồi Dữ liệu
                </h3>
                <p className="text-sm text-slate-600 mb-4">
                  Tải tệp sao lưu toàn bộ danh sách học sinh, ngân hàng câu hỏi, vòng thi và kết quả để lưu trữ an toàn trên máy tính.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthorizedFile('/api/backup', 'sao_luu_dau_truong_tri_thuc.json')
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Tải xuống bản sao lưu (.json)
                  </button>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-sm cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Phục hồi từ tệp sao lưu (.json)
                    <input type="file" accept=".json" className="hidden" onChange={handleRestoreJson} />
                  </label>
                </div>
              </div>

              <div className="bg-sky-50/70 rounded-2xl border border-sky-200 p-6">
                <h3 className="text-lg font-extrabold text-slate-900 mb-3">
                  Hướng dẫn sử dụng nhanh cho Giáo viên
                </h3>
                <ol className="space-y-2 text-sm text-slate-700 list-decimal pl-5">
                  <li>
                    <strong>Học sinh tự đăng ký hoặc nhập từ Excel:</strong> Các em có thể tự nhấn <em>Đăng ký ngay</em> bằng Tên và Mật khẩu (gồm chữ và số) mà không cần mã học sinh; hoặc thầy/cô vào mục <em>2. Danh sách học sinh</em> để thêm mới / nhập cả lớp từ Excel.
                  </li>
                  <li>
                    <strong>Tạo & duyệt câu hỏi bằng AI:</strong> Vào mục <em>4. Ngân hàng câu hỏi</em>, chọn lớp, môn, chủ đề và nhấn <em>AI Tạo câu hỏi</em>. Câu hỏi mới nằm ở trạng thái Chờ duyệt để cô kiểm tra, sửa lại nếu cần rồi nhấn <em>Duyệt</em> trước khi học sinh làm bài.
                  </li>
                  <li>
                    <strong>Tổ chức thi đấu cả lớp:</strong> Vào mục <em>7. Quản lý cuộc thi</em>, nhấn <em>Mở phòng thi mới</em> để lấy mã phòng (6 ký tự) chiếu lên bảng cho học sinh cùng thi và theo dõi kết quả trực tiếp.
                  </li>
                  <li>
                    <strong>Xuất báo cáo & Sao lưu:</strong> Vào mục <em>10. Báo cáo thống kê</em> để xuất bảng điểm ra file Excel, và dùng nút <em>Tải xuống bản sao lưu (.json)</em> phía trên định kỳ để lưu trữ an toàn dữ liệu của lớp.
                  </li>
                </ol>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MODAL: ADD / EDIT STUDENT */}
      {showStudentForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveStudent}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              {studentForm.id ? 'Sửa thông tin học sinh' : 'Thêm học sinh mới'}
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mã học sinh (tùy chọn — tự tạo nếu để trống)
              </label>
              <input
                type="text"
                disabled={Boolean(studentForm.id)}
                value={studentForm.student_code}
                onChange={(e) =>
                  setStudentForm({ ...studentForm, student_code: e.target.value.toUpperCase() })
                }
                placeholder="Để trống để hệ thống tự tạo mã"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Họ và tên</label>
              <input
                type="text"
                required
                value={studentForm.full_name}
                onChange={(e) => setStudentForm({ ...studentForm, full_name: e.target.value })}
                placeholder="Ví dụ: Nguyễn Minh Anh"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Khối lớp</label>
                <select
                  value={studentForm.grade}
                  onChange={(e) =>
                    setStudentForm({ ...studentForm, grade: Number(e.target.value) as Grade })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value={1}>Lớp 1</option>
                  <option value={2}>Lớp 2</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên lớp</label>
                <input
                  type="text"
                  required
                  value={studentForm.class_name}
                  onChange={(e) => setStudentForm({ ...studentForm, class_name: e.target.value })}
                  placeholder="1/2"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mật khẩu đăng nhập của học sinh (gồm chữ và số, tùy chọn)
              </label>
              <input
                type="text"
                value={studentForm.pin}
                onChange={(e) => setStudentForm({ ...studentForm, pin: e.target.value })}
                placeholder="Ví dụ: minh123 (hoặc để trống)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowStudentForm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-600 text-white font-bold text-sm cursor-pointer"
              >
                Lưu lại
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD / EDIT QUESTION */}
      {showQuestionForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveQuestion}
            className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-3.5 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              {qForm.id ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Môn</label>
                <select
                  value={qForm.subject}
                  onChange={(e) => setQForm({ ...qForm, subject: e.target.value as Subject })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="toan">Toán</option>
                  <option value="tieng_viet">Tiếng Việt</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Lớp</label>
                <select
                  value={qForm.grade}
                  onChange={(e) => setQForm({ ...qForm, grade: Number(e.target.value) as Grade })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value={1}>Lớp 1</option>
                  <option value={2}>Lớp 2</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mức độ</label>
                <select
                  value={qForm.difficulty}
                  onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value as Difficulty })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="nhan_biet">Nhận biết</option>
                  <option value="thong_hieu">Thông hiểu</option>
                  <option value="van_dung">Vận dụng</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Chủ đề</label>
              <input
                type="text"
                required
                value={qForm.topic}
                onChange={(e) => setQForm({ ...qForm, topic: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nội dung câu hỏi</label>
              <textarea
                rows={2}
                required
                value={qForm.prompt}
                onChange={(e) => setQForm({ ...qForm, prompt: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Đoạn văn đọc hiểu (nếu có)
              </label>
              <textarea
                rows={2}
                value={qForm.passage}
                onChange={(e) => setQForm({ ...qForm, passage: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Các lựa chọn A, B, C, D (ngăn cách bởi dấu |, để trống nếu là câu điền số)
              </label>
              <input
                type="text"
                value={qForm.choicesText}
                onChange={(e) => setQForm({ ...qForm, choicesText: e.target.value })}
                placeholder="Ví dụ: 12 | 13 | 14 | 15"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Đáp án đúng</label>
              <input
                type="text"
                required
                value={qForm.correctAnswer}
                onChange={(e) => setQForm({ ...qForm, correctAnswer: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Lời giải thích</label>
              <textarea
                rows={2}
                value={qForm.explanation}
                onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowQuestionForm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-600 text-white font-bold text-sm cursor-pointer"
              >
                Lưu câu hỏi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: AI QUESTION GENERATOR */}
      {showAiModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleGenerateAIQuestions}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-orange-500" />
              Trợ lý AI Soạn câu hỏi theo Chương trình Tiểu học
            </h3>
            <p className="text-xs text-slate-600">
              Câu hỏi do AI đề xuất sẽ được lưu vào mục "Chờ duyệt AI" để thầy/cô kiểm tra và chỉnh sửa trước khi phát hành cho học sinh.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Môn học</label>
                <select
                  value={aiForm.subject}
                  onChange={(e) => {
                    const sub = e.target.value as Subject;
                    setAiForm({
                      ...aiForm,
                      subject: sub,
                      questionType: sub === 'toan' ? 'math_mcq' : 'mcq',
                    });
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="tieng_viet">Tiếng Việt</option>
                  <option value="toan">Toán học</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Khối lớp</label>
                <select
                  value={aiForm.grade}
                  onChange={(e) => setAiForm({ ...aiForm, grade: Number(e.target.value) as Grade })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value={1}>Lớp 1</option>
                  <option value={2}>Lớp 2</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Chủ đề bài học</label>
              <input
                type="text"
                required
                value={aiForm.topic}
                onChange={(e) => setAiForm({ ...aiForm, topic: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Dạng bài</label>
                <select
                  value={aiForm.questionType}
                  onChange={(e) =>
                    setAiForm({ ...aiForm, questionType: e.target.value as QuestionType })
                  }
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold"
                >
                  {aiForm.subject === 'tieng_viet' ? (
                    <>
                      <option value="mcq">Trắc nghiệm A,B,C,D</option>
                      <option value="fill_phonics">Điền âm/vần</option>
                      <option value="fill_word">Điền từ vào câu</option>
                      <option value="odd_one_out">Tìm từ khác nhóm</option>
                      <option value="order_words">Sắp xếp câu</option>
                      <option value="reading_comp">Đọc hiểu đoạn văn</option>
                    </>
                  ) : (
                    <>
                      <option value="math_mcq">Trắc nghiệm Toán</option>
                      <option value="math_calc_input">Điền kết quả phép tính</option>
                      <option value="math_missing_num">Điền số còn thiếu</option>
                      <option value="math_compare">So sánh &gt;, &lt;, =</option>
                      <option value="math_word_problem">Giải toán có lời văn</option>
                      <option value="math_logic">Tìm quy luật & Logic</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mức độ</label>
                <select
                  value={aiForm.difficulty}
                  onChange={(e) => setAiForm({ ...aiForm, difficulty: e.target.value as Difficulty })}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="nhan_biet">Nhận biết</option>
                  <option value="thong_hieu">Thông hiểu</option>
                  <option value="van_dung">Vận dụng</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Số lượng</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={aiForm.count}
                  onChange={(e) => setAiForm({ ...aiForm, count: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tài liệu / Bộ sách / Ghi chú của giáo viên
              </label>
              <textarea
                rows={2}
                value={aiForm.curriculumNotes}
                onChange={(e) => setAiForm({ ...aiForm, curriculumNotes: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={aiGenerating}
                className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                {aiGenerating ? 'AI đang soạn...' : 'Tạo câu hỏi ngay'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: EDIT ROUND */}
      {editingRound && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch(`/api/rounds/${editingRound.id}`, {
                method: 'PUT',
                body: JSON.stringify(editingRound),
              });
              showToast('ok', 'Đã cập nhật cấu hình vòng thi.');
              setEditingRound(null);
              await loadRounds();
            }}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-extrabold text-slate-900">Cấu hình {editingRound.title}</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tên vòng thi</label>
              <input
                type="text"
                value={editingRound.title}
                onChange={(e) => setEditingRound({ ...editingRound, title: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Số câu hỏi</label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={editingRound.question_count}
                  onChange={(e) =>
                    setEditingRound({ ...editingRound, question_count: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Thời gian (phút)</label>
                <input
                  type="number"
                  min={3}
                  max={90}
                  value={editingRound.duration_minutes}
                  onChange={(e) =>
                    setEditingRound({ ...editingRound, duration_minutes: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Điều kiện mở khóa</label>
              <select
                value={editingRound.unlock_condition}
                onChange={(e) =>
                  setEditingRound({
                    ...editingRound,
                    unlock_condition: e.target.value as RoundConfig['unlock_condition'],
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="open">Mở tự do (Không cần điều kiện)</option>
                <option value="prev_completed">Hoàn thành vòng trước (Bất kể điểm)</option>
                <option value="min_score">Đạt điểm tối thiểu ở vòng trước</option>
              </select>
            </div>
            {editingRound.unlock_condition === 'min_score' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Điểm tối thiểu (/100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editingRound.min_score_to_unlock}
                  onChange={(e) =>
                    setEditingRound({
                      ...editingRound,
                      min_score_to_unlock: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={editingRound.is_locked_override === 1}
                onChange={(e) =>
                  setEditingRound({ ...editingRound, is_locked_override: e.target.checked ? 1 : 0 })
                }
              />
              Tạm khóa vòng thi này
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingRound(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-600 text-white font-bold text-sm cursor-pointer"
              >
                Lưu cấu hình
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD NEW EXPANSION ROUND */}
      {showAddRoundModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiFetch('/api/rounds', {
                  method: 'POST',
                  body: JSON.stringify({
                    subject: roundFilterSubject,
                    grade: roundFilterGrade,
                    ...newRoundForm,
                  }),
                });
                showToast('ok', 'Đã thêm vòng thi mới!');
                setShowAddRoundModal(false);
                await loadRounds();
              } catch (err) {
                showToast('err', err instanceof Error ? err.message : 'Lỗi thêm vòng thi.');
              }
            }}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              Thêm vòng thi mới · {roundFilterSubject === 'toan' ? 'Toán' : 'Tiếng Việt'} Lớp {roundFilterGrade}
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tên vòng thi</label>
              <input
                type="text"
                required
                value={newRoundForm.title}
                onChange={(e) => setNewRoundForm({ ...newRoundForm, title: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả ngắn</label>
              <textarea
                rows={2}
                value={newRoundForm.description}
                onChange={(e) => setNewRoundForm({ ...newRoundForm, description: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Số câu hỏi</label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={newRoundForm.question_count}
                  onChange={(e) =>
                    setNewRoundForm({ ...newRoundForm, question_count: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Thời gian (phút)</label>
                <input
                  type="number"
                  min={3}
                  max={90}
                  value={newRoundForm.duration_minutes}
                  onChange={(e) =>
                    setNewRoundForm({ ...newRoundForm, duration_minutes: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Độ khó ưu tiên</label>
                <select
                  value={newRoundForm.difficulty_profile}
                  onChange={(e) =>
                    setNewRoundForm({ ...newRoundForm, difficulty_profile: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="nhan_biet,thong_hieu">Cơ bản &amp; Thông hiểu</option>
                  <option value="thong_hieu,van_dung">Thông hiểu &amp; Vận dụng</option>
                  <option value="van_dung">Vận dụng nâng cao</option>
                  <option value="mixed">Tổng hợp đa mức độ</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Điểm mở khóa (/100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={newRoundForm.min_score_to_unlock}
                  onChange={(e) =>
                    setNewRoundForm({
                      ...newRoundForm,
                      min_score_to_unlock: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddRoundModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-600 text-white font-bold text-sm cursor-pointer"
              >
                Tạo vòng thi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: REVIEW STUDENT ATTEMPT */}
      {reviewAttempt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900">{reviewAttempt.title}</h3>
                <div className="text-xs text-slate-500 tabular-nums">
                  Điểm: {reviewAttempt.score100}/100 · Đúng {reviewAttempt.correctCount}/
                  {reviewAttempt.totalQuestions}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewAttempt(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Đóng
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3">
              {reviewAttempt.details.map((d, i) => (
                <div
                  key={d.questionId}
                  className={`p-3.5 rounded-xl border text-sm ${
                    d.isCorrect ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/50 border-rose-200'
                  }`}
                >
                  <div className="font-bold text-slate-900">
                    Câu {i + 1}: {d.prompt}
                  </div>
                  <div className="mt-1 text-slate-700">
                    Học sinh chọn:{' '}
                    <span className="font-semibold">
                      {typeof d.userAnswer === 'string'
                        ? d.userAnswer
                        : JSON.stringify(d.userAnswer ?? 'Chưa trả lời')}
                    </span>{' '}
                    · Đáp án đúng:{' '}
                    <span className="font-bold text-emerald-700">
                      {typeof d.correctAnswer === 'string'
                        ? d.correctAnswer
                        : JSON.stringify(d.correctAnswer)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
