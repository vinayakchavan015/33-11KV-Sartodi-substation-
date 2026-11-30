import React, { useEffect, useState } from 'react';
import { Clock, RotateCcw, X, Check } from 'lucide-react';
import { pad2 } from '../../utils/portalStorage';

const HOURS_24 = Array.from({ length: 24 }, (_, i) => pad2(i));
const HOURS_00_TO_24 = Array.from({ length: 25 }, (_, i) => pad2(i));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => pad2(i));

export function getNow24Hm(): string {
  const now = new Date();
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

export function getNow24Hour(): string {
  const now = new Date();
  return `${pad2(now.getHours())}:00`;
}

export function normalizeTo24Hm(raw?: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';

  // Match bare hour "08" or "24"
  const hOnly = s.match(/^(\d{1,2})$/);
  if (hOnly) {
    const h = parseInt(hOnly[1], 10);
    if (!Number.isNaN(h) && h >= 0 && h <= 24) {
      return `${pad2(h === 24 ? 0 : h)}:00`;
    }
    return '';
  }

  // Match optional AM/PM suffix: e.g. "02:30 PM", "12:05 am", "14:30"
  const m = s.match(/^(\d{1,2})\s*:\s*(\d{1,2})(?:\s*(AM|PM|am|pm))?$/);
  if (!m) return '';

  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const mer = m[3]?.toUpperCase();

  if (Number.isNaN(h) || Number.isNaN(min) || min < 0 || min > 59) return '';

  if (mer === 'AM') {
    if (h === 12) h = 0;
  } else if (mer === 'PM') {
    if (h >= 1 && h < 12) h += 12;
  }

  if (h === 24 && min === 0) h = 0;
  if (h < 0 || h > 23) return '';

  return `${pad2(h)}:${pad2(min)}`;
}

export function normalizeTo24HourOnly(raw?: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';

  const hOnly = s.match(/^(\d{1,2})$/);
  if (hOnly) {
    const h = parseInt(hOnly[1], 10);
    if (!Number.isNaN(h) && h >= 0 && h <= 24) return pad2(h);
    return '';
  }

  const m = s.match(/^(\d{1,2})\s*:\s*(\d{1,2})(?:\s*(AM|PM|am|pm))?$/);
  if (!m) return '';

  let h = parseInt(m[1], 10);
  const mer = m[3]?.toUpperCase();
  if (Number.isNaN(h)) return '';

  if (mer === 'AM') {
    if (h === 12) h = 0;
  } else if (mer === 'PM') {
    if (h >= 1 && h < 12) h += 12;
  }

  if (h < 0 || h > 24) return '';
  return pad2(h);
}

// 24-Hour Dual-Ring Analog Clock Dial Constants
// Outer ring: 12 at top, 01..11 clockwise
// Inner ring: 00 at top, 13..23 clockwise
const OUTER_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const INNER_HOURS = [0, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
const DIAL_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function polarPos(index: number, total: number, radius: number, center = 132) {
  const angle = ((index * (360 / total)) - 90) * (Math.PI / 180);
  return {
    x: center + radius * Math.cos(angle),
    y: center + radius * Math.sin(angle)
  };
}

interface ClockModalProps {
  title: string;
  hourOnly: boolean;
  initialHour: number | null;
  initialMinute: number;
  onSelect: (formattedValue: string) => void;
  onClose: () => void;
}

const AnalogClock24Modal: React.FC<ClockModalProps> = ({
  title,
  hourOnly,
  initialHour,
  initialMinute,
  onSelect,
  onClose
}) => {
  const [step, setStep] = useState<'hour' | 'minute'>('hour');
  const [selHour, setSelHour] = useState<number | null>(initialHour);
  const [selMin, setSelMin] = useState<number>(initialMinute);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const DIAL_SIZE = 264;
  const CENTER = DIAL_SIZE / 2;
  const OUTER_R = 104;
  const INNER_R = 66;

  // Determine hand endpoint
  let handEnd: { x: number; y: number } | null = null;
  if (step === 'hour' && selHour !== null) {
    const displayH = selHour === 24 ? 0 : selHour;
    const isOuter = displayH >= 1 && displayH <= 12;
    const idx = isOuter ? OUTER_HOURS.indexOf(displayH) : INNER_HOURS.indexOf(displayH);
    if (idx >= 0) {
      handEnd = polarPos(idx, 12, isOuter ? OUTER_R : INNER_R, CENTER);
    }
  } else if (step === 'minute') {
    handEnd = polarPos(selMin, 60, OUTER_R, CENTER);
  }

  const handleHourPick = (h: number) => {
    setSelHour(h);
    if (hourOnly) {
      // Brief visual feedback so the user sees the clock hand snap, then apply
      window.setTimeout(() => {
        onSelect(`${pad2(h)}:00`);
        onClose();
      }, 110);
    } else {
      setStep('minute');
    }
  };

  const handleMinutePick = (m: number) => {
    setSelMin(m);
  };

  const handleConfirm = () => {
    if (selHour === null) {
      onSelect('');
      onClose();
      return;
    }
    if (hourOnly) {
      onSelect(`${pad2(selHour)}:00`);
    } else {
      const h24 = selHour === 24 ? 0 : selHour;
      onSelect(`${pad2(h24)}:${pad2(selMin)}`);
    }
    onClose();
  };

  const handleNow = () => {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    if (hourOnly) {
      onSelect(`${pad2(h)}:00`);
    } else {
      onSelect(`${pad2(h)}:${pad2(m)}`);
    }
    onClose();
  };

  const handleClear = () => {
    onSelect('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[332px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden text-slate-900 dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-blue-600 dark:bg-blue-700 text-white px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-100 truncate">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{title}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-white/15 transition-colors"
              aria-label="बंद करा"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-2 flex items-end justify-between gap-2">
            <div className="flex items-baseline gap-1 tabular-nums">
              <button
                type="button"
                onClick={() => setStep('hour')}
                className={`text-3xl font-black px-2 py-0.5 rounded-lg transition-colors ${
                  step === 'hour' ? 'bg-white/20 text-white' : 'text-blue-200 hover:bg-white/10'
                }`}
              >
                {selHour !== null ? pad2(selHour) : '--'}
              </button>
              <span className="text-2xl font-black text-blue-200">:</span>
              {hourOnly ? (
                <span className="text-3xl font-black px-1.5 py-0.5 text-blue-100">00</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep('minute')}
                  className={`text-3xl font-black px-2 py-0.5 rounded-lg transition-colors ${
                    step === 'minute' ? 'bg-white/20 text-white' : 'text-blue-200 hover:bg-white/10'
                  }`}
                >
                  {pad2(selMin)}
                </button>
              )}
              <span className="ml-1 text-[11px] font-extrabold tracking-wider text-blue-100">
                HRS (24h)
              </span>
            </div>

            <div className="text-[10px] font-bold text-blue-100 text-right leading-tight">
              {step === 'hour' ? (
                <>
                  बाहेर: 01–12
                  <br />
                  आत: 13–23, 00
                </>
              ) : (
                <>मिनिटे निवडा</>
              )}
            </div>
          </div>
        </div>

        {/* Analog Clock Face */}
        <div className="p-4 flex flex-col items-center space-y-3">
          <div
            className="relative rounded-full bg-slate-100 dark:bg-slate-800/90 border-2 border-slate-200 dark:border-slate-700 select-none shadow-inner"
            style={{ width: DIAL_SIZE, height: DIAL_SIZE }}
          >
            {/* Subtle inner ring guide for 24-hour mode */}
            {step === 'hour' && (
              <div
                className="absolute rounded-full border border-dashed border-slate-300 dark:border-slate-600/80 pointer-events-none"
                style={{
                  width: INNER_R * 2,
                  height: INNER_R * 2,
                  left: CENTER - INNER_R,
                  top: CENTER - INNER_R
                }}
              />
            )}

            {/* SVG Clock Hand & Center Hub */}
            <svg
              width={DIAL_SIZE}
              height={DIAL_SIZE}
              className="absolute inset-0 pointer-events-none"
            >
              {handEnd && (
                <>
                  <line
                    x1={CENTER}
                    y1={CENTER}
                    x2={handEnd.x}
                    y2={handEnd.y}
                    stroke="#2563eb"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx={handEnd.x} cy={handEnd.y} r="17" fill="#2563eb" opacity="0.18" />
                </>
              )}
              <circle cx={CENTER} cy={CENTER} r="4.5" fill="#2563eb" />
            </svg>

            {step === 'hour' ? (
              <>
                {/* Outer Ring: 01 - 12 */}
                {OUTER_HOURS.map((h, idx) => {
                  const pos = polarPos(idx, 12, OUTER_R, CENTER);
                  const isSel = selHour === h;
                  return (
                    <button
                      key={`outer-${h}`}
                      type="button"
                      onClick={() => handleHourPick(h)}
                      style={{ left: pos.x - 17, top: pos.y - 17 }}
                      className={`absolute w-[34px] h-[34px] rounded-full text-xs font-extrabold tabular-nums flex items-center justify-center transition-all ${
                        isSel
                          ? 'bg-blue-600 text-white shadow-md scale-110 ring-2 ring-blue-300'
                          : 'text-slate-800 dark:text-slate-100 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                      }`}
                    >
                      {pad2(h)}
                    </button>
                  );
                })}

                {/* Inner Ring: 00, 13 - 23 */}
                {INNER_HOURS.map((h, idx) => {
                  const pos = polarPos(idx, 12, INNER_R, CENTER);
                  const isSel = selHour === h || (h === 0 && selHour === 24);
                  return (
                    <button
                      key={`inner-${h}`}
                      type="button"
                      onClick={() => handleHourPick(h)}
                      style={{ left: pos.x - 15, top: pos.y - 15 }}
                      className={`absolute w-[30px] h-[30px] rounded-full text-[11px] font-extrabold tabular-nums flex items-center justify-center transition-all ${
                        isSel
                          ? 'bg-indigo-600 text-white shadow-md scale-110 ring-2 ring-indigo-300'
                          : 'text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                      }`}
                    >
                      {pad2(h)}
                    </button>
                  );
                })}
              </>
            ) : (
              /* Minute Ring: 00, 05..55 */
              DIAL_MINUTES.map((m, idx) => {
                const pos = polarPos(idx, 12, OUTER_R, CENTER);
                const isSel = selMin === m;
                return (
                  <button
                    key={`min-${m}`}
                    type="button"
                    onClick={() => handleMinutePick(m)}
                    style={{ left: pos.x - 17, top: pos.y - 17 }}
                    className={`absolute w-[34px] h-[34px] rounded-full text-xs font-extrabold tabular-nums flex items-center justify-center transition-all ${
                      isSel
                        ? 'bg-blue-600 text-white shadow-md scale-110 ring-2 ring-blue-300'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                    }`}
                  >
                    {pad2(m)}
                  </button>
                );
              })
            )}
          </div>

          {/* Fine minute adjuster in HH:MM mode */}
          {!hourOnly && step === 'minute' && (
            <div className="flex items-center justify-center gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setSelMin((m) => (m + 59) % 60)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                -1 मि.
              </button>
              <span className="tabular-nums text-blue-700 dark:text-blue-300 px-2">
                {pad2(selMin)} मिनिटे
              </span>
              <button
                type="button"
                onClick={() => setSelMin((m) => (m + 1) % 60)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                +1 मि.
              </button>
            </div>
          )}

          {/* Extra 24:00 option for MSEDCL hourly logsheets */}
          {hourOnly && (
            <div className="w-full flex items-center justify-between gap-2 text-[11px] bg-slate-50 dark:bg-slate-800/70 rounded-xl px-2.5 py-1.5 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                रात्री २४:०० तासासाठी:
              </span>
              <button
                type="button"
                onClick={() => handleHourPick(24)}
                className={`px-2.5 py-1 rounded-lg font-extrabold tabular-nums transition-colors ${
                  selHour === 24
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 hover:border-blue-500 text-slate-800 dark:text-slate-100'
                }`}
              >
                24:00 HRS
              </button>
            </div>
          )}

          {/* Action Buttons */}
          <div className="w-full flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleNow}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold"
              >
                <Clock className="w-3.5 h-3.5" /> आत्ताची वेळ
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold"
                title="वेळ रिकामी करा"
              >
                <RotateCcw className="w-3.5 h-3.5" /> रिकामा
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-extrabold shadow-sm"
            >
              <Check className="w-3.5 h-3.5" /> ठीक (OK)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface Time24InputProps {
  value: string;
  onChange: (nextVal: string) => void;
  required?: boolean;
  disabled?: boolean;
  compact?: boolean;
  hourOnly?: boolean;
  showNowButton?: boolean;
  useClockPicker?: boolean;
  accent?: 'blue' | 'teal' | 'slate';
  className?: string;
  ariaLabel?: string;
}

export const Time24Input: React.FC<Time24InputProps> = ({
  value,
  onChange,
  required = false,
  disabled = false,
  compact = false,
  hourOnly = false,
  showNowButton = false,
  useClockPicker = true,
  accent = 'blue',
  className = '',
  ariaLabel = '२४ तासाची वेळ'
}) => {
  const [clockOpen, setClockOpen] = useState(false);

  const nowBtnAccent =
    accent === 'teal'
      ? 'bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800'
      : accent === 'slate'
      ? 'bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
      : 'bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';

  const selectCls = compact
    ? 'bg-transparent text-slate-900 dark:text-white text-xs font-bold tabular-nums focus:outline-none cursor-pointer px-1 py-0.5 appearance-none text-center'
    : 'bg-transparent text-slate-900 dark:text-white text-xs font-bold tabular-nums focus:outline-none cursor-pointer px-1 py-1 appearance-none text-center';

  if (hourOnly) {
    const curHour = normalizeTo24HourOnly(value);
    const parsedHour = curHour !== '' ? parseInt(curHour, 10) : null;

    return (
      <div className={`inline-flex items-center gap-1 ${className}`}>
        {useClockPicker ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setClockOpen(true)}
            title="२४ तासाचे घड्याळ उघडून तास निवडा (00 ते 24 HRS)"
            className={`inline-flex items-center gap-1.5 rounded-lg border transition-colors tabular-nums font-extrabold text-xs ${
              compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
            } ${
              curHour
                ? 'border-blue-300 dark:border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 hover:bg-blue-100/80 dark:hover:bg-blue-900/60'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-400'
            } ${disabled ? 'opacity-60 pointer-events-none' : 'cursor-pointer'}`}
          >
            <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{curHour ? `${curHour}:00` : '--:--'}</span>
            <span className="text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
              HRS
            </span>
          </button>
        ) : (
          <div
            title="फक्त तास निवडा (00 ते 24 — तासाच्या अंतराने रीडिंग)"
            className={`inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus-within:ring-2 focus-within:ring-blue-500/40 focus-within:border-blue-500 ${
              compact ? 'px-1.5 py-0.5' : 'px-2 py-1'
            } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
          >
            <select
              aria-label={`${ariaLabel} - तास (00-24)`}
              disabled={disabled}
              required={required}
              value={curHour}
              onChange={(e) => {
                const nextH = e.target.value;
                onChange(nextH ? `${nextH}:00` : '');
              }}
              className={selectCls}
            >
              {!required && <option value="">--</option>}
              {HOURS_00_TO_24.map((h) => (
                <option
                  key={h}
                  value={h}
                  className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  {h}
                </option>
              ))}
            </select>
            <span className="ml-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 select-none">
              HRS
            </span>
          </div>
        )}

        {showNowButton && !disabled && !useClockPicker && (
          <button
            type="button"
            onClick={() => onChange(getNow24Hour())}
            title="आत्ताचा तास भरा (HH:00)"
            className={`inline-flex items-center justify-center rounded-lg border font-bold transition-colors ${
              compact ? 'p-1' : 'px-2 py-1.5'
            } ${nowBtnAccent}`}
          >
            <Clock className="w-3.5 h-3.5" />
          </button>
        )}

        {clockOpen && !disabled && (
          <AnalogClock24Modal
            title={ariaLabel}
            hourOnly
            initialHour={parsedHour}
            initialMinute={0}
            onSelect={onChange}
            onClose={() => setClockOpen(false)}
          />
        )}
      </div>
    );
  }

  const normalized = normalizeTo24Hm(value);
  const [hh, mm] = normalized ? normalized.split(':') : ['', ''];

  const handleHourChange = (nextH: string) => {
    if (!nextH) {
      onChange('');
      return;
    }
    const nextM = mm || '00';
    onChange(`${nextH}:${nextM}`);
  };

  const handleMinuteChange = (nextM: string) => {
    if (!nextM) {
      if (!hh) {
        onChange('');
      } else {
        onChange(`${hh}:00`);
      }
      return;
    }
    const nextH = hh || '00';
    onChange(`${nextH}:${nextM}`);
  };

  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      <div
        title="२४ तासाचे घड्याळ (00:00 ते 23:59 — AM/PM नाही)"
        className={`inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus-within:ring-2 focus-within:ring-blue-500/40 focus-within:border-blue-500 ${
          compact ? 'px-1.5 py-0.5' : 'px-2 py-1'
        } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <select
          aria-label={`${ariaLabel} - तास (00-23)`}
          disabled={disabled}
          required={required}
          value={hh}
          onChange={(e) => handleHourChange(e.target.value)}
          className={selectCls}
        >
          {!required && <option value="">--</option>}
          {HOURS_24.map((h) => (
            <option key={h} value={h} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
              {h}
            </option>
          ))}
        </select>
        <span className="font-black text-slate-500 dark:text-slate-400 select-none text-xs">:</span>
        <select
          aria-label={`${ariaLabel} - मिनिटे (00-59)`}
          disabled={disabled}
          required={required}
          value={mm}
          onChange={(e) => handleMinuteChange(e.target.value)}
          className={selectCls}
        >
          {!required && <option value="">--</option>}
          {MINUTES_60.map((m) => (
            <option key={m} value={m} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
              {m}
            </option>
          ))}
        </select>
        {!compact && (
          <span className="ml-1 text-[9.5px] font-bold text-slate-400 dark:text-slate-500 select-none">
            24h
          </span>
        )}
      </div>

      {showNowButton && !disabled && (
        <button
          type="button"
          onClick={() => (useClockPicker ? setClockOpen(true) : onChange(getNow24Hm()))}
          title={useClockPicker ? '२४ तासाचे घड्याळ उघडून वेळ निवडा' : 'आत्ताची २४-तास वेळ भरा'}
          className={`inline-flex items-center justify-center rounded-lg border font-bold transition-colors ${
            compact ? 'p-1' : 'px-2 py-1.5'
          } ${nowBtnAccent}`}
        >
          <Clock className="w-3.5 h-3.5" />
        </button>
      )}

      {clockOpen && !disabled && (
        <AnalogClock24Modal
          title={ariaLabel}
          hourOnly={false}
          initialHour={hh !== '' ? parseInt(hh, 10) : new Date().getHours()}
          initialMinute={mm !== '' ? parseInt(mm, 10) : new Date().getMinutes()}
          onSelect={onChange}
          onClose={() => setClockOpen(false)}
        />
      )}
    </div>
  );
};
