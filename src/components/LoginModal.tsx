import React, { useState } from 'react';
import { Eye, EyeOff, GraduationCap, ShieldCheck, UserPlus, X } from 'lucide-react';
import type { AuthUser, Grade } from '../types';
import { apiFetch, setAuthToken } from '../utils/api';

interface LoginModalProps {
  initialRole: 'student' | 'teacher';
  initialStudentMode?: 'login' | 'register';
  teacherPasswordConfigured: boolean;
  teacherUsername: string;
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  initialRole,
  initialStudentMode = 'login',
  teacherPasswordConfigured,
  teacherUsername,
  onClose,
  onSuccess,
}) => {
  const [role, setRole] = useState<'student' | 'teacher'>(initialRole);
  const [studentMode, setStudentMode] = useState<'login' | 'register'>(initialStudentMode);
  const [studentName, setStudentName] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentGrade, setStudentGrade] = useState<Grade>(1);
  const [showStudentPass, setShowStudentPass] = useState(false);

  const [tUser, setTUser] = useState(teacherUsername || 'giaovien');
  const [tPass, setTPass] = useState('');
  const [tConfirmPass, setTConfirmPass] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = studentName.trim().replace(/\s+/g, ' ');
    const trimmedPass = studentPassword.trim();

    if (studentMode === 'register') {
      if (trimmedName.length < 2) {
        setError('Em hãy nhập tên học sinh (từ 2 ký tự trở lên) nhé!');
        return;
      }
      if (trimmedPass.length < 6 || !/[A-Za-z]/.test(trimmedPass) || !/[0-9]/.test(trimmedPass)) {
        setError('Mật khẩu cần có ít nhất 6 ký tự, gồm cả chữ cái và chữ số (ví dụ: minh123).');
        return;
      }
    }

    setLoading(true);
    try {
      if (studentMode === 'register') {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/student/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName: trimmedName,
            password: trimmedPass,
            grade: studentGrade,
          }),
        });
        setAuthToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/student/login', {
          method: 'POST',
          body: JSON.stringify({
            fullName: trimmedName,
            password: trimmedPass,
          }),
        });
        setAuthToken(res.token);
        onSuccess(res.user);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : studentMode === 'register'
            ? 'Đăng ký thất bại.'
            : 'Đăng nhập thất bại.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (!teacherPasswordConfigured) {
        if (tPass !== tConfirmPass) {
          setError('Mật khẩu xác nhận chưa trùng khớp.');
          setLoading(false);
          return;
        }
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/teacher/claim', {
          method: 'POST',
          body: JSON.stringify({ username: tUser, password: tPass }),
        });
        setAuthToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/teacher/login', {
          method: 'POST',
          body: JSON.stringify({ username: tUser, password: tPass }),
        });
        setAuthToken(res.token);
        onSuccess(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 w-9 h-9 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-xl font-extrabold text-slate-900 mb-4">
          {role === 'student' && studentMode === 'register'
            ? 'Đăng ký tài khoản Học sinh'
            : 'Đăng nhập Đấu trường Tri thức AI'}
        </h2>

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-4">
          <button
            type="button"
            onClick={() => {
              setRole('student');
              setError(null);
            }}
            className={`py-2.5 px-3 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              role === 'student' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Học sinh
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('teacher');
              setError(null);
            }}
            className={`py-2.5 px-3 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              role === 'teacher' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Giáo viên
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {role === 'student' ? (
          <form onSubmit={handleStudentSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2 border-b border-slate-200 pb-3">
              <button
                type="button"
                onClick={() => {
                  setStudentMode('login');
                  setError(null);
                }}
                className={`py-2 px-3 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  studentMode === 'login'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setStudentMode('register');
                  setError(null);
                }}
                className={`py-2 px-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  studentMode === 'register'
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                Đăng ký mới
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {studentMode === 'register' ? 'Tên học sinh (không cần mã số)' : 'Tên học sinh'}
              </label>
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder={
                  studentMode === 'register'
                    ? 'Ví dụ: Nguyễn Minh An'
                    : 'Nhập tên của em (ví dụ: Nguyễn Minh An)'
                }
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-semibold focus:outline-none focus:border-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Mật khẩu (gồm chữ và số)
              </label>
              <div className="relative">
                <input
                  type={showStudentPass ? 'text' : 'password'}
                  required={studentMode === 'register'}
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  placeholder="Ví dụ: minh123"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-11 text-sm font-medium focus:outline-none focus:border-sky-600"
                />
                <button
                  type="button"
                  onClick={() => setShowStudentPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={showStudentPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showStudentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {studentMode === 'register' && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Ít nhất 6 ký tự, gồm cả chữ cái và chữ số (ví dụ: <span className="font-mono font-bold text-slate-700">minh123</span>).
                </p>
              )}
            </div>

            {studentMode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Chọn khối lớp của em
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStudentGrade(1)}
                    className={`py-2.5 rounded-xl border-2 text-sm font-extrabold transition-colors cursor-pointer ${
                      studentGrade === 1
                        ? 'border-sky-600 bg-sky-50 text-sky-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    Học sinh Lớp 1
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentGrade(2)}
                    className={`py-2.5 rounded-xl border-2 text-sm font-extrabold transition-colors cursor-pointer ${
                      studentGrade === 2
                        ? 'border-sky-600 bg-sky-50 text-sky-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    Học sinh Lớp 2
                  </button>
                </div>
              </div>
            )}

            {studentMode === 'login' ? (
              <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-900 leading-relaxed">
                Chưa có tài khoản? Nhấn sang nút <span className="font-bold">Đăng ký mới</span> ở trên — chỉ cần nhập Tên và Mật khẩu gồm chữ và số, không cần mã số học sinh.
              </div>
            ) : (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed">
                Tạo tài khoản chỉ trong 5 giây bằng <span className="font-bold">Tên và Mật khẩu</span> để lưu sao thưởng, huy chương và lịch sử làm bài của riêng em!
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full min-h-[48px] rounded-xl text-white font-bold text-base transition-colors cursor-pointer disabled:opacity-50 ${
                studentMode === 'register'
                  ? 'bg-amber-500 hover:bg-amber-600'
                  : 'bg-sky-600 hover:bg-sky-700'
              }`}
            >
              {loading
                ? 'Đang xử lý...'
                : studentMode === 'register'
                  ? 'Đăng ký & Vào thi ngay'
                  : 'Vào Đấu trường ngay'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleTeacherSubmit} className="space-y-4">
            {!teacherPasswordConfigured && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed">
                <span className="font-bold">Thiết lập lần đầu:</span> Hãy tạo mật khẩu quản trị cho tài khoản giáo viên (tối thiểu 6 ký tự). Mật khẩu được mã hóa an toàn trên máy chủ.
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Tên đăng nhập giáo viên
              </label>
              <input
                type="text"
                required
                value={tUser}
                onChange={(e) => setTUser(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {teacherPasswordConfigured ? 'Mật khẩu giáo viên' : 'Tạo mật khẩu mới'}
              </label>
              <input
                type="password"
                required
                value={tPass}
                onChange={(e) => setTPass(e.target.value)}
                placeholder="Nhập mật khẩu..."
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:border-sky-600"
              />
            </div>
            {!teacherPasswordConfigured && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nhập lại mật khẩu
                </label>
                <input
                  type="password"
                  required
                  value={tConfirmPass}
                  onChange={(e) => setTConfirmPass(e.target.value)}
                  placeholder="Xác nhận mật khẩu..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:border-sky-600"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-base transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading
                ? 'Đang xác thực...'
                : teacherPasswordConfigured
                  ? 'Đăng nhập Quản trị'
                  : 'Kích hoạt tài khoản Giáo viên'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
