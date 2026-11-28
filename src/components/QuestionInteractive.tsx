import React, { useMemo, useState } from 'react';
import { Volume2, RotateCcw, ArrowRight } from 'lucide-react';
import type { Question } from '../types';
import { soundEngine } from '../utils/sound';
import { QuestionVisualBlock } from './QuestionVisuals';

interface QuestionInteractiveProps {
  question: Question;
  answer: unknown;
  onChange: (val: unknown) => void;
  disabled?: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const QuestionInteractive: React.FC<QuestionInteractiveProps> = ({
  question,
  answer,
  onChange,
  disabled = false,
}) => {
  const [selectedLeftPairId, setSelectedLeftPairId] = useState<string | null>(null);
  const qType = question.question_type;
  const opts = question.options || {};

  // Deterministic shuffle of right-hand matching options so pairs aren't aligned 1:1
  const shuffledRightPairs = useMemo(() => {
    const pairs = opts.pairs ?? [];
    return [...pairs].sort((a, b) => {
      const ha = (a.right.length * 13 + question.id * 7) % 17;
      const hb = (b.right.length * 13 + question.id * 7) % 17;
      return ha - hb;
    });
  }, [opts.pairs, question.id]);

  // 1. Reading passage card (if present)
  const renderPassage = () =>
    question.passage ? (
      <div className="mb-5 rounded-2xl bg-amber-50/70 border border-amber-200 p-5">
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-xs font-semibold text-amber-800">Đoạn văn đọc hiểu</span>
          <button
            type="button"
            onClick={() => soundEngine.speakVietnamese(question.passage || '')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            Nghe đọc đoạn văn
          </button>
        </div>
        <p className="text-base sm:text-lg leading-relaxed text-slate-800 font-medium">
          {question.passage}
        </p>
      </div>
    ) : null;

  // 2. Prompt header with Read Aloud button
  const renderPrompt = () => (
    <div className="mb-4 flex items-start justify-between gap-3">
      <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
        {question.prompt}
      </h3>
      <button
        type="button"
        onClick={() => soundEngine.speakVietnamese(question.audio_text || question.prompt)}
        title="Nghe đọc câu hỏi"
        className="shrink-0 w-11 h-11 rounded-xl bg-sky-100 text-sky-700 hover:bg-sky-200 flex items-center justify-center transition-colors cursor-pointer"
      >
        <Volume2 className="w-5 h-5" />
      </button>
    </div>
  );

  // 3. Compare question (>, <, =)
  if (qType === 'math_compare') {
    const selected = typeof answer === 'string' ? answer : '';
    return (
      <div>
        {renderPrompt()}
        <div className="my-6 flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          <div className="min-w-[110px] px-6 py-4 rounded-2xl bg-sky-50 border-2 border-sky-200 text-center text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {opts.leftExpr}
          </div>
          <div className="w-20 h-20 rounded-2xl bg-amber-50 border-2 border-dashed border-amber-400 flex items-center justify-center text-3xl font-extrabold text-amber-700">
            {selected || '?'}
          </div>
          <div className="min-w-[110px] px-6 py-4 rounded-2xl bg-sky-50 border-2 border-sky-200 text-center text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {opts.rightExpr}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
          {(['>', '<', '='] as const).map((sym) => {
            const active = selected === sym;
            return (
              <button
                key={sym}
                type="button"
                disabled={disabled}
                onClick={() => {
                  soundEngine.playClick();
                  onChange(sym);
                }}
                className={`min-h-[64px] rounded-2xl border-2 text-3xl font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-600 border-sky-700 text-white shadow-md scale-[1.02]'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-sky-400 hover:bg-sky-50'
                }`}
              >
                {sym}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. Numeric Input with Kid-Friendly Keypad (math_calc_input / math_missing_num without choices)
  if ((qType === 'math_calc_input' || qType === 'math_missing_num') && (!opts.choices || opts.choices.length === 0)) {
    const val = typeof answer === 'string' ? answer : '';
    const appendDigit = (d: string) => {
      if (disabled) return;
      soundEngine.playClick();
      if (val.length < 6) onChange(val + d);
    };
    return (
      <div>
        {renderPrompt()}
        <div className="max-w-sm mx-auto mt-4">
          <input
            type="text"
            inputMode="numeric"
            disabled={disabled}
            value={val}
            onChange={(e) => onChange(e.target.value.replace(/[^\d-]/g, ''))}
            placeholder="Nhập kết quả..."
            className="w-full text-center text-3xl font-bold tabular-nums py-4 px-5 rounded-2xl border-2 border-sky-300 bg-sky-50/50 text-slate-900 focus:outline-none focus:border-sky-600 focus:bg-white"
          />
          <div className="grid grid-cols-3 gap-2.5 mt-4">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                disabled={disabled}
                onClick={() => appendDigit(d)}
                className="min-h-[52px] rounded-xl bg-white border border-slate-200 text-xl font-bold text-slate-800 hover:bg-sky-50 hover:border-sky-300 active:scale-95 transition-all cursor-pointer tabular-nums"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                soundEngine.playClick();
                onChange('');
              }}
              className="min-h-[52px] rounded-xl bg-orange-50 border border-orange-200 text-sm font-bold text-orange-700 hover:bg-orange-100 transition-colors cursor-pointer"
            >
              Xóa hết
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => appendDigit('0')}
              className="min-h-[52px] rounded-xl bg-white border border-slate-200 text-xl font-bold text-slate-800 hover:bg-sky-50 hover:border-sky-300 active:scale-95 transition-all cursor-pointer tabular-nums"
            >
              0
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                soundEngine.playClick();
                onChange(val.slice(0, -1));
              }}
              className="min-h-[52px] rounded-xl bg-slate-100 border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              ⌫ Lùi
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. Order Words (Vietnamese)
  if (qType === 'order_words') {
    const words = opts.words ?? [];
    const selectedWords = Array.isArray(answer) ? (answer as string[]) : [];

    // Count occurrences used so duplicate words work cleanly
    const usedCounts = new Map<string, number>();
    selectedWords.forEach((w) => usedCounts.set(w, (usedCounts.get(w) ?? 0) + 1));

    const availableList: Array<{ word: string; key: string }> = [];
    const seen = new Map<string, number>();
    words.forEach((w, idx) => {
      const c = seen.get(w) ?? 0;
      seen.set(w, c + 1);
      if (c >= (usedCounts.get(w) ?? 0)) {
        availableList.push({ word: w, key: `${w}-${idx}` });
      }
    });

    return (
      <div>
        {renderPrompt()}
        <div className="mb-4 rounded-2xl bg-sky-50/70 border-2 border-dashed border-sky-300 p-4 min-h-[84px] flex flex-wrap items-center gap-2.5">
          {selectedWords.length === 0 ? (
            <span className="text-slate-400 text-base">
              Nhấn lần lượt từng từ bên dưới để ghép thành câu hoàn chỉnh...
            </span>
          ) : (
            selectedWords.map((w, idx) => (
              <button
                key={`${w}-${idx}`}
                type="button"
                disabled={disabled}
                onClick={() => {
                  soundEngine.playClick();
                  onChange(selectedWords.filter((_, i) => i !== idx));
                }}
                className="px-4 py-2.5 rounded-xl bg-sky-600 text-white font-semibold text-base sm:text-lg shadow-sm hover:bg-sky-700 transition-colors cursor-pointer"
              >
                {w}
              </button>
            ))
          )}
        </div>
        <div className="flex flex-wrap gap-2.5 items-center">
          {availableList.map((item) => (
            <button
              key={item.key}
              type="button"
              disabled={disabled}
              onClick={() => {
                soundEngine.playClick();
                onChange([...selectedWords, item.word]);
              }}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-white border-2 border-slate-200 font-semibold text-base sm:text-lg text-slate-800 hover:border-sky-400 hover:bg-sky-50 transition-all cursor-pointer"
            >
              {item.word}
            </button>
          ))}
          {selectedWords.length > 0 && !disabled && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Xếp lại
            </button>
          )}
        </div>
      </div>
    );
  }

  // 6. Order Numbers (Math)
  if (qType === 'math_order') {
    const numbers = opts.numbers ?? [];
    const selectedNums = Array.isArray(answer) ? (answer as number[]) : [];
    const availableNums = numbers.filter((n) => !selectedNums.includes(n));

    return (
      <div>
        {renderPrompt()}
        <div className="mb-4 rounded-2xl bg-sky-50/70 border-2 border-dashed border-sky-300 p-4 min-h-[84px] flex flex-wrap items-center gap-3">
          {selectedNums.length === 0 ? (
            <span className="text-slate-400 text-base">
              Nhấn các thẻ số bên dưới theo đúng thứ tự yêu cầu...
            </span>
          ) : (
            selectedNums.map((num, idx) => (
              <React.Fragment key={num}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    soundEngine.playClick();
                    onChange(selectedNums.filter((_, i) => i !== idx));
                  }}
                  className="min-w-[64px] min-h-[56px] px-4 rounded-xl bg-sky-600 text-white font-bold text-2xl tabular-nums hover:bg-sky-700 cursor-pointer"
                >
                  {num}
                </button>
                {idx < selectedNums.length - 1 && (
                  <ArrowRight className="w-5 h-5 text-sky-500" />
                )}
              </React.Fragment>
            ))
          )}
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          {availableNums.map((num) => (
            <button
              key={num}
              type="button"
              disabled={disabled}
              onClick={() => {
                soundEngine.playClick();
                onChange([...selectedNums, num]);
              }}
              className="min-w-[72px] min-h-[58px] px-5 rounded-xl bg-white border-2 border-slate-200 font-bold text-2xl text-slate-900 tabular-nums hover:border-sky-400 hover:bg-sky-50 cursor-pointer"
            >
              {num}
            </button>
          ))}
          {selectedNums.length > 0 && !disabled && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Xếp lại
            </button>
          )}
        </div>
      </div>
    );
  }

  // 7. Pair Matching (match_pairs / math_match)
  if (qType === 'match_pairs' || qType === 'math_match') {
    const pairs = opts.pairs ?? [];
    const currentMap =
      typeof answer === 'object' && answer !== null && !Array.isArray(answer)
        ? (answer as Record<string, string>)
        : {};
    const pairColors = [
      'bg-sky-100 border-sky-500 text-sky-900',
      'bg-amber-100 border-amber-500 text-amber-900',
      'bg-emerald-100 border-emerald-500 text-emerald-900',
      'bg-orange-100 border-orange-500 text-orange-900',
    ];

    return (
      <div>
        {renderPrompt()}
        <p className="text-sm text-slate-500 mb-4">
          Bước 1: Nhấn chọn một ô bên trái. Bước 2: Nhấn ô tương ứng bên phải để nối cặp.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-3">
            {pairs.map((p, idx) => {
              const isSelected = selectedLeftPairId === p.id;
              const isMatched = Boolean(currentMap[p.id]);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedLeftPairId(isSelected ? null : p.id);
                  }}
                  className={`w-full min-h-[56px] p-3.5 rounded-xl border-2 text-left font-semibold text-base flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-sky-600 border-sky-700 text-white shadow-sm'
                      : isMatched
                        ? pairColors[idx % pairColors.length]
                        : 'bg-white border-slate-200 text-slate-800 hover:border-sky-300'
                  }`}
                >
                  <span>
                    <span className="font-mono text-xs mr-2 opacity-75">{idx + 1}.</span>
                    {p.left}
                  </span>
                  {currentMap[p.id] && (
                    <span className="text-xs font-bold shrink-0">→ Đã nối</span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="space-y-3">
            {shuffledRightPairs.map((rp) => {
              const matchedLeftIdx = pairs.findIndex((p) => currentMap[p.id] === rp.right);
              const isMatched = matchedLeftIdx !== -1;
              return (
                <button
                  key={rp.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (!selectedLeftPairId) return;
                    soundEngine.playClick();
                    const next = { ...currentMap };
                    // Remove previous assignment of this right value
                    for (const k of Object.keys(next)) {
                      if (next[k] === rp.right) delete next[k];
                    }
                    next[selectedLeftPairId] = rp.right;
                    onChange(next);
                    setSelectedLeftPairId(null);
                  }}
                  className={`w-full min-h-[56px] p-3.5 rounded-xl border-2 text-left font-semibold text-base flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    isMatched
                      ? pairColors[matchedLeftIdx % pairColors.length]
                      : selectedLeftPairId
                        ? 'bg-sky-50 border-sky-300 text-slate-900 hover:bg-sky-100'
                        : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  <span>{rp.right}</span>
                  {isMatched && (
                    <span className="font-mono text-xs font-bold shrink-0">
                      Cặp {matchedLeftIdx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        {Object.keys(currentMap).length > 0 && !disabled && (
          <button
            type="button"
            onClick={() => {
              onChange({});
              setSelectedLeftPairId(null);
            }}
            className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Nối lại từ đầu
          </button>
        )}
      </div>
    );
  }

  // 8. Default Choices (MCQ, fill_phonics, fill_word, match_image, odd_one_out, reading_comp, math_mcq, math_visual, math_word_problem, math_logic)
  const choices = opts.choices ?? [];
  const selectedChoice = typeof answer === 'string' ? answer : '';

  return (
    <div>
      {renderPassage()}
      {renderPrompt()}
      <QuestionVisualBlock visualData={opts.visualData} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4">
        {choices.map((choice, idx) => {
          const isSelected = selectedChoice === choice;
          return (
            <button
              key={`${choice}-${idx}`}
              type="button"
              disabled={disabled}
              onClick={() => {
                soundEngine.playClick();
                onChange(choice);
              }}
              className={`min-h-[60px] p-4 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                isSelected
                  ? 'bg-sky-600 border-sky-700 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-900 hover:border-sky-400 hover:bg-sky-50/70'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl font-bold text-base flex items-center justify-center shrink-0 ${
                  isSelected ? 'bg-white text-sky-700' : 'bg-sky-100 text-sky-800'
                }`}
              >
                {OPTION_LETTERS[idx] || idx + 1}
              </span>
              <span className="text-base sm:text-lg font-semibold leading-snug">{choice}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
