import React from 'react';
import type { QuestionOptions } from '../types';

function ItemIcon({ item, index }: { item: string; index: number }) {
  if (item === 'apple') {
    return (
      <svg key={index} viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
        <path d="M24 12 C24 7, 29 5, 31 7" stroke="#15803d" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="29" cy="9" rx="5" ry="2.5" fill="#22c55e" transform="rotate(-20 29 9)" />
        <path
          d="M24 14 C16 12, 9 18, 10 28 C11 38, 18 43, 24 41 C30 43, 37 38, 38 28 C39 18, 32 12, 24 14 Z"
          fill="#ef4444"
          stroke="#b91c1c"
          strokeWidth="2"
        />
        <ellipse cx="17" cy="21" rx="2.5" ry="4.5" fill="#fca5a5" opacity="0.6" transform="rotate(-20 17 21)" />
      </svg>
    );
  }
  if (item === 'star') {
    return (
      <svg key={index} viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
        <polygon
          points="24,4 29.8,16.6 43.5,18.4 33.4,27.9 36,41.6 24,35 12,41.6 14.6,27.9 4.5,18.4 18.2,16.6"
          fill="#facc15"
          stroke="#ca8a04"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (item === 'flower') {
    return (
      <svg key={index} viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <circle
            key={deg}
            cx={24 + 10 * Math.cos((deg * Math.PI) / 180)}
            cy={24 + 10 * Math.sin((deg * Math.PI) / 180)}
            r="6.5"
            fill="#fb7185"
            stroke="#e11d48"
            strokeWidth="1.5"
          />
        ))}
        <circle cx="24" cy="24" r="6" fill="#facc15" stroke="#ca8a04" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg key={index} viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
      <rect x="20" y="10" width="8" height="26" rx="1.5" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
      <polygon points="20,10 24,3 28,10" fill="#fde68a" stroke="#ca8a04" strokeWidth="1.5" />
      <polygon points="22.5,5.5 24,3 25.5,5.5" fill="#1e293b" />
      <rect x="20" y="36" width="8" height="5" rx="1" fill="#fb7185" stroke="#be123c" strokeWidth="1.5" />
    </svg>
  );
}

