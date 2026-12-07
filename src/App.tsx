import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  GraduationCap,
  LogOut,
  Music,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppSettings, AuthUser, Grade, Subject } from './types';
import { apiFetch, setAuthToken } from './utils/api';
import { soundEngine } from './utils/sound';
import { LoginModal } from './components/LoginModal';
import { StudentPortal } from './components/StudentPortal';
import { TeacherDashboard } from './components/TeacherDashboard';

const MASCOT_URL = '/src/assets/images/mascot_tutor_owl_1795578504787.jpg';
const VIETNAMESE_BANNER_URL = '/src/assets/images/arena_vietnamese_banner_1795578505347.jpg';
const MATH_BANNER_URL = '/src/assets/images/arena_math_banner_1795578506115.jpg';
const HERO_STAGE_URL = '/src/assets/images/hero_arena_stage_1795578506227.jpg';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loginModalRole, setLoginModalRole] = useState<'student' | 'teacher' | null>(null);
  const [loginStudentMode, setLoginStudentMode] = useState<'login' | 'register'>('login');
  const [teacherPasswordConfigured, setTeacherPasswordConfigured] = useState(true);
  const [teacherUsername, setTeacherUsername] = useState('giaovien');
  const [settings, setSettings] = useState<AppSettings>({
    school_name: 'Trường Tiểu học Phạm Phi Hùng',
    class_label: 'Lớp 1/2',
    teacher_name: 'Giáo viên chủ nhiệm lớp 1/2',
    sound_default: 'true',
    daily_challenge_reward_stars: '15',
    ai_guidelines: '',
    allow_student_leaderboard: 'true',
  });
  const [qCounts, setQCounts] = useState<
    Array<{ subject: Subject; grade: Grade; status: string; count: number }>
  >([]);
  const [soundOn, setSoundOn] = useState(true);
  const [bgmOn, setBgmOn] = useState(false);

  const loadBootstrap = useCallback(async () => {
    try {
      const [statusRes, statsRes] = await Promise.all([
        apiFetch<{
          teacherPasswordConfigured: boolean;
          teacherUsername: string;
          settings: AppSettings;
        }>('/api/auth/status'),
        apiFetch<{
          counts: Array<{ subject: Subject; grade: Grade; status: string; count: number }>;
        }>('/api/questions/stats'),
      ]);
      setTeacherPasswordConfigured(statusRes.teacherPasswordConfigured);
      setTeacherUsername(statusRes.teacherUsername);
      setSettings(statusRes.settings);
      setQCounts(statsRes.counts);
    } catch {
      // Keep graceful defaults
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const refreshCurrentUser = useCallback(async () => {
    try {
      const me = await apiFetch<AuthUser>('/api/auth/me');
      setUser(me);
    } catch {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const handleLogout = () => {
    soundEngine.stopBgm();
    setBgmOn(false);
    setAuthToken(null);
    setUser(null);
  };

  const countApproved = (subject: Subject, grade: Grade) =>
    qCounts.find((c) => c.subject === subject && c.grade === grade && c.status === 'approved')
      ?.count ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-lg sm:text-xl font-extrabold tracking-tight text-sky-700 whitespace-nowrap shrink-0"
          >
            ĐẤU TRƯỜNG TRI THỨC AI
          </a>

          {/* Zone 2: Concise single-line nav links */}
          {!user ? (
            <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
              <a
                href="#arenas"
                className="hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
              >
                Đấu trường
              </a>
              <a
                href="#rounds"
                className="hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
              >
                Lộ trình Vòng thi
              </a>
              <a
                href="#modes"
                className="hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
              >
                Chế độ chơi
              </a>
              <button
                type="button"
                onClick={() => setLoginModalRole('teacher')}
                className="hover:text-orange-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Giáo viên
              </button>
            </nav>
          ) : (
            <div className="hidden md:flex items-center gap-4 text-sm font-semibold text-slate-600">
              <span className="whitespace-nowrap shrink-0">
                {user.role === 'teacher'
                  ? `Quản trị · ${user.displayName}`
                  : `Học sinh · ${user.displayName} (Lớp ${user.className})`}
              </span>
            </div>
          )}

          {/* Zone 3: Single Primary Action (+ sound toggle when inside app) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setBgmOn(soundEngine.toggleBgm())}
                  title={bgmOn ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    bgmOn ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Music className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = soundEngine.toggleSound();
                    setSoundOn(next);
                    if (!next) setBgmOn(false);
                  }}
                  title={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
                  className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                >
                  {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Đăng xuất
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLoginStudentMode('login');
                  setLoginModalRole('student');
                }}
                className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Vào thi ngay
              </button>
            )}
          </div>
        </div>
      </header>

      {/* AUTHENTICATED WORKSPACES */}
      {user?.role === 'student' && (
        <main className="flex-1">
          <StudentPortal
            user={user}
            onRefreshUser={refreshCurrentUser}
            mascotUrl={MASCOT_URL}
            vietnameseBannerUrl={VIETNAMESE_BANNER_URL}
            mathBannerUrl={MATH_BANNER_URL}
          />
        </main>
      )}

      {user?.role === 'teacher' && (
        <main className="flex-1">
          <TeacherDashboard onSettingsUpdated={loadBootstrap} />
        </main>
      )}

      {/* LANDING PAGE (WHEN NOT LOGGED IN) */}
      {!user && (
        <main id="top" className="flex-1">
          {/* HERO SECTION */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                <div className="text-sm font-semibold text-sky-700">
                  {settings.school_name} · {settings.teacher_name}
                </div>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15] text-balance">
                  ĐẤU TRƯỜNG TRI THỨC AI
                </h1>
                <p className="text-lg sm:text-xl font-semibold text-orange-600">
                  “Học vui mỗi ngày – Tự tin chinh phục đỉnh cao tri thức!”
                </p>
                <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                  Sân chơi ôn luyện Toán học và Tiếng Việt dành riêng cho học sinh lớp 1, lớp 2. Rèn luyện tư duy, làm quen thi trực tuyến với lộ trình vòng thi tự động nâng cấp theo tiến bộ, tích lũy sao thưởng và huy chương mỗi ngày.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginStudentMode('login');
                      setLoginModalRole('student');
                    }}
                    className="min-h-[52px] inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base shadow-sm transition-colors cursor-pointer"
                  >
                    <GraduationCap className="w-5 h-5" />
                    Đăng nhập Học sinh
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginStudentMode('register');
                      setLoginModalRole('student');
                    }}
                    className="min-h-[52px] inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-base shadow-sm transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-5 h-5" />
                    Đăng ký ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginModalRole('teacher')}
                    className="min-h-[52px] inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-white hover:bg-orange-50 text-orange-600 border-2 border-orange-300 font-bold text-base transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-5 h-5" />
                    Cổng Giáo viên
                  </button>
                  <button
                    type="button"
                    onClick={() => setBgmOn(soundEngine.toggleBgm())}
                    className="min-h-[52px] inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-sm transition-colors cursor-pointer"
                  >
                    <Music className="w-4 h-4" />
                    {bgmOn ? 'Tắt nhạc' : 'Nghe nhạc'}
                  </button>
                </div>

                {/* Owl Mascot Guide Note */}
                <div className="mt-2 flex items-center gap-4 rounded-2xl bg-white border border-slate-200 p-4 max-w-xl">
                  <img
                    src={MASCOT_URL}
                    alt="Nhân vật hướng dẫn Cú Mèo Tri Thức"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover shrink-0 animate-float-slow"
                  />
                  <div className="text-sm text-slate-700 leading-relaxed">
                    <span className="font-bold text-slate-900">Cú Mèo Tri Thức nhắn nhủ: </span>
                    Chỉ cần đăng ký bằng <span className="font-bold text-sky-700">Tên và Mật khẩu (gồm chữ và số)</span> — không cần mã số học sinh — là em có thể bắt đầu hành trình chinh phục các vòng thi tự động nâng cấp ngay!
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex items-stretch">
                <div className="w-full rounded-3xl overflow-hidden border border-slate-200 bg-sky-100 shadow-sm">
                  <img
                    src={HERO_STAGE_URL}
                    alt="Học sinh tiểu học vui học tại Đấu trường Tri thức AI"
                    referrerPolicy="no-referrer"
                    className="w-full h-full min-h-[280px] object-cover"
                  />
                </div>
              </div>
            </div>

            {/* 4-column Curriculum & Bank Proof Strip */}
            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="text-xs font-semibold text-slate-500">Tiếng Việt Lớp 1 & 2</div>
                <div className="text-2xl font-extrabold text-sky-700 tabular-nums mt-1">
                  {countApproved('tieng_viet', 1) + countApproved('tieng_viet', 2)} câu hỏi
                </div>
                <div className="text-xs text-slate-500 mt-1">8 dạng bài tương tác sinh động</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="text-xs font-semibold text-slate-500">Toán học Lớp 1 & 2</div>
                <div className="text-2xl font-extrabold text-orange-600 tabular-nums mt-1">
                  {countApproved('toan', 1) + countApproved('toan', 2)} câu hỏi
                </div>
                <div className="text-xs text-slate-500 mt-1">9 dạng toán hình ảnh & tư duy</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="text-xs font-semibold text-slate-500">Lộ trình thi đấu</div>
                <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                  6+ Vòng nâng cấp
                </div>
                <div className="text-xs text-slate-500 mt-1">Tự động mở rộng &amp; nâng cấp theo tiến bộ</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="text-xs font-semibold text-slate-500">Trợ lý AI Giáo dục</div>
                <div className="text-2xl font-extrabold text-amber-600 mt-1">
                  Soạn đề & Gợi ý
                </div>
                <div className="text-xs text-slate-500 mt-1">Giáo viên kiểm duyệt trực tiếp</div>
              </div>
            </div>
          </section>

          {/* TWO BIG SUBJECT ARENAS */}
          <section id="arenas" className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="mb-6">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Hai Khu Vực Thi Đấu Chính
              </h2>
              <p className="text-slate-600 mt-1">
                Nội dung được biên soạn riêng cho Chương trình Giáo dục phổ thông Lớp 1 và Lớp 2.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col">
                <img
                  src={VIETNAMESE_BANNER_URL}
                  alt="Khu vực Đấu trường Tiếng Việt"
                  referrerPolicy="no-referrer"
                  className="w-full h-56 object-cover bg-sky-100"
                />
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-sky-700 mb-1">
                      KHU VỰC 1 · LỚP 1 & LỚP 2
                    </div>
                    <h3 className="text-2xl font-extrabold text-slate-900">
                      ĐẤU TRƯỜNG TIẾNG VIỆT
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      Luyện nhận biết âm vần, chính tả, ghép tiếng với tranh, nối câu hỏi – câu trả lời, sắp xếp từ thành câu, tìm từ khác nhóm và đọc hiểu đoạn văn.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoginModalRole('student')}
                    className="mt-5 w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    Khám phá Đấu trường Tiếng Việt
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col">
                <img
                  src={MATH_BANNER_URL}
                  alt="Khu vực Đấu trường Toán học"
                  referrerPolicy="no-referrer"
                  className="w-full h-56 object-cover bg-amber-100"
                />
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-orange-600 mb-1">
                      KHU VỰC 2 · LỚP 1 & LỚP 2
                    </div>
                    <h3 className="text-2xl font-extrabold text-slate-900">
                      ĐẤU TRƯỜNG TOÁN HỌC
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      Rèn luyện đếm số, cộng trừ, bảng nhân chia lớp 2, điền dấu so sánh, xem đồng hồ, đo thước xăng-ti-mét, giải toán có lời văn và tìm quy luật tư duy.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoginModalRole('student')}
                    className="mt-5 w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-colors cursor-pointer"
                  >
                    <Calculator className="w-4 h-4" />
                    Khám phá Đấu trường Toán học
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ADAPTIVE ROUNDS OVERVIEW */}
          <section id="rounds" className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
              Hệ thống Vòng Thi Tự Động Nâng Cấp Theo Tiến Bộ
            </h2>
            <p className="text-slate-600 mb-6">
              Bắt đầu với 6 vòng thi nền tảng và tự động nâng cấp độ khó, mở rộng thêm Vòng 7, Vòng 8, Vòng 9+ khi học sinh đạt kết quả tốt. Giáo viên có thể thêm vòng mới hoặc điều chỉnh bất cứ lúc nào.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { n: 'Vòng 1: KHỞI ĐỘNG', info: '10 câu · 10 phút · Tự nâng cấp Cấp 1 → 5+', desc: 'Kiểm tra kiến thức cơ bản nhẹ nhàng, tự nâng cấp khi đạt điểm cao.' },
                { n: 'Vòng 2: VƯỢT CHƯỚNG NGẠI VẬT', info: '15 câu · 15 phút · Dễ & Trung bình', desc: 'Kết hợp câu hỏi hình ảnh và điền đáp án, ưu tiên củng cố chủ đề yếu.' },
                { n: 'Vòng 3: TĂNG TỐC', info: '20 câu · 20 phút · Trung bình', desc: 'Rèn tính nhanh, tìm từ, tìm quy luật dãy số.' },
                { n: 'Vòng 4: CHINH PHỤC', info: '25 câu · 25 phút · Trung bình & Nâng cao', desc: 'Kết hợp đa dạng các dạng bài tổng hợp.' },
                { n: 'Vòng 5: VỀ ĐÍCH', info: '30 câu · 30 phút · Nâng cao', desc: 'Câu hỏi tư duy logic và giải toán vận dụng.' },
                { n: 'Vòng 6+: TRẠNG NGUYÊN & MỞ RỘNG', info: '30–35 câu · Tự mở Vòng 7, 8, 9+...', desc: 'Vượt qua Vòng 6 tự động mở khóa Vòng Bứt phá, Tinh anh, Siêu trí tuệ và hơn thế nữa!' },
              ].map((r) => (
                <div key={r.n} className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="text-xs font-bold text-sky-700">{r.info}</div>
                  <div className="text-lg font-extrabold text-slate-900 mt-1">{r.n}</div>
                  <p className="text-sm text-slate-600 mt-1.5">{r.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 4 MODES */}
          <section id="modes" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-14">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">
              4 Hình Thức Tổ Chức Thi Linh Hoạt
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { title: '1. Luyện tập tự do', desc: 'Chọn môn, chủ đề, mức độ; xem đáp án và lời giải thích ngay, làm lại câu sai.', icon: Sparkles },
                { title: '2. Thi thử tính giờ', desc: 'Đề ngẫu nhiên từ ngân hàng câu hỏi, đồng hồ đếm ngược, tự động nộp khi hết giờ.', icon: Award },
                { title: '3. Thi đấu theo lớp', desc: 'Giáo viên mở phòng thi với mã riêng, học sinh thi đua và xem xếp hạng trực tiếp.', icon: Trophy },
                { title: '4. Thử thách mỗi ngày', desc: 'Mỗi ngày một bộ câu hỏi mới kết hợp Toán và Tiếng Việt cùng phần thưởng sao.', icon: GraduationCap },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.title} className="bg-white rounded-2xl border border-slate-200 p-5">
                    <Icon className="w-6 h-6 text-orange-500 mb-3" />
                    <h3 className="font-extrabold text-slate-900">{m.title}</h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{m.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      )}

      <footer className="border-t border-slate-200 bg-white py-6 px-4 text-center text-xs text-slate-500">
        {settings.school_name} · {settings.teacher_name} · Đấu trường Tri thức AI (Toán & Tiếng Việt Lớp 1, Lớp 2)
      </footer>

      {loginModalRole && (
        <LoginModal
          initialRole={loginModalRole}
          initialStudentMode={loginStudentMode}
          teacherPasswordConfigured={teacherPasswordConfigured}
          teacherUsername={teacherUsername}
          onClose={() => setLoginModalRole(null)}
          onSuccess={(loggedUser) => {
            setUser(loggedUser);
            setLoginModalRole(null);
            soundEngine.playCorrect();
          }}
        />
      )}
    </div>
  );
}
