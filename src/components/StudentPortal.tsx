import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CalendarCheck,
  ChevronRight,
  Clock,
  Compass,
  Lock,
  Medal,
  Play,
  Sparkles,
  Star,
  Trophy,
  Users,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type {
  AttemptResult,
  AttemptSummary,
  AuthUser,
  CustomExam,
  ExamSession,
  Grade,
  LeaderboardEntry,
  RoundConfig,
  Subject,
} from '../types';
import { apiFetch } from '../utils/api';
import { soundEngine } from '../utils/sound';
import { ExamArena } from './ExamArena';

interface StudentPortalProps {
  user: AuthUser;
  onRefreshUser: () => Promise<void>;
  mascotUrl: string;
  vietnameseBannerUrl: string;
  mathBannerUrl: string;
}

type StudentTab = 'arenas' | 'modes' | 'profile' | 'leaderboard';

export const StudentPortal: React.FC<StudentPortalProps> = ({
  user,
  onRefreshUser,
  mascotUrl,
  vietnameseBannerUrl,
  mathBannerUrl,
}) => {
  const [tab, setTab] = useState<StudentTab>('arenas');
  const [selectedGrade, setSelectedGrade] = useState<Grade>(user.grade ?? 1);
  const [selectedSubject, setSelectedSubject] = useState<Subject>('tieng_viet');
  const [rounds, setRounds] = useState<RoundConfig[]>([]);
  const [autoUpgradeEnabled, setAutoUpgradeEnabled] = useState(true);
  const [topics, setTopics] = useState<Array<{ subject: Subject; grade: Grade; topic: string; count: number }>>([]);
  const [customExams, setCustomExams] = useState<CustomExam[]>([]);
  const [activeSession, setActiveSession] = useState<ExamSession | null>(null);

  // Practice filters
  const [practiceTopic, setPracticeTopic] = useState<string>('');
  const [practiceDiff, setPracticeDiff] = useState<string>('all');
  const [practiceCount, setPracticeCount] = useState<number>(10);

  // Mock exam count
  const [mockCount, setMockCount] = useState<number>(20);

  // Contest room
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [roomPreview, setRoomPreview] = useState<{
    contest: { title: string; subject: Subject; grade: Grade; duration_minutes: number; status: string; room_code: string };
    leaderboard: Array<{ rank: number; displayName: string; className: string; score_100: number; correct_count: number; duration_seconds: number }>;
  } | null>(null);

  // Profile & history
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [profileStats, setProfileStats] = useState<{
    totalAttempts: number;
    totalQuestionsDone: number;
    accuracyRate: number;
    weakTopics: Array<{ topic: string; subject: string; accuracy: number; count: number }>;
  }>({ totalAttempts: 0, totalQuestionsDone: 0, accuracyRate: 0, weakTopics: [] });
  const [reviewModal, setReviewModal] = useState<AttemptResult | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<{
    summary: string;
    encouragement: string;
    recommendations: Array<{ subject: string; topic: string; reason: string; suggestedMode: string }>;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Leaderboard
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardHidden, setLeaderboardHidden] = useState(false);
  const [lbSubject, setLbSubject] = useState<string>('all');
  const [lbSort, setLbSort] = useState<string>('score');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const [roundsRes, statsRes, examsRes] = await Promise.all([
        apiFetch<{ rounds: RoundConfig[]; autoUpgradeEnabled?: boolean }>(`/api/rounds?grade=${selectedGrade}`),
        apiFetch<{ topics: Array<{ subject: Subject; grade: Grade; topic: string; count: number }> }>(
          '/api/questions/stats'
        ),
        apiFetch<{ exams: CustomExam[] }>(`/api/exams?grade=${selectedGrade}`),
      ]);
      setRounds(roundsRes.rounds);
      setAutoUpgradeEnabled(roundsRes.autoUpgradeEnabled !== false);
      setTopics(statsRes.topics);
      setCustomExams(examsRes.exams);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải dữ liệu.');
    }
  }, [selectedGrade]);

  const loadProfileData = useCallback(async () => {
    try {
      const res = await apiFetch<{
        attempts: AttemptSummary[];
        stats: {
          totalAttempts: number;
          totalQuestionsDone: number;
          accuracyRate: number;
          weakTopics: Array<{ topic: string; subject: string; accuracy: number; count: number }>;
        };
      }>('/api/attempts/me');
      setAttempts(res.attempts);
      setProfileStats(res.stats);
    } catch {
      // Ignore silent load error
    }
  }, []);

  const loadLeaderboard = useCallback(async () => {
    try {
      const res = await apiFetch<{ hidden: boolean; entries: LeaderboardEntry[] }>(
        `/api/leaderboard?subject=${lbSubject}&grade=${selectedGrade}&sortBy=${lbSort}`
      );
      setLeaderboardHidden(res.hidden);
      setLeaderboard(res.entries);
    } catch {
      // ignore
    }
  }, [lbSubject, lbSort, selectedGrade]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    if (tab === 'profile') void loadProfileData();
    if (tab === 'leaderboard') void loadLeaderboard();
  }, [tab, loadProfileData, loadLeaderboard]);

  const startSession = async (payload: Record<string, unknown>) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const session = await apiFetch<ExamSession>('/api/sessions/start', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setActiveSession(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể bắt đầu bài thi.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReview = async (attemptId: number) => {
    try {
      const res = await apiFetch<AttemptResult>(`/api/attempts/${attemptId}/review`);
      setReviewModal(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải bài làm.');
    }
  };

  const handleCheckRoom = async () => {
    if (!roomCodeInput.trim()) return;
    setErrorMsg(null);
    try {
      const res = await apiFetch<{
        contest: { title: string; subject: Subject; grade: Grade; duration_minutes: number; status: string; room_code: string };
        leaderboard: Array<{ rank: number; displayName: string; className: string; score_100: number; correct_count: number; duration_seconds: number }>;
      }>(`/api/contests/room/${encodeURIComponent(roomCodeInput.trim())}`);
      setRoomPreview(res);
    } catch (err) {
      setRoomPreview(null);
      setErrorMsg(err instanceof Error ? err.message : 'Không tìm thấy phòng thi.');
    }
  };

  const handleRunAiAnalysis = async () => {
    setAiLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<{
        summary: string;
        encouragement: string;
        recommendations: Array<{ subject: string; topic: string; reason: string; suggestedMode: string }>;
      }>('/api/ai/analyze-student', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setAiAnalysis(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể phân tích AI lúc này.');
    } finally {
      setAiLoading(false);
    }
  };

  if (activeSession) {
    return (
      <ExamArena
        session={activeSession}
        mascotUrl={mascotUrl}
        onExit={async () => {
          setActiveSession(null);
          await onRefreshUser();
          await loadWorkspaceData();
          await loadProfileData();
        }}
      />
    );
  }

  const subjectTopics = topics.filter(
    (t) => t.subject === selectedSubject && t.grade === selectedGrade
  );
  const subjectRounds = rounds.filter(
    (r) => r.subject === selectedSubject && r.grade === selectedGrade
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Student Welcome Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 mb-6 flex flex-col lg:flex-row items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <img
            src={mascotUrl}
            alt="Nhân vật hướng dẫn Cú Mèo Tri Thức"
            referrerPolicy="no-referrer"
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-sky-200 shrink-0"
          />
          <div>
            <div className="text-xs font-semibold text-sky-700">
              Xin chào chiến binh tri thức · Lớp {user.className}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {user.displayName}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm font-semibold text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1 text-amber-600">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                {user.stars ?? 0} sao
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-sky-700">
                <Award className="w-4 h-4" />
                {user.xp ?? 0} XP
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Huy chương: {user.goldMedals ?? 0} Vàng / {user.silverMedals ?? 0} Bạc / {user.bronzeMedals ?? 0} Đồng
              </span>
            </div>
          </div>
        </div>

        {/* Grade Switcher & Daily Challenge Quick CTA */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
            {([1, 2] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setSelectedGrade(g);
                  setPracticeTopic('');
                }}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedGrade === g
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lớp {g}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void startSession({ mode: 'daily', grade: selectedGrade })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <CalendarCheck className="w-4 h-4" />
            Thử thách mỗi ngày
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
        {(
          [
            { id: 'arenas', label: 'Vòng thi Nâng cấp', icon: Compass },
            { id: 'modes', label: 'Luyện tập & Thi đấu', icon: Play },
            { id: 'profile', label: 'Thành tích & Lịch sử', icon: Award },
            { id: 'leaderboard', label: 'Bảng xếp hạng', icon: Trophy },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-sky-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: TWO SUBJECT ARENAS + 6 ROUNDS */}
      {tab === 'arenas' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* ĐẤU TRƯỜNG TIẾNG VIỆT */}
            <button
              type="button"
              onClick={() => {
                setSelectedSubject('tieng_viet');
                setPracticeTopic('');
              }}
              className={`text-left rounded-3xl border-2 overflow-hidden bg-white transition-all cursor-pointer ${
                selectedSubject === 'tieng_viet'
                  ? 'border-sky-600 shadow-md'
                  : 'border-slate-200 hover:border-sky-300'
              }`}
            >
              <div className="h-40 bg-sky-100 relative overflow-hidden">
                <img
                  src={vietnameseBannerUrl}
                  alt="Đấu trường Tiếng Việt"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-orange-600">
                    KHU VỰC 1 · LỚP {selectedGrade}
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    ĐẤU TRƯỜNG TIẾNG VIỆT
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Âm vần, chính tả, mở rộng vốn từ, ghép câu & đọc hiểu.
                  </p>
                </div>
                <span
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    selectedSubject === 'tieng_viet'
                      ? 'bg-sky-600 text-white'
                      : 'bg-sky-50 text-sky-700'
                  }`}
                >
                  <BookOpen className="w-5 h-5" />
                </span>
              </div>
            </button>

            {/* ĐẤU TRƯỜNG TOÁN HỌC */}
            <button
              type="button"
              onClick={() => {
                setSelectedSubject('toan');
                setPracticeTopic('');
              }}
              className={`text-left rounded-3xl border-2 overflow-hidden bg-white transition-all cursor-pointer ${
                selectedSubject === 'toan'
                  ? 'border-orange-500 shadow-md'
                  : 'border-slate-200 hover:border-orange-300'
              }`}
            >
              <div className="h-40 bg-amber-100 relative overflow-hidden">
                <img
                  src={mathBannerUrl}
                  alt="Đấu trường Toán học"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-sky-700">
                    KHU VỰC 2 · LỚP {selectedGrade}
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    ĐẤU TRƯỜNG TOÁN HỌC
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Tính nhẩm, so sánh, hình học, đo lường, lời văn & tư duy logic.
                  </p>
                </div>
                <span
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    selectedSubject === 'toan'
                      ? 'bg-orange-500 text-white'
                      : 'bg-orange-50 text-orange-600'
                  }`}
                >
                  <Calculator className="w-5 h-5" />
                </span>
              </div>
            </button>
          </div>

          {/* ADAPTIVE & UNLIMITED ROUNDS GRID */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Lộ trình Vòng thi Tự động Nâng cấp ·{' '}
                  {selectedSubject === 'tieng_viet' ? 'Tiếng Việt' : 'Toán học'} Lớp{' '}
                  {selectedGrade}
                </h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  {autoUpgradeEnabled
                    ? `Hiện có ${subjectRounds.length} vòng thi. Đạt từ 85 điểm để tự động nâng cấp độ khó & mở thêm vòng mới vượt qua Vòng 6!`
                    : `Hiện có ${subjectRounds.length} vòng thi theo cấu hình của giáo viên.`}
                </p>
              </div>
              {autoUpgradeEnabled && subjectRounds.length > 0 && (
                <div className="rounded-2xl bg-sky-50 border border-sky-200 px-4 py-2.5 text-xs font-bold text-sky-800 tabular-nums">
                  Cấp độ cao nhất đang mở: Cấp{' '}
                  {Math.max(...subjectRounds.map((r) => r.adaptive_tier ?? 1))} · Đã mở{' '}
                  {subjectRounds.filter((r) => r.unlocked !== false).length}/{subjectRounds.length} vòng
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjectRounds.map((r) => {
                const isUnlocked = r.unlocked !== false;
                const tier = r.adaptive_tier ?? 1;
                const qCount = r.effective_question_count ?? r.question_count;
                const bonusPct = r.bonus_star_percent ?? 0;
                return (
                  <div
                    key={r.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                      isUnlocked
                        ? tier > 1 || r.round_number > 6
                          ? 'bg-white border-amber-300 hover:border-orange-400 shadow-sm'
                          : 'bg-white border-slate-200 hover:border-sky-400'
                        : 'bg-slate-100/80 border-slate-200 opacity-75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500 mb-2">
                        <span className="tabular-nums">
                          {qCount} câu hỏi · {r.duration_minutes} phút
                        </span>
                        {r.best_score !== null && r.best_score !== undefined && (
                          <span className="text-emerald-700 font-bold tabular-nums">
                            Cao nhất: {r.best_score}/100
                          </span>
                        )}
                      </div>
                      <h4 className="text-lg font-extrabold text-slate-900">{r.title}</h4>
                      {autoUpgradeEnabled && (
                        <div className="mt-1.5 text-xs font-bold text-orange-600 tabular-nums">
                          {r.adaptive_label ?? 'Cấp 1 · Cơ bản'}
                          {bonusPct > 0 ? ` · +${bonusPct}% sao thưởng` : ''}
                        </div>
                      )}
                      <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                        {r.description}
                      </p>
                      {autoUpgradeEnabled && tier > 1 && r.effective_difficulty_label && (
                        <p className="text-xs text-sky-700 font-semibold mt-2">
                          Thích ứng: {r.effective_difficulty_label}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      {isUnlocked ? (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() =>
                            void startSession({
                              mode: 'round',
                              roundId: r.id,
                              grade: selectedGrade,
                            })
                          }
                          className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white font-bold text-sm transition-colors cursor-pointer ${
                            tier > 1 || r.round_number > 6
                              ? 'bg-orange-500 hover:bg-orange-600'
                              : 'bg-sky-600 hover:bg-sky-700'
                          }`}
                        >
                          <Play className="w-4 h-4 fill-current" />
                          {(r.attempts_count ?? 0) > 0
                            ? tier > 1
                              ? `Thử thách ${r.adaptive_label?.split('·')[0].trim()}`
                              : 'Thi lại vòng này'
                            : 'Bắt đầu thi'}
                        </button>
                      ) : (
                        <div className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-200 text-slate-600 font-bold text-xs">
                          <Lock className="w-4 h-4" />
                          {r.is_locked_override
                            ? 'Giáo viên tạm khóa'
                            : r.unlock_condition === 'min_score'
                              ? `Cần ${r.min_score_to_unlock} điểm ở vòng trước`
                              : 'Hoàn thành vòng trước để mở'}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 4 EXAM MODES (PRACTICE, MOCK, CLASS CONTEST, DAILY) */}
      {tab === 'modes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Mode 1: Luyện tập tự do */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6">
            <div className="text-xs font-bold text-sky-700 mb-1">CHẾ ĐỘ 1</div>
            <h3 className="text-xl font-extrabold text-slate-900">Luyện tập tự do</h3>
            <p className="text-sm text-slate-600 mt-1 mb-5">
              Chọn môn, chủ đề và mức độ. Xem đáp án, giải thích ngay và làm lại câu sai.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Môn học</label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'tieng_viet', label: 'Tiếng Việt' },
                      { id: 'toan', label: 'Toán học' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedSubject(s.id);
                        setPracticeTopic('');
                      }}
                      className={`py-2.5 px-3 rounded-xl font-bold text-sm border transition-colors cursor-pointer ${
                        selectedSubject === s.id
                          ? 'bg-sky-600 text-white border-sky-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Chủ đề</label>
                <select
                  value={practiceTopic}
                  onChange={(e) => setPracticeTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900"
                >
                  <option value="">Tất cả chủ đề (Lớp {selectedGrade})</option>
                  {subjectTopics.map((t) => (
                    <option key={t.topic} value={t.topic}>
                      {t.topic} ({t.count} câu)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Mức độ</label>
                  <select
                    value={practiceDiff}
                    onChange={(e) => setPracticeDiff(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    <option value="all">Tất cả mức độ</option>
                    <option value="nhan_biet">Nhận biết (Dễ)</option>
                    <option value="thong_hieu">Thông hiểu (Trung bình)</option>
                    <option value="van_dung">Vận dụng (Nâng cao)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Số câu hỏi</label>
                  <select
                    value={practiceCount}
                    onChange={(e) => setPracticeCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    <option value={5}>5 câu</option>
                    <option value={10}>10 câu</option>
                    <option value={15}>15 câu</option>
                    <option value={20}>20 câu</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void startSession({
                    mode: 'practice',
                    subject: selectedSubject,
                    grade: selectedGrade,
                    topic: practiceTopic,
                    difficulty: practiceDiff,
                    questionCount: practiceCount,
                  })
                }
                className="w-full min-h-[48px] rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base transition-colors cursor-pointer"
              >
                Bắt đầu luyện tập
              </button>
            </div>
          </div>

          {/* Mode 2: Thi thử & Bài giao của giáo viên */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6">
            <div className="text-xs font-bold text-orange-600 mb-1">CHẾ ĐỘ 2</div>
            <h3 className="text-xl font-extrabold text-slate-900">Thi thử có tính giờ</h3>
            <p className="text-sm text-slate-600 mt-1 mb-5">
              Đề thi tạo ngẫu nhiên không lặp câu hỏi, có đồng hồ đếm ngược và tự động nộp bài.
            </p>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Môn thi</label>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value as Subject)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium"
                  >
                    <option value="tieng_viet">Tiếng Việt Lớp {selectedGrade}</option>
                    <option value="toan">Toán học Lớp {selectedGrade}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Số câu & Thời gian</label>
                  <select
                    value={mockCount}
                    onChange={(e) => setMockCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium"
                  >
                    <option value={10}>10 câu · 10 phút</option>
                    <option value={15}>15 câu · 15 phút</option>
                    <option value={20}>20 câu · 20 phút</option>
                    <option value={30}>30 câu · 30 phút</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void startSession({
                    mode: 'mock',
                    subject: selectedSubject,
                    grade: selectedGrade,
                    questionCount: mockCount,
                  })
                }
                className="w-full min-h-[48px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-base transition-colors cursor-pointer"
              >
                Tạo đề thi thử ngay
              </button>

              {customExams.length > 0 && (
                <div className="pt-4 border-t border-slate-200">
                  <div className="text-xs font-bold text-slate-600 mb-2">
                    Đề thi / Bài luyện tập giáo viên giao (Lớp {selectedGrade}):
                  </div>
                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {customExams.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-slate-900 truncate">{ex.title}</div>
                          <div className="text-xs text-slate-500">
                            {ex.subject === 'toan' ? 'Toán' : 'Tiếng Việt'} · {ex.question_ids.length} câu · {ex.duration_minutes} phút
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void startSession({
                              mode: 'mock',
                              examId: ex.id,
                              grade: ex.grade,
                            })
                          }
                          className="px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 cursor-pointer shrink-0"
                        >
                          Làm bài
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mode 3: Thi đấu theo lớp */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6">
            <div className="text-xs font-bold text-sky-700 mb-1">CHẾ ĐỘ 3</div>
            <h3 className="text-xl font-extrabold text-slate-900">Thi đấu theo lớp</h3>
            <p className="text-sm text-slate-600 mt-1 mb-4">
              Nhập mã phòng thi do thầy/cô giáo cung cấp để cùng thi đua với cả lớp!
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                placeholder="Nhập mã phòng (ví dụ: L1-101)"
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-mono font-bold uppercase focus:outline-none focus:border-sky-600"
              />
              <button
                type="button"
                onClick={() => void handleCheckRoom()}
                className="px-4 py-2.5 rounded-xl bg-sky-600 text-white font-bold text-sm hover:bg-sky-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                Tìm phòng
              </button>
            </div>

            {roomPreview && (
              <div className="mt-4 rounded-2xl bg-sky-50 border border-sky-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900">{roomPreview.contest.title}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {roomPreview.contest.subject === 'toan' ? 'Toán' : 'Tiếng Việt'} · Lớp{' '}
                      {roomPreview.contest.grade} · {roomPreview.contest.duration_minutes} phút
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loading || roomPreview.contest.status !== 'active'}
                    onClick={() =>
                      void startSession({
                        mode: 'contest',
                        roomCode: roomPreview.contest.room_code,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                  >
                    {roomPreview.contest.status === 'active' ? 'Vào thi ngay' : 'Đã kết thúc'}
                  </button>
                </div>

                {roomPreview.leaderboard.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-sky-200">
                    <div className="text-xs font-bold text-sky-900 mb-2">
                      Bảng xếp hạng phòng thi:
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {roomPreview.leaderboard.slice(0, 5).map((entry) => (
                        <div
                          key={`${entry.rank}-${entry.displayName}`}
                          className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg"
                        >
                          <span className="font-semibold text-slate-800">
                            #{entry.rank} {entry.displayName} ({entry.className})
                          </span>
                          <span className="font-bold text-sky-700 tabular-nums">
                            {entry.score_100} điểm · {entry.duration_seconds}s
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mode 4: Thử thách mỗi ngày */}
          <div className="bg-amber-50/70 rounded-3xl border border-amber-200 p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-amber-700 mb-1">CHẾ ĐỘ 4</div>
              <h3 className="text-xl font-extrabold text-slate-900">Thử thách mỗi ngày</h3>
              <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                Mỗi ngày một bộ 10 câu hỏi kết hợp cả Toán và Tiếng Việt. Hoàn thành từ 60 điểm trở lên để nhận thưởng thêm{' '}
                <span className="font-bold text-orange-600">+15 sao thưởng</span> đặc biệt!
              </p>
            </div>
            <div className="mt-6">
              <button
                type="button"
                disabled={loading}
                onClick={() => void startSession({ mode: 'daily', grade: selectedGrade })}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-base transition-colors cursor-pointer"
              >
                <CalendarCheck className="w-5 h-5" />
                Tham gia Thử thách hôm nay (Lớp {selectedGrade})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STUDENT PROFILE, HISTORY & AI RECOMMENDATIONS */}
      {tab === 'profile' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">Tổng số lượt làm bài</div>
              <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                {profileStats.totalAttempts}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">Tổng số câu đã làm</div>
              <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                {profileStats.totalQuestionsDone}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">Tỉ lệ trả lời đúng</div>
              <div className="text-2xl font-extrabold text-emerald-600 tabular-nums mt-1">
                {profileStats.accuracyRate}%
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">Huy chương đạt được</div>
              <div className="text-lg font-extrabold text-amber-600 tabular-nums mt-1">
                {user.goldMedals ?? 0}V · {user.silverMedals ?? 0}B · {user.bronzeMedals ?? 0}Đ
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Weak topics & AI tutor */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                Chủ đề cần luyện thêm
              </h3>
              {profileStats.weakTopics.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Chưa phát hiện chủ đề yếu nào. Em hãy làm thêm bài để hệ thống phân tích nhé!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {profileStats.weakTopics.map((wt) => (
                    <div
                      key={`${wt.subject}-${wt.topic}`}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-sm"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{wt.topic}</div>
                        <div className="text-xs text-slate-600">
                          {wt.subject === 'toan' ? 'Toán' : 'Tiếng Việt'}
                        </div>
                      </div>
                      <span className="font-bold text-orange-700 tabular-nums">
                        {wt.accuracy}%
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-slate-200">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleRunAiAnalysis()}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {aiLoading ? 'AI đang phân tích...' : 'Gợi ý luyện tập thông minh bằng AI'}
                </button>

                {aiAnalysis && (
                  <div className="mt-4 rounded-2xl bg-sky-50 border border-sky-200 p-4 text-sm space-y-2.5">
                    <p className="font-semibold text-slate-800">{aiAnalysis.summary}</p>
                    <p className="text-sky-800 font-medium italic">
                      "{aiAnalysis.encouragement}"
                    </p>
                    <div className="space-y-1.5 pt-1">
                      {aiAnalysis.recommendations.map((rec, i) => (
                        <div key={i} className="bg-white rounded-xl p-2.5 border border-sky-100">
                          <div className="font-bold text-slate-900">
                            {rec.subject}: {rec.topic}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {rec.reason} ({rec.suggestedMode})
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Attempt History */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-5">
              <h3 className="text-lg font-extrabold text-slate-900 mb-4">
                Lịch sử làm bài & Xem lại câu sai
              </h3>
              {attempts.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-sm">
                  Em chưa có bài làm nào. Hãy vào Đấu trường Tiếng Việt hoặc Toán học để bắt đầu!
                </div>
              ) : (
                <div className="space-y-3">
                  {attempts.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200 hover:border-sky-300 transition-colors"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-base">{a.title}</div>
                        <div className="text-xs text-slate-500 mt-1 tabular-nums">
                          Đúng {a.correct_count}/{a.total_questions} câu · {a.duration_seconds}s ·{' '}
                          {new Date(a.created_at).toLocaleString('vi-VN')}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right tabular-nums">
                          <div className="text-lg font-extrabold text-sky-700">
                            {a.score_100}/100
                          </div>
                          <div className="text-xs font-semibold text-amber-600">
                            +{a.earned_stars} sao
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleOpenReview(a.id)}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs cursor-pointer"
                        >
                          Xem lại
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PRIVACY-SAFE LEADERBOARD */}
      {tab === 'leaderboard' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                Bảng xếp hạng thi đua · Khối {selectedGrade}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Thông tin cá nhân và điểm chi tiết của các bạn khác được bảo mật.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={lbSubject}
                onChange={(e) => setLbSubject(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              >
                <option value="all">Tất cả môn</option>
                <option value="tieng_viet">Tiếng Việt</option>
                <option value="toan">Toán học</option>
              </select>
              <select
                value={lbSort}
                onChange={(e) => setLbSort(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              >
                <option value="score">Sắp xếp: Tổng điểm</option>
                <option value="correct">Sắp xếp: Số câu đúng</option>
                <option value="stars">Sắp xếp: Số sao thưởng</option>
              </select>
            </div>
          </div>

          {leaderboardHidden ? (
            <div className="py-12 text-center text-slate-500">
              Giáo viên hiện đang tạm ẩn bảng xếp hạng chung.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                    <th className="py-3 px-3">Hạng</th>
                    <th className="py-3 px-3">Học sinh</th>
                    <th className="py-3 px-3">Lớp</th>
                    <th className="py-3 px-3 text-right">Tổng điểm</th>
                    <th className="py-3 px-3 text-right">Câu đúng</th>
                    <th className="py-3 px-3 text-right">Sao thưởng</th>
                    <th className="py-3 px-3 text-right">Huy chương</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {leaderboard.map((entry) => (
                    <tr key={`${entry.rank}-${entry.displayName}`} className="hover:bg-sky-50/50">
                      <td className="py-3 px-3 font-extrabold text-slate-900 tabular-nums">
                        #{entry.rank}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-800">{entry.displayName}</td>
                      <td className="py-3 px-3 text-slate-600">{entry.className}</td>
                      <td className="py-3 px-3 text-right font-bold text-sky-700 tabular-nums">
                        {entry.totalScore}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-700 tabular-nums">
                        {entry.totalCorrect}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-amber-600 tabular-nums">
                        {entry.stars}
                      </td>
                      <td className="py-3 px-3 text-right text-xs font-semibold text-slate-600 tabular-nums">
                        {entry.goldMedals}V / {entry.silverMedals}B / {entry.bronzeMedals}Đ
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* REVIEW MODAL FOR PAST ATTEMPTS */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h4 className="font-extrabold text-lg text-slate-900">{reviewModal.title}</h4>
                <div className="text-xs text-slate-500 tabular-nums">
                  Điểm: {reviewModal.score100}/100 · Đúng {reviewModal.correctCount}/{reviewModal.totalQuestions} câu
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200 cursor-pointer"
              >
                Đóng
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              {reviewModal.details.map((item, idx) => (
                <div
                  key={item.questionId}
                  className={`rounded-2xl border p-4 ${
                    item.isCorrect ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/50 border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 font-bold text-slate-900">
                    <span>
                      Câu {idx + 1}: {item.prompt}
                    </span>
                    {item.isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                  </div>
                  <div className="mt-2 text-sm text-slate-700 space-y-1">
                    <div>
                      Trả lời:{' '}
                      <span className="font-semibold">
                        {Array.isArray(item.userAnswer)
                          ? item.userAnswer.join(' ')
                          : typeof item.userAnswer === 'object' && item.userAnswer !== null
                            ? JSON.stringify(item.userAnswer)
                            : String(item.userAnswer ?? 'Chưa trả lời')}
                      </span>
                    </div>
                    {!item.isCorrect && (
                      <div className="text-emerald-700 font-bold">
                        Đáp án đúng:{' '}
                        {Array.isArray(item.correctAnswer)
                          ? item.correctAnswer.join(' ')
                          : typeof item.correctAnswer === 'object' && item.correctAnswer !== null
                            ? JSON.stringify(item.correctAnswer)
                            : String(item.correctAnswer)}
                      </div>
                    )}
                    {item.explanation && (
                      <div className="text-slate-600">Giải thích: {item.explanation}</div>
                    )}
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