function ImageWordIllustration({ imageKey }: { imageKey: string }) {
  const wrap = (children: React.ReactNode) => (
    <svg viewBox="0 0 160 120" className="w-44 h-32 mx-auto" aria-hidden="true">
      <rect x="4" y="4" width="152" height="112" rx="16" fill="#f0f9ff" stroke="#bae6fd" strokeWidth="2" />
      {children}
    </svg>
  );

  switch (imageKey) {
    case 'apple':
      return wrap(
        <>
          <path d="M80 34 C80 22, 92 18, 96 22" stroke="#15803d" strokeWidth="4" fill="none" strokeLinecap="round" />
          <ellipse cx="94" cy="25" rx="11" ry="5" fill="#22c55e" transform="rotate(-20 94 25)" />
          <path d="M80 38 C60 32, 44 48, 46 72 C48 94, 65 104, 80 99 C95 104, 112 94, 114 72 C116 48, 100 32, 80 38 Z" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" />
        </>
      );
    case 'sun':
      return wrap(
        <>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line
              key={a}
              x1={80 + 30 * Math.cos((a * Math.PI) / 180)}
              y1={60 + 30 * Math.sin((a * Math.PI) / 180)}
              x2={80 + 44 * Math.cos((a * Math.PI) / 180)}
              y2={60 + 44 * Math.sin((a * Math.PI) / 180)}
              stroke="#f97316"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          ))}
          <circle cx="80" cy="60" r="24" fill="#facc15" stroke="#ea580c" strokeWidth="3" />
          <circle cx="72" cy="56" r="2.5" fill="#7c2d12" />
          <circle cx="88" cy="56" r="2.5" fill="#7c2d12" />
          <path d="M72 66 Q80 73 88 66" stroke="#7c2d12" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      );
    case 'book':
      return wrap(
        <>
          <path d="M30 32 Q55 24 80 36 L80 92 Q55 82 30 88 Z" fill="#ffffff" stroke="#0284c7" strokeWidth="3" />
          <path d="M130 32 Q105 24 80 36 L80 92 Q105 82 130 88 Z" fill="#ffffff" stroke="#0284c7" strokeWidth="3" />
          <line x1="42" y1="48" x2="68" y2="46" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
          <line x1="42" y1="60" x2="68" y2="58" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
          <line x1="92" y1="46" x2="118" y2="48" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
          <line x1="92" y1="58" x2="118" y2="60" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case 'fish':
      return wrap(
        <>
          <polygon points="110,60 134,40 134,80" fill="#fb923c" stroke="#c2410c" strokeWidth="3" strokeLinejoin="round" />
          <ellipse cx="74" cy="60" rx="38" ry="24" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
          <circle cx="52" cy="54" r="4" fill="#0f172a" />
          <path d="M72 48 Q80 60 72 72" stroke="#0284c7" strokeWidth="3" fill="none" />
        </>
      );
    case 'flower':
      return wrap(
        <>
          <line x1="80" y1="64" x2="80" y2="104" stroke="#16a34a" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="66" cy="88" rx="12" ry="6" fill="#22c55e" transform="rotate(-25 66 88)" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <circle
              key={a}
              cx={80 + 18 * Math.cos((a * Math.PI) / 180)}
              cy={50 + 18 * Math.sin((a * Math.PI) / 180)}
              r="11"
              fill="#fb7185"
              stroke="#e11d48"
              strokeWidth="2"
            />
          ))}
          <circle cx="80" cy="50" r="10" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
        </>
      );
    case 'house':
      return wrap(
        <>
          <polygon points="36,58 80,22 124,58" fill="#f97316" stroke="#c2410c" strokeWidth="3" strokeLinejoin="round" />
          <rect x="46" y="58" width="68" height="42" fill="#fef3c7" stroke="#d97706" strokeWidth="3" />
          <rect x="70" y="72" width="20" height="28" fill="#0ea5e9" stroke="#0369a1" strokeWidth="2.5" />
        </>
      );
    case 'pencil':
      return wrap(
        <g transform="rotate(-35 80 60)">
          <rect x="40" y="50" width="76" height="20" rx="2" fill="#facc15" stroke="#ca8a04" strokeWidth="2.5" />
          <polygon points="116,50 136,60 116,70" fill="#fde68a" stroke="#ca8a04" strokeWidth="2.5" />
          <polygon points="128,56 136,60 128,64" fill="#0f172a" />
          <rect x="28" y="50" width="12" height="20" rx="3" fill="#fb7185" stroke="#be123c" strokeWidth="2.5" />
        </g>
      );
    case 'star':
      return wrap(
        <polygon
          points="80,20 91,45 118,48 98,67 103,94 80,81 57,94 62,67 42,48 69,45"
          fill="#facc15"
          stroke="#ca8a04"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
    case 'tree':
      return wrap(
        <>
          <rect x="70" y="64" width="20" height="38" rx="3" fill="#92400e" />
          <circle cx="80" cy="48" r="24" fill="#22c55e" stroke="#15803d" strokeWidth="3" />
          <circle cx="62" cy="58" r="17" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" />
          <circle cx="98" cy="58" r="17" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" />
        </>
      );
    case 'clock':
      return wrap(
        <>
          <circle cx="80" cy="60" r="36" fill="#ffffff" stroke="#0284c7" strokeWidth="4" />
          <line x1="80" y1="60" x2="80" y2="36" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="80" y1="60" x2="100" y2="60" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
          <circle cx="80" cy="60" r="4" fill="#0f172a" />
        </>
      );
    case 'cat':
      return wrap(
        <>
          <polygon points="48,46 56,24 72,40" fill="#fb923c" stroke="#c2410c" strokeWidth="2.5" />
          <polygon points="112,46 104,24 88,40" fill="#fb923c" stroke="#c2410c" strokeWidth="2.5" />
          <circle cx="80" cy="64" r="28" fill="#fdba74" stroke="#c2410c" strokeWidth="3" />
          <circle cx="70" cy="58" r="3.5" fill="#0f172a" />
          <circle cx="90" cy="58" r="3.5" fill="#0f172a" />
          <polygon points="76,66 84,66 80,71" fill="#e11d48" />
          <line x1="40" y1="64" x2="60" y2="66" stroke="#7c2d12" strokeWidth="2" />
          <line x1="40" y1="72" x2="60" y2="71" stroke="#7c2d12" strokeWidth="2" />
          <line x1="120" y1="64" x2="100" y2="66" stroke="#7c2d12" strokeWidth="2" />
          <line x1="120" y1="72" x2="100" y2="71" stroke="#7c2d12" strokeWidth="2" />
        </>
      );
    case 'boat':
      return wrap(
        <>
          <path d="M26 88 Q52 80 80 88 Q108 96 134 88" stroke="#0284c7" strokeWidth="4" fill="none" />
          <polygon points="40,74 120,74 106,90 54,90" fill="#b45309" stroke="#78350f" strokeWidth="2.5" />
          <line x1="80" y1="24" x2="80" y2="74" stroke="#475569" strokeWidth="3" />
          <polygon points="80,26 114,66 80,66" fill="#facc15" stroke="#ca8a04" strokeWidth="2.5" />
        </>
      );
    case 'cloud':
      return wrap(
        <path
          d="M46 80 Q32 80 32 66 Q32 54 44 52 Q48 36 66 36 Q82 36 88 46 Q96 42 106 46 Q122 50 122 66 Q122 80 106 80 Z"
          fill="#ffffff"
          stroke="#38bdf8"
          strokeWidth="3.5"
        />
      );
    case 'moon':
      return wrap(
        <>
          <rect x="4" y="4" width="152" height="112" rx="16" fill="#1e293b" />
          <path d="M92 26 A34 34 0 1 0 112 88 A26 26 0 1 1 92 26 Z" fill="#facc15" />
        </>
      );
    case 'ball':
      return wrap(
        <>
          <circle cx="80" cy="60" r="32" fill="#ffffff" stroke="#0f172a" strokeWidth="3" />
          <polygon points="80,44 92,54 87,68 73,68 68,54" fill="#0284c7" />
          <line x1="80" y1="28" x2="80" y2="44" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="50" y1="52" x2="68" y2="54" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="110" y1="52" x2="92" y2="54" stroke="#0f172a" strokeWidth="2.5" />
        </>
      );
    case 'leaf':
      return wrap(
        <>
          <path d="M40 86 Q44 34 116 32 Q112 86 40 86 Z" fill="#22c55e" stroke="#15803d" strokeWidth="3" />
          <path d="M36 90 Q74 62 114 34" stroke="#14532d" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      );
    case 'cup':
      return wrap(
        <>
          <path d="M104 48 C122 48, 122 76, 104 76" stroke="#0284c7" strokeWidth="5" fill="none" />
          <rect x="52" y="38" width="52" height="54" rx="8" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
        </>
      );
    case 'hat':
      return wrap(
        <>
          <path d="M48 70 C48 38, 112 38, 112 70 Z" fill="#f97316" stroke="#c2410c" strokeWidth="3" />
          <ellipse cx="80" cy="74" rx="46" ry="10" fill="#fb923c" stroke="#c2410c" strokeWidth="3" />
        </>
      );
    case 'bird':
      return wrap(
        <>
          <ellipse cx="78" cy="64" rx="26" ry="18" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
          <circle cx="96" cy="48" r="14" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
          <polygon points="108,46 122,50 108,54" fill="#f97316" />
          <circle cx="99" cy="45" r="2.5" fill="#0f172a" />
          <path d="M62 58 Q74 44 86 60" fill="#bae6fd" stroke="#0284c7" strokeWidth="2.5" />
        </>
      );
    case 'ruler':
      return wrap(
        <>
          <rect x="26" y="44" width="108" height="32" rx="4" fill="#fef08a" stroke="#ca8a04" strokeWidth="3" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <line key={i} x1={34 + i * 11} y1="44" x2={34 + i * 11} y2={i % 2 === 0 ? '58' : '53'} stroke="#713f12" strokeWidth="2" />
          ))}
        </>
      );
    case 'bicycle':
      return wrap(
        <>
          <circle cx="48" cy="76" r="18" fill="none" stroke="#0284c7" strokeWidth="4" />
          <circle cx="112" cy="76" r="18" fill="none" stroke="#0284c7" strokeWidth="4" />
          <polyline points="48,76 74,52 104,52 112,76 74,76 48,76" fill="none" stroke="#f97316" strokeWidth="3.5" strokeLinejoin="round" />
          <line x1="104" y1="52" x2="100" y2="38" stroke="#0f172a" strokeWidth="3" />
          <line x1="74" y1="52" x2="70" y2="42" stroke="#0f172a" strokeWidth="3" />
        </>
      );
    case 'bag':
      return wrap(
        <>
          <path d="M64 34 C64 22, 96 22, 96 34" stroke="#1d4ed8" strokeWidth="4" fill="none" />
          <rect x="46" y="34" width="68" height="62" rx="12" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="3" />
          <rect x="58" y="60" width="44" height="24" rx="6" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
        </>
      );
    case 'duck':
      return wrap(
        <>
          <ellipse cx="74" cy="70" rx="26" ry="18" fill="#facc15" stroke="#ca8a04" strokeWidth="3" />
          <circle cx="96" cy="46" r="14" fill="#facc15" stroke="#ca8a04" strokeWidth="3" />
          <polygon points="108,46 124,50 108,54" fill="#f97316" />
          <circle cx="99" cy="43" r="2.5" fill="#0f172a" />
          <path d="M36 90 Q80 82 124 90" stroke="#0284c7" strokeWidth="3" fill="none" />
        </>
      );
    case 'banana':
    default:
      return wrap(
        <path
          d="M44 82 Q82 96 116 40 Q106 34 98 44 Q78 78 46 72 Z"
          fill="#facc15"
          stroke="#ca8a04"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
  }
}

