import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Lock,
  Maximize2,
  Minimize2,
  Printer
} from 'lucide-react';
import { NameplateCategory, SubstationRecord, SwitchState } from '../../types/portal';
import { getTodayStr } from '../../data/sartodiMasterData';
import { dmyFull } from '../../utils/portalStorage';

interface SldViewProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  canDownloadPdf: boolean;
  onPdfLocked: () => void;
  onBack: () => void;
  onToggleSwitch: (key: keyof SwitchState) => void;
  onOpenNameplate: (cat: NameplateCategory, id: string) => void;
  onNotify: (msg: string, type?: 'success' | 'warn' | 'error') => void;
}

const SvgIso: React.FC<{
  x: number;
  y: number;
  color: string;
  closed: boolean;
  label?: string;
}> = ({ x, y, color, closed, label }) => (
  <g>
    <circle cx={x} cy={y - 10} r="3.2" fill={color} />
    <circle cx={x} cy={y + 10} r="3.2" fill={color} />
    {closed ? (
      <line x1={x} y1={y - 10} x2={x} y2={y + 10} stroke="#10b981" strokeWidth="3" />
    ) : (
      <line x1={x} y1={y + 10} x2={x + 11} y2={y - 8} stroke="#f97316" strokeWidth="2.8" />
    )}
    {label && (
      <text x={x + 15} y={y + 4} fill="#cbd5e1" fontSize="9.5" fontWeight="700">
        {label}
      </text>
    )}
  </g>
);

const SvgLa: React.FC<{
  x: number;
  y: number;
  side: 'left' | 'right';
  label: string;
}> = ({ x, y, side, label }) => {
  const dir = side === 'left' ? -1 : 1;
  const bx = x + dir * 26;
  const gx = x + dir * 42;
  return (
    <g>
      <line x1={x} y1={y} x2={bx} y2={y} stroke="#94a3b8" strokeWidth="2" />
      <rect
        x={bx - 5}
        y={y - 9}
        width="10"
        height="18"
        rx="2"
        fill="#1e293b"
        stroke="#38bdf8"
        strokeWidth="1.6"
      />
      <line x1={bx} y1={y + 9} x2={bx} y2={y + 17} stroke="#94a3b8" strokeWidth="1.6" />
      <line x1={bx - 7} y1={y + 17} x2={bx + 7} y2={y + 17} stroke="#22c55e" strokeWidth="1.8" />
      <line x1={bx - 4} y1={y + 21} x2={bx + 4} y2={y + 21} stroke="#22c55e" strokeWidth="1.5" />
      <text
        x={gx}
        y={y + 4}
        textAnchor={side === 'left' ? 'end' : 'start'}
        fill="#7dd3fc"
        fontSize="9.2"
        fontWeight="800"
      >
        {label}
      </text>
    </g>
  );
};

