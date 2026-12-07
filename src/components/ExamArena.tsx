import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Medal,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  TrendingUp,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type { AttemptResult, ExamSession } from '../types';
import { apiFetch } from '../utils/api';
import { soundEngine } from '../utils/sound';
import { QuestionInteractive } from './QuestionInteractive';

interface ExamArenaProps {
  session: ExamSession;
  mascotUrl: string;
  onExit: (result?: AttemptResult) => void;
  onRetryWrong?: (wrongTopic: string) => void;
}

function formatAnswerDisplay(ans: unknown): string {
  if (ans === null || ans === undefined || ans === '') return 'Chưa trả lời';
  if (Array.isArray(ans)) return ans.join(' ');
  if (typeof ans === 'object') {
    return Object.entries(ans as Record<string, string>)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' · ');
  }
  return String(ans);
}

export const ExamArena: React.FC<ExamArenaProps> = ({
  session,
  mascotUrl,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [instantChecks, setInstantChecks] = useState<
    Record<number, { isCorrect: boolean; correctAnswer: unknown; explanation: string }>
  >({});
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const exp = new Date(session.expiresAt).getTime();
    return Math.max(10, Math.round((exp - Date.now()) / 1000));
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [soundOn, setSoundOn] = useState(soundEngine.isSoundEnabled());
  const [practiceRetryIds, setPracticeRetryIds] = useState<number[] | null>(null);
  const submittedRef = useRef(false);

  const activeQuestions = useMemo(() => {
    if (!practiceRetryIds) return session.questions;
    return session.questions.filter((q) => practiceRetryIds.includes(q.id));
  }, [session.questions, practiceRetryIds]);

  const currentQuestion = activeQuestions[currentIndex];

  const handleSubmit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<AttemptResult>(`/api/sessions/${session.sessionId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setResult(data);
      if (data.score100 >= 75) {
        soundEngine.playCelebration();
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.6 },
        });
      } else {
        soundEngine.playCorrect();
      }
    } catch (err) {
      submittedRef.current = false;
      setErrorMsg(err instanceof Error ? err.message : 'Không thể nộp bài lúc này.');
    } finally {
      setSubmitting(false);
    }
  }, [answers, session.sessionId]);

  useEffect(() => {
    if (result || session.instantFeedback) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [result, session.instantFeedback, handleSubmit]);

  const handleInstantCheck = async () => {
    if (!currentQuestion) return;
    const ans = answers[String(currentQuestion.id)];
    try {
      const check = await apiFetch<{
        isCorrect: boolean;
        correctAnswer: unknown;
        explanation: string;
      }>(`/api/sessions/${session.sessionId}/check-answer`, {
        method: 'POST',
        body: JSON.stringify({ questionId: currentQuestion.id, answer: ans }),
      });
      setInstantChecks((prev) => ({ ...prev, [currentQuestion.id]: check }));
      if (check.isCorrect) soundEngine.playCorrect();
      else soundEngine.playWrong();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi kiểm tra đáp án.');
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (result) {
    const medalLabel =
      result.medal === 'gold'
        ? 'Huy chương Vàng'
        : result.medal === 'silver'
          ? 'Huy chương Bạc'
          : result.medal === 'bronze'
            ? 'Huy chương Đồng'
            : 'Hoàn thành bài thi';

    const wrongItems = result.details.filter((d) => !d.isCorrect);

    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-200">
            <img
              src={mascotUrl}
              alt="Cú Mèo Tri Thức chúc mừng"
              referrerPolicy="no-referrer"
              className="w-28 h-28 rounded-2xl object-cover border border-sky-200 shrink-0"
            />
            <div className="flex-1 text-center sm:text-left">
              <div className="text-sm font-semibold text-sky-700 mb-1">
                {result.title}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {result.score100 >= 90
                  ? 'Xuất sắc! Em thật tuyệt vời!'
                  : result.score100 >= 75
                    ? 'Làm tốt lắm! Tiếp tục phát huy nhé!'
                    : result.score100 >= 50
                      ? 'Cố gắng rất tốt! Em đang tiến bộ từng ngày!'
                      : 'Đừng nản nhé, hãy xem lại lời giải để giỏi hơn nào!'}
              </h2>
              <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5 text-amber-600">
                  <Medal className="w-5 h-5" />
                  {medalLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-orange-600 tabular-nums">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                  +{result.earnedStars} sao thưởng
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-sky-700 tabular-nums">
                  <Award className="w-5 h-5" />
                  +{result.earnedXp} điểm kinh nghiệm
                </span>
              </div>
            </div>
            <div className="bg-sky-50 border border-sky-200 rounded-2xl px-6 py-4 text-center shrink-0">
              <div className="text-xs font-semibold text-sky-700">ĐIỂM SỐ</div>
              <div className="text-4xl font-extrabold text-sky-700 tabular-nums mt-0.5">
                {result.score100}
                <span className="text-lg font-bold text-slate-500">/100</span>
              </div>
            </div>
          </div>

          {/* 4 summary metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 my-6">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center">
              <div className="text-xs font-semibold text-emerald-700">Số câu đúng</div>
              <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                {result.correctCount}
              </div>
            </div>
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-center">
              <div className="text-xs font-semibold text-rose-700">Số câu sai</div>
              <div className="text-2xl font-extrabold text-rose-700 tabular-nums mt-1">
                {result.wrongCount}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-100 border border-slate-200 p-4 text-center">
              <div className="text-xs font-semibold text-slate-600">Chưa trả lời</div>
              <div className="text-2xl font-extrabold text-slate-700 tabular-nums mt-1">
                {result.unansweredCount}
              </div>
            </div>
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 text-center">
              <div className="text-xs font-semibold text-sky-700">Thời gian làm</div>
              <div className="text-2xl font-extrabold text-sky-700 tabular-nums mt-1">
                {formatTimer(result.durationSeconds)}
              </div>
            </div>
          </div>

          {/* Adaptive Auto-Upgrade & New Round Unlocked Callout */}
          {result.upgradeInfo &&
            (result.upgradeInfo.roundUpgraded ||
              result.upgradeInfo.newRoundUnlocked ||
              result.upgradeInfo.supportNote) && (
              <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-300 p-4 sm:p-5 space-y-2">
                {result.upgradeInfo.roundUpgraded && (
                  <div className="flex items-start gap-3">
                    <TrendingUp className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                    <div className="text-sm text-slate-800">
                      <span className="font-extrabold text-orange-700">
                        Vòng thi tự động nâng cấp lên {result.upgradeInfo.tierLabel}!
                      </span>{' '}
                      Ở lần thi tiếp theo của vòng này, câu hỏi sẽ nâng độ thử thách và thưởng thêm sao theo sự tiến bộ của em.
                    </div>
                  </div>
                )}
                {result.upgradeInfo.newRoundUnlocked && (
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                    <div className="text-sm text-slate-800">
                      <span className="font-extrabold text-sky-800">
                        {result.upgradeInfo.newRoundUnlocked.isNewlyCreated
                          ? `Mở rộng lộ trình mới: ${result.upgradeInfo.newRoundUnlocked.title}!`
                          : `Đã mở khóa: ${result.upgradeInfo.newRoundUnlocked.title}!`}
                      </span>{' '}
                      Em đã sẵn sàng chinh phục vòng thử thách tiếp theo ngay trong Đấu trường.
                    </div>
                  </div>
                )}
                {result.upgradeInfo.supportNote && (
                  <div className="text-sm text-slate-700">
                    <span className="font-bold text-sky-800">Gợi ý từ Trợ lý học tập: </span>
                    {result.upgradeInfo.supportNote}
                  </div>
                )}
              </div>
            )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-slate-200">
            <button
              type="button"
              onClick={() => onExit(result)}
              className="px-6 py-3 rounded-xl bg-sky-600 text-white font-bold hover:bg-sky-700 transition-colors cursor-pointer"
            >
              Quay về Đấu trường
            </button>
            {session.mode === 'practice' && wrongItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  submittedRef.current = false;
                  setResult(null);
                  setPracticeRetryIds(wrongItems.map((w) => w.questionId));
                  setCurrentIndex(0);
                  setInstantChecks({});
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Làm lại {wrongItems.length} câu chưa đúng
              </button>
            )}
          </div>

          {/* Detailed review */}
          <div className="mt-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              Xem lại chi tiết từng câu hỏi & lời giải thích
            </h3>
            <div className="space-y-4">
              {result.details.map((item, idx) => (
                <div
                  key={item.questionId}
                  className={`rounded-2xl border p-4 sm:p-5 ${
                    item.isCorrect
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : 'bg-rose-50/50 border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="font-bold text-slate-900 text-base">
                      Câu {idx + 1}: {item.prompt}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                        item.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {item.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" /> Đúng
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" /> Sai
                        </>
                      )}
                    </span>
                  </div>
                  <div className="mt-2 text-sm text-slate-700 space-y-1">
                    <div>
                      <span className="font-semibold">Câu trả lời của em: </span>
                      <span className={item.isCorrect ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                        {formatAnswerDisplay(item.userAnswer)}
                      </span>
                    </div>
                    {!item.isCorrect && (
                      <div>
                        <span className="font-semibold">Đáp án đúng: </span>
                        <span className="text-emerald-700 font-bold">
                          {formatAnswerDisplay(item.correctAnswer)}
                        </span>
                      </div>
                    )}
                    {item.explanation && (
                      <div className="pt-1 text-slate-600">
                        <span className="font-semibold text-sky-800">Giải thích: </span>
                        {item.explanation}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const answeredCount = activeQuestions.filter(
    (q) => answers[String(q.id)] !== undefined && answers[String(q.id)] !== ''
  ).length;
  const currentCheck = currentQuestion ? instantChecks[currentQuestion.id] : undefined;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Top Quiz Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-sky-700">{session.title}</div>
          <div className="text-sm font-bold text-slate-800 tabular-nums">
            Câu {currentIndex + 1} / {activeQuestions.length} · Đã trả lời {answeredCount}/{activeQuestions.length}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!session.instantFeedback && (
            <div
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-mono font-bold text-base tabular-nums ${
                secondsLeft <= 60
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-sky-100 text-sky-800'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatTimer(secondsLeft)}
            </div>
          )}
          <button
            type="button"
            onClick={() => setSoundOn(soundEngine.toggleSound())}
            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
            title={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {soundOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => onExit()}
            className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            Thoát
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mb-5">
        <div
          className="h-full bg-sky-500 transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / activeQuestions.length) * 100}%` }}
        />
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Main Question Stage */}
      {currentQuestion && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-3">
            <span>{currentQuestion.topic}</span>
            <span aria-hidden="true">·</span>
            <span>
              {currentQuestion.difficulty === 'nhan_biet'
                ? 'Mức độ: Dễ'
                : currentQuestion.difficulty === 'thong_hieu'
                  ? 'Mức độ: Trung bình'
                  : 'Mức độ: Vận dụng'}
            </span>
          </div>

          <QuestionInteractive
            question={currentQuestion}
            answer={answers[String(currentQuestion.id)]}
            disabled={Boolean(currentCheck)}
            onChange={(val) =>
              setAnswers((prev) => ({
                ...prev,
                [String(currentQuestion.id)]: val,
              }))
            }
          />

          {/* Instant Feedback for Practice Mode */}
          {session.instantFeedback && (
            <div className="mt-6 pt-5 border-t border-slate-100">
              {!currentCheck ? (
                <button
                  type="button"
                  onClick={handleInstantCheck}
                  className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-base transition-colors cursor-pointer"
                >
                  Kiểm tra đáp án ngay
                </button>
              ) : (
                <div
                  className={`rounded-2xl p-4 border ${
                    currentCheck.isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="font-bold text-base flex items-center gap-2">
                    {currentCheck.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        Chính xác! Em giỏi quá!
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-rose-600" />
                        Chưa đúng rồi! Đáp án đúng là: {formatAnswerDisplay(currentCheck.correctAnswer)}
                      </>
                    )}
                  </div>
                  {currentCheck.explanation && (
                    <p className="mt-1.5 text-sm leading-relaxed">{currentCheck.explanation}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Navigation Footer */}
          <div className="mt-8 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-slate-100 text-slate-800 font-bold disabled:opacity-40 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
              Câu trước
            </button>

            <div className="flex items-center gap-3">
              {currentIndex < activeQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(activeQuestions.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl bg-sky-600 text-white font-bold hover:bg-sky-700 transition-colors cursor-pointer"
                >
                  Câu tiếp theo
                  <ChevronRight className="w-5 h-5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmit()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Đang chấm điểm...' : 'Nộp bài'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Question Navigator Grid */}
      <div className="mt-5 bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-600">BẢNG CÂU HỎI</span>
          {currentIndex < activeQuestions.length - 1 && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit()}
              className="text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
            >
              Nộp bài sớm →
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {activeQuestions.map((q, idx) => {
            const hasAns =
              answers[String(q.id)] !== undefined && answers[String(q.id)] !== '';
            const isCurr = idx === currentIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`w-9 h-9 rounded-lg font-mono text-sm font-bold transition-colors cursor-pointer tabular-nums ${
                  isCurr
                    ? 'bg-sky-600 text-white ring-2 ring-sky-300'
                    : hasAns
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