export function QuestionVisualBlock({ visualData }: { visualData?: QuestionOptions['visualData'] }) {
  if (!visualData) return null;

  if (visualData.kind === 'image_word') {
    return (
      <div className="my-4 flex flex-col items-center justify-center rounded-2xl bg-sky-50/70 p-4 border border-sky-200">
        <ImageWordIllustration imageKey={visualData.imageKey || 'apple'} />
      </div>
    );
  }

  if (visualData.kind === 'count_items') {
    const count = visualData.count ?? 5;
    const secondCount = visualData.secondCount ?? 0;
    const item = visualData.item ?? 'apple';

    if (item === 'apple_plus_star') {
      return (
        <div className="my-4 rounded-2xl bg-sky-50/80 p-4 border border-sky-200 flex flex-wrap items-center justify-center gap-4">
          <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-white border border-slate-200">
            {Array.from({ length: count }).map((_, i) => (
              <ItemIcon key={`a-${i}`} item="apple" index={i} />
            ))}
          </div>
          <span className="text-2xl font-bold text-slate-700">+</span>
          <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-white border border-slate-200">
            {Array.from({ length: secondCount }).map((_, i) => (
              <ItemIcon key={`s-${i}`} item="star" index={i} />
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="my-4 rounded-2xl bg-sky-50/80 p-4 border border-sky-200 flex flex-wrap items-center justify-center gap-2">
        {Array.from({ length: count }).map((_, i) => (
          <ItemIcon key={i} item={item} index={i} />
        ))}
      </div>
    );
  }

  if (visualData.kind === 'shape_identify') {
    const shape = visualData.shape ?? 'square';
    return (
      <div className="my-4 flex items-center justify-center rounded-2xl bg-sky-50/70 p-5 border border-sky-200">
        <svg viewBox="0 0 180 120" className="w-48 h-32" aria-hidden="true">
          {shape === 'square' && (
            <rect x="50" y="20" width="80" height="80" rx="4" fill="#38bdf8" stroke="#0369a1" strokeWidth="4" />
          )}
          {shape === 'circle' && (
            <circle cx="90" cy="60" r="42" fill="#fb923c" stroke="#c2410c" strokeWidth="4" />
          )}
          {shape === 'triangle' && (
            <polygon points="90,16 36,102 144,102" fill="#facc15" stroke="#a16207" strokeWidth="4" strokeLinejoin="round" />
          )}
          {shape === 'rectangle' && (
            <rect x="26" y="28" width="128" height="64" rx="4" fill="#4ade80" stroke="#15803d" strokeWidth="4" />
          )}
        </svg>
      </div>
    );
  }

  if (visualData.kind === 'clock_read') {
    const hour = visualData.hour ?? 3;
    const minute = visualData.minute ?? 0;
    const minuteAngle = minute * 6;
    const hourAngle = (hour % 12) * 30 + minute * 0.5;

    return (
      <div className="my-4 flex items-center justify-center rounded-2xl bg-sky-50/70 p-4 border border-sky-200">
        <svg viewBox="0 0 160 160" className="w-44 h-44" aria-label={`Đồng hồ ${hour} giờ ${minute} phút`}>
          <circle cx="80" cy="80" r="70" fill="#ffffff" stroke="#0284c7" strokeWidth="5" />
          {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num, idx) => {
            const angle = ((idx * 30 - 90) * Math.PI) / 180;
            const x = 80 + 53 * Math.cos(angle);
            const y = 80 + 53 * Math.sin(angle);
            return (
              <text
                key={num}
                x={x}
                y={y + 4}
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fill="#0f172a"
              >
                {num}
              </text>
            );
          })}
          {/* Hour hand */}
          <line
            x1="80"
            y1="80"
            x2={80 + 32 * Math.sin((hourAngle * Math.PI) / 180)}
            y2={80 - 32 * Math.cos((hourAngle * Math.PI) / 180)}
            stroke="#0f172a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Minute hand */}
          <line
            x1="80"
            y1="80"
            x2={80 + 48 * Math.sin((minuteAngle * Math.PI) / 180)}
            y2={80 - 48 * Math.cos((minuteAngle * Math.PI) / 180)}
            stroke="#f97316"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="80" cy="80" r="4.5" fill="#0284c7" />
        </svg>
      </div>
    );
  }

  if (visualData.kind === 'ruler_measure') {
    const cm = visualData.cm ?? 7;
    const maxCm = 13;
    const startX = 24;
    const pxPerCm = 24;
    const pencilWidth = cm * pxPerCm;

    return (
      <div className="my-4 flex items-center justify-center rounded-2xl bg-sky-50/70 p-4 border border-sky-200 overflow-x-auto">
        <svg viewBox="0 0 360 110" className="w-full max-w-md h-28" aria-label={`Bút chì dài ${cm} cm`}>
          {/* Pencil */}
          <rect
            x={startX}
            y="18"
            width={Math.max(20, pencilWidth - 14)}
            height="18"
            rx="2"
            fill="#facc15"
            stroke="#a16207"
            strokeWidth="2"
          />
          <polygon
            points={`${startX + Math.max(20, pencilWidth - 14)},18 ${startX + pencilWidth},27 ${startX + Math.max(20, pencilWidth - 14)},36`}
            fill="#fde68a"
            stroke="#a16207"
            strokeWidth="2"
          />
          <polygon
            points={`${startX + pencilWidth - 5},24 ${startX + pencilWidth},27 ${startX + pencilWidth - 5},30`}
            fill="#0f172a"
          />
          {/* Dashed guide lines */}
          <line x1={startX} y1="36" x2={startX} y2="52" stroke="#0284c7" strokeDasharray="3,3" strokeWidth="1.5" />
          <line x1={startX + pencilWidth} y1="27" x2={startX + pencilWidth} y2="52" stroke="#ef4444" strokeDasharray="3,3" strokeWidth="1.5" />
          {/* Ruler */}
          <rect x="14" y="52" width="332" height="40" rx="4" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
          {Array.from({ length: maxCm + 1 }).map((_, i) => {
            const x = startX + i * pxPerCm;
            return (
              <g key={i}>
                <line x1={x} y1="52" x2={x} y2="68" stroke="#0f172a" strokeWidth="2" />
                {i < maxCm && (
                  <line x1={x + pxPerCm / 2} y1="52" x2={x + pxPerCm / 2} y2="61" stroke="#64748b" strokeWidth="1.2" />
                )}
                <text x={x} y="84" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                  {i}
                </text>
              </g>
            );
          })}
          <text x="342" y="84" textAnchor="end" fontSize="10" fontWeight="700" fill="#0369a1">
            cm
          </text>
        </svg>
      </div>
    );
  }

  return null;
}