export const SldView: React.FC<SldViewProps> = ({
  sub,
  isAdmin,
  canDownloadPdf,
  onPdfLocked,
  onBack,
  onToggleSwitch,
  onOpenNameplate,
  onNotify
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState<number | 'fit'>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const rawSw = (sub.switches ?? {}) as Partial<SwitchState>;
  const sw: SwitchState = {
    pt33GodClosed: rawSw.pt33GodClosed ?? true,
    goCouplerClosed: rawSw.goCouplerClosed ?? false,
    capLeftOn: rawSw.capLeftOn ?? true,
    capRightOn: rawSw.capRightOn ?? true,
    byp_205_206: rawSw.byp_205_206 ?? false,
    byp_204_205: rawSw.byp_204_205 ?? false,
    byp_202_203: rawSw.byp_202_203 ?? false,
    byp_201_202: rawSw.byp_201_202 ?? false
  };
  const red = '#ef4444';
  const blue = '#38bdf8';
  const amber = '#facc15';
  const boxBg = '#0f172a';

  const handleSwitchClick = (key: keyof SwitchState, label: string) => {
    if (!isAdmin) {
      onNotify(
        `सदस्य व्यू: ${label} सध्या ${sw[key] ? 'ON (CLOSED)' : 'OFF (OPEN)'} आहे. बदलण्यासाठी ॲडमिन लॉगिन करा.`,
        'warn'
      );
      return;
    }
    onToggleSwitch(key);
  };

  const scrollSld = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && wrapperRef.current) {
        await wrapperRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  const handlePrintSldPdf = () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    document.body.classList.add('print-sld');
    const cleanup = () => {
      document.body.classList.remove('print-sld');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  const feeders = [
    { bay: '206', x: 310, title: '11 kV SPARE बे (206)', sub: 'Spare Bay • MF: 40', spare: true },
    { bay: '205', x: 495, title: '11 kV सफाळा फिडर (205)', sub: 'S/N: M32450003003 • MF: 40', spare: false },
    { bay: '204', x: 675, title: '11 kV DFCCIL Express (204)', sub: 'S/N: M32450003452 • MF: 40', spare: false },
    { bay: '203', x: 925, title: '11 kV नवघर फिडर (203)', sub: 'S/N: M32450003001 • MF: 40', spare: false },
    { bay: '202', x: 1110, title: '11 kV SPARE बे (202)', sub: 'Spare Bay • MF: 40', spare: true },
    { bay: '201', x: 1295, title: '11 kV पारगाव फिडर (201)', sub: 'S/N: M32450003002 • MF: 40', spare: false }
  ];

  const bypassPairs: {
    x1: number;
    x2: number;
    y: number;
    key: keyof SwitchState;
    label: string;
  }[] = [
    { x1: 310, x2: 495, y: 796, key: 'byp_205_206', label: 'Bypass 205↔206' },
    { x1: 495, x2: 675, y: 844, key: 'byp_204_205', label: 'Bypass 204↔205' },
    { x1: 925, x2: 1110, y: 796, key: 'byp_202_203', label: 'Bypass 202↔203' },
    { x1: 1110, x2: 1295, y: 844, key: 'byp_201_202', label: 'Bypass 201↔202' }
  ];

  return (
    <section id="view-sld" className="space-y-4">
      {/* Top Toolbar (Matching index_1.html layout + PDF Download button) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 text-xs font-extrabold px-3 py-2 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>मुख्य मेन्यू (Back to Home)</span>
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              सिंगल लाईन डायग्राम (SLD) — {sub.name} ({sub.code})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAdmin
                ? 'ॲडमिन व्यू: उपकरणावर क्लिक करून नेमप्लेट संपादन करा किंवा G.O.D. / बायपास स्विच ON/OFF करा'
                : 'सदस्य व्यू: उपकरणावर क्लिक करून नेमप्लेट माहिती पहा (स्विच बदलण्यासाठी ॲडमिन लॉगिन करा)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => scrollSld(-320)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> डावीकडे
          </button>
          <button
            type="button"
            onClick={() => scrollSld(320)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold"
          >
            उजवीकडे <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setZoom('fit')}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold ${
              zoom === 'fit'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            Fit
          </button>

          {[0.75, 1, 1.25].map((zVal) => (
            <button
              key={zVal}
              type="button"
              onClick={() => setZoom(zVal)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold ${
                zoom === zVal
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {Math.round(zVal * 100)}%
            </button>
          ))}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'सामान्य' : 'पूर्ण स्क्रीन'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintSldPdf}
            title={
              canDownloadPdf
                ? 'SLD PDF डाउनलोड / प्रिंट करा'
                : 'PDF डाउनलोडसाठी ॲडमिनची परवानगी आवश्यक आहे'
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold shadow-sm ${
              canDownloadPdf
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
            }`}
          >
            {canDownloadPdf ? (
              <>
                <Printer className="w-3.5 h-3.5" />
                <span>SLD PDF डाउनलोड / प्रिंट</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>SLD PDF (ॲडमिन परवानगी आवश्यक)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main SLD Surface Card (#sldWrapper matching index_1.html) */}
      <div
        ref={wrapperRef}
        id="sldWrapper"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-sm"
      >
        {/* Print-only Official MSEDCL Header */}
        <div className="print-only-block text-center border-b-2 border-slate-800 pb-1.5 mb-2">
          <div className="text-[11px] font-bold tracking-wide uppercase text-slate-900">
            MAHARASHTRA STATE ELECTRICITY DISTRIBUTION CO. LTD. (MSEDCL)
          </div>
          <div className="text-sm font-extrabold text-slate-900">
            {sub.name} (CODE: {sub.code}) — SINGLE LINE DIAGRAM (SLD)
          </div>
          <div className="text-[10px] font-semibold text-slate-700 flex justify-between px-1 mt-0.5">
            <span>{sub.division}</span>
            <span>प्रिंट दिनांक: {dmyFull(getTodayStr())}</span>
          </div>
        </div>

        {/* Exact Legend Bar from index_1.html */}
        <div className="no-print flex flex-wrap items-center gap-4 text-xs font-bold mb-3 px-3 py-2 rounded-[10px] bg-[#0f172a] text-[#e2e8f0]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#ef4444] inline-block" /> 33 kV लाईन / बस
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#38bdf8] inline-block" /> 11 kV लाईन / बस
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#10b981] inline-block" /> स्विच / VCB ON
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#f97316] inline-block" /> G.O.D. / बायपास OFF
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#c084fc] inline-block" /> 11 kV UG केबल / क्युबिकल
          </span>
          <span className="text-[#fde047] ml-auto">
            मोबाईलवर डावीकडे-उजवीकडे स्लाईड करा ↔
          </span>
        </div>

        {/* Exact Horizontal-Scroll Full-Height Blueprint Container from index_1.html */}
        <div
          ref={scrollRef}
          id="sldCanvasWrap"
          className="w-full overflow-x-auto rounded-xl border border-slate-700 bg-[#070d19]"
        >
          <div
            id="sldZoomInner"
            style={
              zoom === 'fit'
                ? { width: '100%' }
                : {
                    width: `${Math.round(1580 * zoom)}px`,
                    height: `${Math.round(1146 * zoom)}px`
                  }
            }
            className="mx-auto"
          >
            <svg
              id="sldSvg"
              width={zoom === 'fit' ? '100%' : Math.round(1580 * zoom)}
              height={zoom === 'fit' ? undefined : Math.round(1146 * zoom)}
              viewBox="0 0 1580 1146"
              xmlns="http://www.w3.org/2000/svg"
              className="block select-none max-w-none"
              style={
                zoom === 'fit'
                  ? { background: '#070d19', width: '100%', height: 'auto' }
                  : {
                      background: '#070d19',
                      width: `${Math.round(1580 * zoom)}px`,
                      height: `${Math.round(1146 * zoom)}px`,
                      minWidth: `${Math.round(1580 * zoom)}px`
                    }
              }
            >
              {/* Title Header */}
              <rect x="20" y="14" width="1540" height="34" rx="8" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" />
              <text x="790" y="36" textAnchor="middle" fill="#f8fafc" fontSize="14" fontWeight="800">
                SINGLE LINE DIAGRAM (SLD) — {sub.name.toUpperCase()} | CODE: {sub.code}
              </text>

              {/* TOP LEFT: 33 KV SPARE INCOMER */}
              <line x1="435" y1="62" x2="435" y2="245" stroke={red} strokeWidth="4" strokeDasharray="9,5" />
              <g
                className="sld-node"
                onClick={() => onNotify('33 kV Spare Incomer — फक्त LA व Isolator (CT/PT नाही)', 'warn')}
              >
                <rect x="275" y="60" width="320" height="23" rx="5" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
                <text x="435" y="75" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="800">
                  33 kV Spare Incomer (स्पेअर इनकमर — No CT/PT)
                </text>
              </g>
              <SvgLa x={435} y={114} side="left" label="33kV L.A." />
              <SvgIso x={435} y={178} color={red} closed={false} label="Spare Isolator (OPEN)" />

              {/* TOP RIGHT: 33 KV SAPHALE MAIN INCOMER */}
              <line x1="1030" y1="62" x2="1030" y2="245" stroke={red} strokeWidth="4" />
              <g className="sld-node" onClick={() => onOpenNameplate('cts', 'ct_33main')}>
                <rect x="855" y="60" width="350" height="23" rx="5" fill="#450a0a" stroke={red} strokeWidth="1.6" />
                <text x="1030" y="75" textAnchor="middle" fill="#fecaca" fontSize="11" fontWeight="800">
                  33 kV सफाळे मेन इनकमर (Meter: M32450021966)
                </text>
              </g>
              <SvgLa x={1030} y={98} side="left" label="33kV L.A." />
              <g className="sld-node" onClick={() => onOpenNameplate('cts', 'ct_33main')}>
                <circle cx="1030" cy="129" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <circle cx="1030" cy="139" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <rect x="812" y="117" width="198" height="33" rx="5" fill={boxBg} stroke={amber} strokeWidth="1.4" />
                <text x="911" y="131" textAnchor="middle" fill="#fef08a" fontSize="9.8" fontWeight="700">
                  33 kV Incomer C.T. (R-Y-B)
                </text>
                <text x="911" y="144" textAnchor="middle" fill="#f87171" fontSize="9.8" fontWeight="800">
                  Ratio: 200/1 | MF: 600
                </text>
              </g>
              <g className="sld-node" onClick={() => onOpenNameplate('pts', 'pt_33main')}>
                <line x1="1030" y1="162" x2="1090" y2="162" stroke={red} strokeWidth="2.2" />
                <circle cx="1100" cy="162" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <circle cx="1111" cy="162" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <rect x="1122" y="145" width="218" height="34" rx="5" fill="#422006" stroke={amber} strokeWidth="1.4" />
                <text x="1231" y="159" textAnchor="middle" fill="#fde047" fontSize="9.8" fontWeight="700">
                  33kV/110V Incomer PT + SECURE
                </text>
                <text x="1231" y="173" textAnchor="middle" fill="#fef3c7" fontSize="8.8">
                  S/N: M32450021966 (नंतर Isolator)
                </text>
              </g>
              <SvgIso x={1030} y={206} color={red} closed={true} label="33kV Incomer Isolator" />

              {/* 33 KV MAIN BUSBAR + COMMON PT WITH G.O.D. */}
              <line x1="360" y1="245" x2="1250" y2="245" stroke={red} strokeWidth="5.5" strokeLinecap="round" />
              <text x="735" y="236" textAnchor="middle" fill="#fca5a5" fontSize="11.5" fontWeight="800">
                33 KV MAIN BUSBAR (T/F-1 व T/F-2 कॉमन बस)
              </text>

              <g
                className="sld-node"
                onClick={() => handleSwitchClick('pt33GodClosed', '33 kV Common PT G.O.D.')}
              >
                <circle cx="1250" cy="245" r="4.5" fill={red} />
                <circle cx="1302" cy="245" r="4.5" fill={red} />
                {sw.pt33GodClosed ? (
                  <line x1="1250" y1="245" x2="1302" y2="245" stroke="#10b981" strokeWidth="4" />
                ) : (
                  <line x1="1250" y1="245" x2="1296" y2="228" stroke="#f97316" strokeWidth="3.5" />
                )}
                <rect
                  x="1234"
                  y="205"
                  width="108"
                  height="23"
                  rx="4"
                  fill={sw.pt33GodClosed ? '#064e3b' : '#431407'}
                  stroke={sw.pt33GodClosed ? '#10b981' : '#f97316'}
                  strokeWidth="1.3"
                />
                <text x="1288" y="220" textAnchor="middle" fill="#ffffff" fontSize="9.2" fontWeight="800">
                  33kV G.O.D. ({sw.pt33GodClosed ? 'ON' : 'OFF'})
                </text>
              </g>

              <g className="sld-node" onClick={() => onOpenNameplate('pts', 'pt_33bus')}>
                <line x1="1302" y1="245" x2="1332" y2="245" stroke={red} strokeWidth="2.5" />
                <circle cx="1342" cy="245" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <circle cx="1353" cy="245" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <rect x="1366" y="223" width="194" height="44" rx="6" fill="#422006" stroke={amber} strokeWidth="1.5" />
                <text x="1463" y="239" textAnchor="middle" fill="#fde047" fontSize="9.8" fontWeight="800">
                  33 kV / 110 V Common P.T.
                </text>
                <text x="1463" y="252" textAnchor="middle" fill="#fef3c7" fontSize="8.8">
                  (T/F-1 व T/F-2 साठी कॉमन)
                </text>
                <text x="1463" y="263" textAnchor="middle" fill="#6ee7b7" fontSize="8.3">
                  स्वतंत्र 33kV G.O.D. सह
                </text>
              </g>

              {/* T/F NO. 1 */}
              <line x1="435" y1="245" x2="435" y2="422" stroke={red} strokeWidth="3" />
              <SvgIso x={435} y={268} color={red} closed={true} label="Bus Iso" />
              <g className="sld-node" onClick={() => onOpenNameplate('vcbs', 'vcb_33_1')}>
                <rect x="420" y="289" width="30" height="23" rx="4" fill="#059669" stroke="#ffffff" strokeWidth="1.6" />
                <text x="435" y="304" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800">
                  VCB
                </text>
                <text x="411" y="304" textAnchor="end" fill="#f8fafc" fontSize="10.2" fontWeight="700">
                  33kV VCB-1
                </text>
              </g>
              <g className="sld-node" onClick={() => onOpenNameplate('cts', 'ct_tf1')}>
                <circle cx="435" cy="332" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <circle cx="435" cy="342" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <rect x="234" y="322" width="184" height="31" rx="5" fill={boxBg} stroke={amber} />
                <text x="326" y="335" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="700">
                  T/F-1 HV (Meter: X1095238)
                </text>
                <text x="326" y="348" textAnchor="middle" fill="#f87171" fontSize="9.5" fontWeight="800">
                  CT: 300/1 | MF: 900
                </text>
              </g>
              <SvgIso x={435} y={369} color={red} closed={true} />
              <SvgLa x={435} y={395} side="left" label="HV L.A." />
              <g className="sld-node" onClick={() => onOpenNameplate('transformers', 'tf_1')}>
                <circle cx="435" cy="435" r="17" fill={boxBg} stroke={red} strokeWidth="2.8" />
                <circle cx="435" cy="456" r="17" fill={boxBg} stroke={blue} strokeWidth="2.8" />
                <rect x="218" y="422" width="192" height="46" rx="6" fill="#172554" stroke={blue} strokeWidth="1.6" />
                <text x="314" y="437" textAnchor="middle" fill="#f8fafc" fontSize="10.8" fontWeight="800">
                  5 MVA Power T/F No. 1
                </text>
                <text x="314" y="451" textAnchor="middle" fill="#38bdf8" fontSize="10.2" fontWeight="800">
                  33 / 11 kV (ONAN)
                </text>
                <text x="314" y="463" textAnchor="middle" fill="#93c5fd" fontSize="8.8">
                  पुढे व मागे LA • Relay: 30%
                </text>
              </g>
              <line x1="435" y1="473" x2="435" y2="620" stroke={blue} strokeWidth="3" />
              <SvgLa x={435} y={493} side="left" label="LV L.A." />
              <SvgIso x={435} y={516} color={blue} closed={true} />
              <g className="sld-node" onClick={() => onOpenNameplate('vcbs', 'vcb_lv1')}>
                <rect x="421" y="532" width="28" height="21" rx="4" fill="#059669" stroke="#ffffff" strokeWidth="1.4" />
                <text x="435" y="546" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="800">
                  VCB
                </text>
                <text x="456" y="546" fill="#e2e8f0" fontSize="9.8" fontWeight="700">
                  11kV LV-1 VCB
                </text>
              </g>
              <g className="sld-node" onClick={() => onOpenNameplate('cts', 'ct_lv1')}>
                <circle cx="435" cy="569" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <circle cx="435" cy="579" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <rect x="454" y="559" width="188" height="31" rx="5" fill={boxBg} stroke={blue} />
                <text x="548" y="572" textAnchor="middle" fill="#f8fafc" fontSize="9.2" fontWeight="700">
                  LV-1 Meter: XD596070
                </text>
                <text x="548" y="585" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontWeight="800">
                  CT: 400/5 | MF: 80
                </text>
              </g>
              <SvgIso x={435} y={601} color={blue} closed={true} />

              {/* T/F NO. 2 */}
              <line x1="1030" y1="245" x2="1030" y2="422" stroke={red} strokeWidth="3" />
              <SvgIso x={1030} y={268} color={red} closed={true} label="Bus Iso" />
              <g className="sld-node" onClick={() => onOpenNameplate('vcbs', 'vcb_33_2')}>
                <rect x="1015" y="289" width="30" height="23" rx="4" fill="#059669" stroke="#ffffff" strokeWidth="1.6" />
                <text x="1030" y="304" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800">
                  VCB
                </text>
                <text x="1054" y="304" fill="#f8fafc" fontSize="10.2" fontWeight="700">
                  33kV VCB-2
                </text>
              </g>
              <g className="sld-node" onClick={() => onOpenNameplate('cts', 'ct_tf2')}>
                <circle cx="1030" cy="332" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <circle cx="1030" cy="342" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <rect x="1050" y="322" width="188" height="31" rx="5" fill={boxBg} stroke={amber} />
                <text x="1144" y="335" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="700">
                  T/F-2 HV (Meter: X1095384)
                </text>
                <text x="1144" y="348" textAnchor="middle" fill="#f87171" fontSize="9.5" fontWeight="800">
                  CT: 200/1 | MF: 600
                </text>
              </g>
              <SvgIso x={1030} y={369} color={red} closed={true} />
              <SvgLa x={1030} y={395} side="right" label="HV L.A." />
              <g className="sld-node" onClick={() => onOpenNameplate('transformers', 'tf_2')}>
                <circle cx="1030" cy="435" r="17" fill={boxBg} stroke={red} strokeWidth="2.8" />
                <circle cx="1030" cy="456" r="17" fill={boxBg} stroke={blue} strokeWidth="2.8" />
                <rect x="1056" y="422" width="192" height="46" rx="6" fill="#172554" stroke={blue} strokeWidth="1.6" />
                <text x="1152" y="437" textAnchor="middle" fill="#f8fafc" fontSize="10.8" fontWeight="800">
                  5 MVA Power T/F No. 2
                </text>
                <text x="1152" y="451" textAnchor="middle" fill="#38bdf8" fontSize="10.2" fontWeight="800">
                  33 / 11 kV (ONAN)
                </text>
                <text x="1152" y="463" textAnchor="middle" fill="#93c5fd" fontSize="8.8">
                  पुढे व मागे LA • Relay: 44%
                </text>
              </g>
              <line x1="1030" y1="473" x2="1030" y2="620" stroke={blue} strokeWidth="3" />
              <SvgLa x={1030} y={493} side="right" label="LV L.A." />
              <SvgIso x={1030} y={516} color={blue} closed={true} />
              <g className="sld-node" onClick={() => onOpenNameplate('vcbs', 'vcb_lv2')}>
                <rect x="1016" y="532" width="28" height="21" rx="4" fill="#059669" stroke="#ffffff" strokeWidth="1.4" />
                <text x="1030" y="546" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="800">
                  VCB
                </text>
                <text x="1008" y="546" textAnchor="end" fill="#e2e8f0" fontSize="9.8" fontWeight="700">
                  11kV LV-2 VCB
                </text>
              </g>
              <g className="sld-node" onClick={() => onOpenNameplate('cts', 'ct_lv2')}>
                <circle cx="1030" cy="569" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <circle cx="1030" cy="579" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <rect x="822" y="559" width="188" height="31" rx="5" fill={boxBg} stroke={blue} />
                <text x="916" y="572" textAnchor="middle" fill="#f8fafc" fontSize="9.2" fontWeight="700">
                  LV-2 Meter: X0400243
                </text>
                <text x="916" y="585" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontWeight="800">
                  CT: 300/5 | MF: 60
                </text>
              </g>
              <SvgIso x={1030} y={601} color={blue} closed={true} />

              {/* 63 KVA STATION TRANSFORMER (ISOLATOR -> D.O. FUSE SET -> 63 KVA DTC) */}
              <g className="sld-node" onClick={() => onOpenNameplate('transformers', 'tf_dtc')}>
                <line x1="145" y1="620" x2="145" y2="480" stroke={blue} strokeWidth="2.6" />
                <SvgIso x={145} y={592} color={blue} closed={true} label="11kV Iso" />
                <rect x="139" y="548" width="12" height="22" rx="2" fill="#422006" stroke={amber} strokeWidth="1.6" />
                <text x="160" y="562" fill="#fde047" fontSize="9" fontWeight="800">
                  D.O. Fuse Set
                </text>
                <circle cx="145" cy="512" r="13" fill={boxBg} stroke={blue} strokeWidth="2.4" />
                <circle cx="145" cy="495" r="13" fill={boxBg} stroke="#22c55e" strokeWidth="2.4" />
                <rect x="24" y="476" width="104" height="52" rx="6" fill="#064e3b" stroke="#22c55e" strokeWidth="1.4" />
                <text x="76" y="493" textAnchor="middle" fill="#ffffff" fontSize="9.6" fontWeight="800">
                  63 KVA DTC
                </text>
                <text x="76" y="507" textAnchor="middle" fill="#6ee7b7" fontSize="8.6">
                  11kV / 433V
                </text>
                <text x="76" y="520" textAnchor="middle" fill="#fef08a" fontSize="8">
                  Iso + D.O. Set
                </text>
              </g>

              {/* LEFT 11 KV CAPACITOR BANK */}
              <g
                className="sld-node"
                onClick={() => handleSwitchClick('capLeftOn', 'Left 11kV Capacitor Bank')}
              >
                <line x1="215" y1="620" x2="215" y2="695" stroke={blue} strokeWidth="2.4" />
                <SvgIso x={215} y={646} color={blue} closed={sw.capLeftOn} />
                <rect
                  x="203"
                  y="666"
                  width="24"
                  height="17"
                  rx="3"
                  fill={sw.capLeftOn ? '#059669' : '#dc2626'}
                  stroke="#fff"
                  strokeWidth="1.2"
                />
                <line x1="200" y1="695" x2="230" y2="695" stroke="#22c55e" strokeWidth="2.5" />
                <line x1="200" y1="702" x2="230" y2="702" stroke="#22c55e" strokeWidth="2.5" />
                <line x1="215" y1="702" x2="215" y2="714" stroke="#22c55e" strokeWidth="2" />
                <line x1="206" y1="714" x2="224" y2="714" stroke="#22c55e" strokeWidth="2" />
                <rect x="148" y="720" width="124" height="32" rx="5" fill="#0f172a" stroke="#22c55e" strokeWidth="1.3" />
                <text x="210" y="734" textAnchor="middle" fill="#86efac" fontSize="9" fontWeight="800">
                  11kV Capacitor Bank
                </text>
                <text x="210" y="746" textAnchor="middle" fill="#cbd5e1" fontSize="8.2">
                  Left (LV-1) • {sw.capLeftOn ? 'ON' : 'OFF'}
                </text>
              </g>

              {/* RIGHT 11 KV CAPACITOR BANK */}
              <g
                className="sld-node"
                onClick={() => handleSwitchClick('capRightOn', 'Right 11kV Capacitor Bank')}
              >
                <line x1="1425" y1="620" x2="1425" y2="695" stroke={blue} strokeWidth="2.4" />
                <SvgIso x={1425} y={646} color={blue} closed={sw.capRightOn} />
                <rect
                  x="1413"
                  y="666"
                  width="24"
                  height="17"
                  rx="3"
                  fill={sw.capRightOn ? '#059669' : '#dc2626'}
                  stroke="#fff"
                  strokeWidth="1.2"
                />
                <line x1="1410" y1="695" x2="1440" y2="695" stroke="#22c55e" strokeWidth="2.5" />
                <line x1="1410" y1="702" x2="1440" y2="702" stroke="#22c55e" strokeWidth="2.5" />
                <line x1="1425" y1="702" x2="1425" y2="714" stroke="#22c55e" strokeWidth="2" />
                <line x1="1416" y1="714" x2="1434" y2="714" stroke="#22c55e" strokeWidth="2" />
                <rect x="1364" y="720" width="132" height="32" rx="5" fill="#0f172a" stroke="#22c55e" strokeWidth="1.3" />
                <text x="1430" y="734" textAnchor="middle" fill="#86efac" fontSize="9" fontWeight="800">
                  11kV Capacitor Bank
                </text>
                <text x="1430" y="746" textAnchor="middle" fill="#cbd5e1" fontSize="8.2">
                  Right (LV-2) • {sw.capRightOn ? 'ON' : 'OFF'}
                </text>
              </g>

              {/* 11 KV BUSBAR, COMMON PT & G.O. COUPLER */}
              <line x1="125" y1="620" x2="755" y2="620" stroke={blue} strokeWidth="6" strokeLinecap="round" />
              <text x="245" y="608" fill="#7dd3fc" fontSize="10.8" fontWeight="800">
                11 KV BUS SECTION-1 (LV-1)
              </text>

              <g className="sld-node" onClick={() => onOpenNameplate('pts', 'pt_11bus1')}>
                <line x1="720" y1="620" x2="720" y2="562" stroke={blue} strokeWidth="2" />
                <SvgIso x={720} y={594} color={blue} closed={true} />
                <circle cx="720" cy="551" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <circle cx="720" cy="541" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
              </g>
              <g className="sld-node" onClick={() => onOpenNameplate('pts', 'pt_11bus2')}>
                <line x1="875" y1="620" x2="875" y2="562" stroke={blue} strokeWidth="2" />
                <SvgIso x={875} y={594} color={blue} closed={true} />
                <circle cx="875" cy="551" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <circle cx="875" cy="541" r="7.5" fill="none" stroke={amber} strokeWidth="2" />
                <rect x="688" y="492" width="220" height="35" rx="5" fill="#422006" stroke={amber} strokeWidth="1.4" />
                <text x="798" y="507" textAnchor="middle" fill="#fde047" fontSize="10" fontWeight="800">
                  11 kV / 110 V Common P.T. (R-Y-B)
                </text>
                <text x="798" y="520" textAnchor="middle" fill="#fef3c7" fontSize="8.6">
                  (क्लिक करून R, Y, B नेमप्लेट पहा)
                </text>
              </g>

              <g
                className="sld-node"
                onClick={() => handleSwitchClick('goCouplerClosed', '11 kV G.O. Bus Coupler Switch')}
              >
                <circle cx="755" cy="620" r="5" fill={blue} />
                <circle cx="835" cy="620" r="5" fill={blue} />
                {sw.goCouplerClosed ? (
                  <line x1="755" y1="620" x2="835" y2="620" stroke="#10b981" strokeWidth="5" />
                ) : (
                  <line x1="755" y1="620" x2="826" y2="596" stroke="#f97316" strokeWidth="4" />
                )}
                <rect
                  x="722"
                  y="630"
                  width="146"
                  height="26"
                  rx="5"
                  fill={sw.goCouplerClosed ? '#064e3b' : '#431407'}
                  stroke={sw.goCouplerClosed ? '#10b981' : '#f97316'}
                  strokeWidth="1.4"
                />
                <text x="795" y="647" textAnchor="middle" fill="#ffffff" fontSize="9.4" fontWeight="800">
                  11kV G.O. Switch ({sw.goCouplerClosed ? 'CLOSED' : 'OPEN'})
                </text>
              </g>

              <line x1="835" y1="620" x2="1455" y2="620" stroke={blue} strokeWidth="6" strokeLinecap="round" />
              <text x="1220" y="608" fill="#7dd3fc" fontSize="10.8" fontWeight="800">
                11 KV BUS SECTION-2 (LV-2)
              </text>

              {/* 6 OUTGOING 11 KV FEEDERS (Exact match with index_1.html) */}
              {feeders.map((f) => {
                const col = f.spare ? '#64748b' : blue;
                const vcbCol = f.spare ? '#475569' : '#059669';
                const isDfccil = f.bay === '204';
                const boxY = isDfccil ? 1080 : 960;
                return (
                  <g
                    key={f.bay}
                    className="sld-node"
                    onClick={() => onOpenNameplate('cts', `ct_${f.bay}`)}
                  >
                    <line
                      x1={f.x}
                      y1="620"
                      x2={f.x}
                      y2={isDfccil ? 980 : 960}
                      stroke={col}
                      strokeWidth="3"
                      strokeDasharray={f.spare ? '6,4' : undefined}
                    />
                    <SvgIso x={f.x} y={646} color={col} closed={!f.spare} />
                    <g
                      className="sld-node"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenNameplate('vcbs', `vcb_${f.bay}`);
                      }}
                    >
                      <rect
                        x={f.x - 15}
                        y="668"
                        width="30"
                        height="22"
                        rx="4"
                        fill={vcbCol}
                        stroke="#ffffff"
                        strokeWidth="1.4"
                      />
                      <text x={f.x} y="683" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="800">
                        VCB
                      </text>
                    </g>
                    <circle cx={f.x} cy="708" r="7" fill="none" stroke={amber} strokeWidth="2" />
                    <circle cx={f.x} cy="718" r="7" fill="none" stroke={amber} strokeWidth="2" />
                    <text x={f.x + 12} y="716" fill="#fef08a" fontSize="8.8" fontWeight="700">
                      200/5
                    </text>
                    <SvgIso x={f.x} y={742} color={col} closed={!f.spare} />
                    <SvgIso x={f.x} y={876} color={col} closed={!f.spare} label="Line Iso" />
                    <SvgLa x={f.x} y={918} side="right" label="LA" />

                    {/* 11 kV DFCCIL Express (204): Post-LA Isolator -> 11 kV UG Cable -> 11 kV Metering Cubicle */}
                    {isDfccil && (
                      <>
                        <SvgIso x={f.x} y={958} color={col} closed={true} label="Cable Iso" />
                        {/* 11 kV Underground Cable with top & bottom cable terminations */}
                        <polygon
                          points={`${f.x - 6},980 ${f.x + 6},980 ${f.x},988`}
                          fill="#c084fc"
                        />
                        <line
                          x1={f.x}
                          y1="986"
                          x2={f.x}
                          y2="1014"
                          stroke="#c084fc"
                          strokeWidth="4"
                          strokeDasharray="5,3"
                        />
                        <polygon
                          points={`${f.x - 6},1020 ${f.x + 6},1020 ${f.x},1012`}
                          fill="#c084fc"
                        />
                        <text
                          x={f.x + 12}
                          y="1003"
                          fill="#d8b4fe"
                          fontSize="8.8"
                          fontWeight="800"
                        >
                          11kV UG Cable
                        </text>

                        {/* 11 kV Metering Cubicle */}
                        <g
                          className="sld-node"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenNameplate('aux', 'm_204');
                          }}
                        >
                          <rect
                            x={f.x - 78}
                            y="1020"
                            width="156"
                            height="44"
                            rx="6"
                            fill="#2e1065"
                            stroke="#c084fc"
                            strokeWidth="1.6"
                          />
                          <text
                            x={f.x}
                            y="1038"
                            textAnchor="middle"
                            fill="#f5d0fe"
                            fontSize="9.3"
                            fontWeight="800"
                          >
                            11 kV Metering Cubicle
                          </text>
                          <text
                            x={f.x}
                            y="1053"
                            textAnchor="middle"
                            fill="#fde047"
                            fontSize="8.1"
                            fontWeight="700"
                          >
                            CT / PT + Meter (Cable)
                          </text>
                        </g>

                        {/* Outgoing line from Metering Cubicle to Feeder Label */}
                        <line
                          x1={f.x}
                          y1="1064"
                          x2={f.x}
                          y2="1080"
                          stroke={col}
                          strokeWidth="3"
                        />
                      </>
                    )}

                    <rect
                      x={f.x - 78}
                      y={boxY}
                      width="156"
                      height="44"
                      rx="7"
                      fill={f.spare ? '#1e293b' : '#0c4a6e'}
                      stroke={col}
                      strokeWidth="1.5"
                    />
                    <text x={f.x} y={boxY + 18} textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800">
                      {f.title}
                    </text>
                    <text x={f.x} y={boxY + 33} textAnchor="middle" fill="#bae6fd" fontSize="8.3" fontWeight="700">
                      {f.sub}
                    </text>
                  </g>
                );
              })}

              {/* 4 BYPASS G.O.D. PAIRS (Exact match with index_1.html) */}
              {bypassPairs.map((bp) => {
                const isClosed = sw[bp.key];
                const mid = (bp.x1 + bp.x2) / 2;
                return (
                  <g
                    key={bp.key}
                    className="sld-node"
                    onClick={() => handleSwitchClick(bp.key, bp.label)}
                  >
                    <line x1={bp.x1} y1={bp.y} x2={mid - 20} y2={bp.y} stroke={amber} strokeWidth="2.2" />
                    <line x1={mid + 20} y1={bp.y} x2={bp.x2} y2={bp.y} stroke={amber} strokeWidth="2.2" />
                    <circle cx={mid - 20} cy={bp.y} r="3.5" fill={amber} />
                    <circle cx={mid + 20} cy={bp.y} r="3.5" fill={amber} />
                    {isClosed ? (
                      <line
                        x1={mid - 20}
                        y1={bp.y}
                        x2={mid + 20}
                        y2={bp.y}
                        stroke="#10b981"
                        strokeWidth="3.6"
                      />
                    ) : (
                      <line
                        x1={mid - 20}
                        y1={bp.y}
                        x2={mid + 16}
                        y2={bp.y - 13}
                        stroke="#f97316"
                        strokeWidth="3"
                      />
                    )}
                    <rect
                      x={mid - 56}
                      y={bp.y - 31}
                      width="112"
                      height="18"
                      rx="4"
                      fill={isClosed ? '#064e3b' : '#431407'}
                      stroke={isClosed ? '#10b981' : '#f97316'}
                      strokeWidth="1.2"
                    />
                    <text x={mid} y={bp.y - 19} textAnchor="middle" fill="#ffffff" fontSize="8.2" fontWeight="800">
                      {bp.label}: {isClosed ? 'ON' : 'OFF'}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Print-only Live Switch Status & Signatures */}
        <div className="print-only-block mt-2 pt-1.5 border-t border-slate-400 text-[9.5px] font-bold text-slate-900">
          <div className="flex flex-wrap justify-between gap-2">
            <span>33kV PT G.O.D.: {sw.pt33GodClosed ? 'ON' : 'OFF'}</span>
            <span>11kV G.O. Coupler: {sw.goCouplerClosed ? 'CLOSED' : 'OPEN'}</span>
            <span>Cap Bank (L/R): {sw.capLeftOn ? 'ON' : 'OFF'} / {sw.capRightOn ? 'ON' : 'OFF'}</span>
            <span>
              Bypass (205↔206 / 204↔205 / 202↔203 / 201↔202):{' '}
              {[sw.byp_205_206, sw.byp_204_205, sw.byp_202_203, sw.byp_201_202]
                .map((v) => (v ? 'ON' : 'OFF'))
                .join(' / ')}
            </span>
          </div>
        </div>
        <div className="print-only-flex justify-between items-end pt-6 px-4 text-[10px] font-bold text-slate-900">
          <div className="text-center">
            <div className="border-t border-slate-800 pt-1 px-6">उपकेंद्र सहाय्यक / ऑपरेटर स्वाक्षरी</div>
          </div>
          <div className="text-center">
            <div className="border-t border-slate-800 pt-1 px-6">कनिष्ठ अभियंता (JE) स्वाक्षरी</div>
          </div>
          <div className="text-center">
            <div className="border-t border-slate-800 pt-1 px-6">उपकार्यकारी अभियंता (Dy.EE) स्वाक्षरी</div>
          </div>
        </div>
      </div>
    </section>
  );
};
