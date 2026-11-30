import React, { useState } from 'react';
import {
  Zap,
  Info,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Gauge,
  Sliders,
  Power,
  Layers,
  ShieldAlert,
  ArrowDownCircle,
  FileSpreadsheet
} from 'lucide-react';
import {
  SLDNodeState,
  BreakerStatus,
  TransformerDetails,
  CTDetails,
  PTDetails,
  VCBDetails,
  MeterDetails
} from '../../types/substation';

interface SingleLineDiagramProps {
  sldState: SLDNodeState;
  onUpdateSLDState: (newState: SLDNodeState) => void;
  transformers: TransformerDetails[];
  cts: CTDetails[];
  pts: PTDetails[];
  vcbs: VCBDetails[];
  meters: MeterDetails[];
  onOpenTripModal?: (feederName: string, bayNumber: string) => void;
}

export const SingleLineDiagram: React.FC<SingleLineDiagramProps> = ({
  sldState,
  onUpdateSLDState,
  transformers,
  cts,
  pts,
  vcbs,
  meters,
  onOpenTripModal
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [selectedElement, setSelectedElement] = useState<{
    type: 'TRANSFORMER' | 'CT' | 'PT' | 'VCB' | 'METER' | 'INCOMER' | 'BUS';
    id: string;
    title: string;
    data?: any;
  } | null>(null);
  const [animateFlow, setAnimateFlow] = useState<boolean>(true);
  const [showVoltageLabels, setShowVoltageLabels] = useState<boolean>(true);

  // Toggle Breaker state helper
  const handleToggleBreaker = (breakerKey: keyof SLDNodeState) => {
    const current = sldState[breakerKey] as BreakerStatus;
    let next: BreakerStatus = 'CLOSED';
    if (current === 'CLOSED') next = 'OPEN';
    else if (current === 'OPEN') next = 'CLOSED';
    else next = 'CLOSED'; // from TRIPPED back to CLOSED (Reset)

    onUpdateSLDState({
      ...sldState,
      [breakerKey]: next
    });
  };

  // Simulate a trip on a specific breaker
  const handleSimulateTrip = (breakerKey: keyof SLDNodeState, feederName: string, bayNumber: string) => {
    onUpdateSLDState({
      ...sldState,
      [breakerKey]: 'TRIPPED'
    });
    if (onOpenTripModal) {
      onOpenTripModal(feederName, bayNumber);
    }
  };

  // Check energization status of branches
  const is33KVIncomerLive = sldState.palgharIncomerLive;
  const isPtr1HVLive = is33KVIncomerLive && sldState.vcbPtr1HV === 'CLOSED';
  const isPtr2HVLive = is33KVIncomerLive && sldState.vcbPtr2HV === 'CLOSED';
  const isBus1Live = isPtr1HVLive && sldState.vcbLV1 === 'CLOSED';
  const isBus2Live = isPtr2HVLive && sldState.vcbLV2 === 'CLOSED';

  const isFeeder205Live = isBus1Live && sldState.vcbFeeder205 === 'CLOSED';
  const isFeeder204Live = isBus1Live && sldState.vcbFeeder204 === 'CLOSED';
  const isFeeder206Live = isBus1Live && sldState.vcbFeeder206 === 'CLOSED';

  const isFeeder201Live = isBus2Live && sldState.vcbFeeder201 === 'CLOSED';
  const isFeeder203Live = isBus2Live && sldState.vcbFeeder203 === 'CLOSED';
  const isFeeder202Live = isBus2Live && sldState.vcbFeeder202 === 'CLOSED';

  // Calculate live substation totals
  const activeFeederLoads = [
    isFeeder205Live ? sldState.loadFeeder205Amps : 0,
    isFeeder204Live ? sldState.loadFeeder204Amps : 0,
    isFeeder201Live ? sldState.loadFeeder201Amps : 0,
    isFeeder203Live ? sldState.loadFeeder203Amps : 0,
  ];
  const total11KVCurrent = activeFeederLoads.reduce((a, b) => a + b, 0);
  const totalSubstationMW = Number(((total11KVCurrent * 11 * 1.732 * 0.95) / 1000).toFixed(2));

  // Breaker rendering helper
  const renderBreaker = (
    x: number,
    y: number,
    status: BreakerStatus,
    label: string,
    bayNumber: string,
    key: keyof SLDNodeState,
    feederName?: string
  ) => {
    let fillColor = '#ef4444'; // Red = CLOSED / LIVE (Standard Substation Rule)
    let strokeColor = '#b91c1c';
    let statusText = 'CLOSED (चालू)';
    let badgeBg = 'bg-red-500/20 text-red-400 border-red-500/40';

    if (status === 'OPEN') {
      fillColor = '#22c55e'; // Green = OPEN / ISOLATED
      strokeColor = '#15803d';
      statusText = 'OPEN (बंद)';
      badgeBg = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
    } else if (status === 'TRIPPED') {
      fillColor = '#f59e0b'; // Amber = TRIPPED
      strokeColor = '#b45309';
      statusText = 'TRIPPED (ट्रिप)';
      badgeBg = 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse';
    }

    const vcbData = vcbs.find(v => v.bayNumber === bayNumber || v.bayName.includes(label));

    return (
      <g
        className="cursor-pointer group"
        onClick={(e) => {
          e.stopPropagation();
          setSelectedElement({
            type: 'VCB',
            id: String(key),
            title: `VCB ब्रेकर: ${label} (${bayNumber})`,
            data: { vcbData, status, key, label, bayNumber, feederName }
          });
        }}
      >
        {/* Background glow when live */}
        {status === 'CLOSED' && (
          <rect
            x={x - 22}
            y={y - 18}
            width={44}
            height={36}
            rx={6}
            fill="#ef4444"
            opacity="0.15"
            className="group-hover:opacity-30 transition-opacity"
          />
        )}

        {/* Outer Breaker Box */}
        <rect
          x={x - 18}
          y={y - 14}
          width={36}
          height={28}
          rx={4}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="2.5"
          className="transition-all duration-300 group-hover:scale-105"
        />

        {/* Breaker symbol inside: Diagonal line if open, solid line/cross if closed */}
        {status === 'CLOSED' ? (
          <path
            d={`M ${x - 9} ${y} L ${x + 9} ${y} M ${x} ${y - 8} L ${x} ${y + 8}`}
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ) : status === 'OPEN' ? (
          <path
            d={`M ${x - 9} ${y + 6} L ${x + 6} ${y - 8}`}
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ) : (
          <path
            d={`M ${x - 7} ${y - 7} L ${x + 7} ${y + 7} M ${x + 7} ${y - 7} L ${x - 7} ${y + 7}`}
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}

        {/* Bay Label */}
        <text
          x={x}
          y={y + 24}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="10"
          fontWeight="600"
          className="select-none pointer-events-none"
        >
          {bayNumber ? `[${bayNumber}]` : ''}
        </text>

        {/* Status tooltip/tag */}
        <text
          x={x}
          y={y - 18}
          textAnchor="middle"
          fill={status === 'CLOSED' ? '#f87171' : status === 'OPEN' ? '#4ade80' : '#fbbf24'}
          fontSize="9.5"
          fontWeight="700"
          className="select-none pointer-events-none"
        >
          {status}
        </text>
      </g>
    );
  };

  // CT symbol rendering helper
  const renderCT = (x: number, y: number, label: string, ratio: string, id: string) => {
    const ctData = cts.find(c => c.id === id || c.location.includes(label));
    return (
      <g
        className="cursor-pointer group"
        onClick={(e) => {
          e.stopPropagation();
          setSelectedElement({
            type: 'CT',
            id,
            title: `Current Transformer (C.T.): ${label}`,
            data: ctData || { ratio, label }
          });
        }}
      >
        <circle
          cx={x}
          cy={y}
          r={9}
          fill="#0f172a"
          stroke="#38bdf8"
          strokeWidth="2"
          className="group-hover:stroke-sky-300 group-hover:scale-110 transition-transform"
        />
        <text
          x={x}
          y={y + 3.5}
          textAnchor="middle"
          fill="#38bdf8"
          fontSize="8"
          fontWeight="700"
          className="select-none"
        >
          CT
        </text>
        <text
          x={x + 14}
          y={y + 3}
          fill="#94a3b8"
          fontSize="8.5"
          className="select-none"
        >
          {ratio}
        </text>
      </g>
    );
  };

  // PT symbol rendering helper
  const renderPT = (x: number, y: number, label: string, ratio: string, id: string) => {
    const ptData = pts.find(p => p.id === id || p.location.includes(label));
    return (
      <g
        className="cursor-pointer group"
        onClick={(e) => {
          e.stopPropagation();
          setSelectedElement({
            type: 'PT',
            id,
            title: `Potential Transformer (P.T.): ${label}`,
            data: ptData || { ratio, label }
          });
        }}
      >
        {/* Shunt line */}
        <line x1={x} y1={y - 12} x2={x} y2={y} stroke="#f59e0b" strokeWidth="2" />
        {/* Two interlinked coils */}
        <circle cx={x} cy={y + 6} r={6} fill="none" stroke="#f59e0b" strokeWidth="1.8" />
        <circle cx={x} cy={y + 13} r={6} fill="none" stroke="#f59e0b" strokeWidth="1.8" />
        {/* Ground */}
        <line x1={x - 6} y1={y + 22} x2={x + 6} y2={y + 22} stroke="#94a3b8" strokeWidth="1.5" />
        <line x1={x - 3.5} y1={y + 25} x2={x + 3.5} y2={y + 25} stroke="#94a3b8" strokeWidth="1.5" />
        <text
          x={x + 10}
          y={y + 11}
          fill="#fbbf24"
          fontSize="8.5"
          fontWeight="600"
          className="select-none"
        >
          PT ({ratio.split(' ')[0]})
        </text>
      </g>
    );
  };

  // Energy Meter symbol
  const renderMeter = (x: number, y: number, label: string, meterId: string) => {
    const meterData = meters.find(m => m.id === meterId || m.meterLocation.includes(label));
    return (
      <g
        className="cursor-pointer group"
        onClick={(e) => {
          e.stopPropagation();
          setSelectedElement({
            type: 'METER',
            id: meterId,
            title: `Energy Meter: ${label}`,
            data: meterData || { label }
          });
        }}
      >
        <rect
          x={x - 14}
          y={y - 10}
          width={28}
          height={20}
          rx={3}
          fill="#1e293b"
          stroke="#10b981"
          strokeWidth="1.8"
          className="group-hover:stroke-emerald-400 group-hover:scale-105 transition-all"
        />
        <text
          x={x}
          y={y + 3}
          textAnchor="middle"
          fill="#34d399"
          fontSize="8"
          fontWeight="800"
          className="select-none"
        >
          kWh
        </text>
        <text
          x={x}
          y={y + 18}
          textAnchor="middle"
          fill="#cbd5e1"
          fontSize="7.5"
          className="select-none"
        >
          Meter
        </text>
      </g>
    );
  };

  return (
    <div className="flex flex-col bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Top Diagram Header & Controls Bar */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20 text-amber-400">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-wide">
                इलेक्ट्रिकल सिंगल लाइन सर्किट डायग्राम (SLD)
              </h2>
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                33/11 KV सरतोडी (284619)
              </span>
            </div>
            <p className="text-xs text-slate-400">
              पालघर 33 KV मेन इन्कमर ➔ 2 x 5 MVA ट्रान्सफॉर्मर ➔ 11 KV फिडर सफाळा (205), DFCCIL (204), पारगाव (201), नवघर (203)
            </p>
          </div>
        </div>

        {/* Breaker Legend & Live Status */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-2 bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block"></span>
              <span className="text-slate-200">CLOSED (सप्लाय चालू)</span>
            </span>
            <span className="text-slate-600">|</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block"></span>
              <span className="text-slate-200">OPEN (बंद)</span>
            </span>
            <span className="text-slate-600">|</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 animate-pulse inline-block"></span>
              <span className="text-slate-200">TRIPPED (फॉल्ट)</span>
            </span>
          </div>

          {/* Substation Live Stats Pill */}
          <div className="bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 rounded-lg flex items-center gap-2 text-emerald-400 font-mono font-bold">
            <Activity className="w-4 h-4 animate-pulse" />
            <span>एकूण लोड: {totalSubstationMW} MW</span>
            <span className="text-emerald-300/60 font-sans text-[11px]">({total11KVCurrent} A)</span>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1 bg-slate-800/60 p-1 rounded-lg border border-slate-700">
            <button
              onClick={() => setZoom(prev => Math.min(prev + 0.15, 1.8))}
              title="Zoom In"
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(prev => Math.max(prev - 0.15, 0.6))}
              title="Zoom Out"
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(1)}
              title="Reset Zoom"
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAnimateFlow(!animateFlow)}
              title={animateFlow ? 'विद्युत प्रवाह ॲनिमेशन थांबवा' : 'विद्युत प्रवाह ॲनिमेशन सुरू करा'}
              className={`p-1.5 rounded transition ${animateFlow ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:bg-slate-700'}`}
            >
              <Zap className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive SVG Canvas Container */}
      <div className="relative w-full h-[640px] bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 overflow-auto cursor-grab active:cursor-grabbing select-none p-4">
        {/* Animated Background Grid for Engineering Blueprint Feel */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(#38bdf8 1px, transparent 1px), radial-gradient(#38bdf8 1px, #0f172a 1px)`,
            backgroundSize: '24px 24px'
          }}
        />

        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
            transition: 'transform 0.15s ease-out'
          }}
          className="min-w-[1100px] flex justify-center"
        >
          <svg
            viewBox="0 0 1120 720"
            className="w-[1120px] h-[720px] filter drop-shadow-md"
          >
            <defs>
              {/* Animated linear gradients */}
              <linearGradient id="bus33kvGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0284c7" />
                <stop offset="50%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
              <linearGradient id="bus11kvGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#059669" />
                <stop offset="50%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>

              {/* Lightning Arrester marker */}
              <pattern id="gridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#334155" strokeWidth="0.5" />
              </pattern>
            </defs>

            {/* ============================================================== */}
            {/* 1. SOURCE: 33 KV MAIN INCOMER PALGHAR (No VCB, CT, PT, Meter) */}
            {/* ============================================================== */}
            <g id="source-33kv">
              {/* Incomer Line Arrow & Header */}
              <path
                d="M 560 20 L 560 90"
                stroke={is33KVIncomerLive ? '#38bdf8' : '#64748b'}
                strokeWidth="3.5"
                strokeDasharray={animateFlow && is33KVIncomerLive ? '8,4' : 'none'}
                className={animateFlow && is33KVIncomerLive ? 'animate-[dash_1s_linear_infinite]' : ''}
              />

              {/* Source Gantry Tag */}
              <rect
                x="440"
                y="15"
                width="240"
                height="32"
                rx="6"
                fill="#0f172a"
                stroke="#0284c7"
                strokeWidth="2"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'INCOMER',
                  id: 'incomer-33kv',
                  title: '33 KV मेन इन्कमर (पालघर लाईन)',
                  data: {
                    source: 'पालघर 220/33 KV उपकेंद्र',
                    voltage: '33.2 KV',
                    load: '82.5 A',
                    vcbPresent: 'नाही (केवळ लाईन CT, PT, ABT मीटर उपलब्ध)',
                    protection: '33 KV लाईन आयसोलेटर, लाईटनिंग ॲरेस्टर'
                  }
                })}
              />
              <text x="560" y="31" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="800">
                33 KV MAIN INCOMER (पालघर वरून)
              </text>
              <text x="560" y="42" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
                [नो VCB ब्रेकर | C.T., P.T. आणि ABT मीटर उपस्थित]
              </text>

              {/* Lightning Arrester (LA) tap to left */}
              <line x1="560" y1="52" x2="480" y2="52" stroke="#38bdf8" strokeWidth="2" />
              <g className="cursor-pointer" onClick={() => setSelectedElement({
                type: 'INCOMER',
                id: 'la-33kv',
                title: '33 KV लाईटनिंग ॲरेस्टर (Lightning Arrester - LA)',
                data: { rating: '30 KV, 10 kA Class 3', ground: 'सुरक्षित स्वतंत्र अर्थिंग', surgeCounter: '0014' }
              })}>
                <line x1="480" y1="52" x2="480" y2="65" stroke="#f59e0b" strokeWidth="2" />
                <path d="M 476 65 L 484 69 L 476 73 L 484 77 L 480 81" fill="none" stroke="#f59e0b" strokeWidth="2" />
                <line x1="472" y1="85" x2="488" y2="85" stroke="#94a3b8" strokeWidth="2" />
                <line x1="475" y1="88" x2="485" y2="88" stroke="#94a3b8" strokeWidth="1.5" />
                <text x="450" y="68" fill="#fbbf24" fontSize="8" fontWeight="600">33KV LA</text>
              </g>

              {/* 33 KV Main Line CT */}
              {renderCT(560, 68, '33 KV Main Incomer', '200/1 A', 'ct-main-33')}

              {/* 33 KV Main Line PT (tapped to right) */}
              <line x1="560" y1="78" x2="630" y2="78" stroke="#38bdf8" strokeWidth="2" />
              {renderPT(630, 84, '33 KV Main Line PT', '33kV/√3 / 110V/√3', 'pt-main-33')}

              {/* 33 KV Main Energy Meter */}
              {renderMeter(520, 88, '33 KV Incomer Meter', 'meter-main-33')}

              {/* Conductor reaching 33 KV Busbar */}
              <line x1="560" y1="90" x2="560" y2="120" stroke={is33KVIncomerLive ? '#38bdf8' : '#64748b'} strokeWidth="3.5" />
            </g>

            {/* ============================================================== */}
            {/* 2. 33 KV MAIN BUSBAR & COMMON 33 KV P.T. */}
            {/* ============================================================== */}
            <g id="busbar-33kv">
              {/* Busbar Line (Thick Glowing Sky Blue Line) */}
              <rect
                x="220"
                y="118"
                width="680"
                height="8"
                rx="4"
                fill="url(#bus33kvGrad)"
                stroke="#0284c7"
                strokeWidth="1.5"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'BUS',
                  id: 'bus-33kv',
                  title: '33 KV मेन बसबार (33 KV Substation Bus)',
                  data: {
                    voltage: `${sldState.lineVoltage33KV} KV`,
                    source: 'पालघर इन्कमर',
                    connectedLoads: 'पॉवर ट्रान्सफॉर्मर 1 आणि 2',
                    ptType: 'Common 33 KV Bus P.T. दोघांसाठी एकत्रित'
                  }
                })}
              />
              <text x="560" y="112" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="700">
                ⚡ 33 KV MAIN BUSBAR (33.2 KV) ⚡
              </text>

              {/* COMMON 33 KV P.T. (As user specified: "P.T. मात्र दोघांची ही COMMON आहे") */}
              <line x1="560" y1="126" x2="560" y2="145" stroke="#f59e0b" strokeWidth="2" />
              {renderPT(560, 155, '33 KV Bus Common PT', '33kV/√3 / 110V/√3', 'pt-common-33')}
              <rect x="500" y="182" width="120" height="18" rx="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1" />
              <text x="560" y="194" textAnchor="middle" fill="#fbbf24" fontSize="8" fontWeight="bold">
                ★ COMMON 33 KV BUS P.T. ★
              </text>
            </g>

            {/* ============================================================== */}
            {/* 3. BRANCH TO PTR-1 (H.V. 1): 33KV Breaker + CT + 5 MVA PTR-1 */}
            {/* ============================================================== */}
            <g id="branch-ptr1">
              {/* Conductor from Bus to PTR-1 HV VCB */}
              <line x1="340" y1="126" x2="340" y2="160" stroke={is33KVIncomerLive ? '#38bdf8' : '#64748b'} strokeWidth="3" />

              {/* 33 KV PTR-1 HV VCB Breaker */}
              {renderBreaker(340, 175, sldState.vcbPtr1HV, '33 KV PTR-1 HV VCB', 'HV-1', 'vcbPtr1HV', 'PTR-1 High Voltage')}

              {/* Conductor between VCB and CT */}
              <line x1="340" y1="192" x2="340" y2="215" stroke={isPtr1HVLive ? '#38bdf8' : '#64748b'} strokeWidth="3" />

              {/* 33 KV PTR-1 CT */}
              {renderCT(340, 222, '33 KV PTR-1 HV CT', '100/1 A', 'ct-hv1')}

              {/* Conductor to Transformer */}
              <line x1="340" y1="234" x2="340" y2="260" stroke={isPtr1HVLive ? '#38bdf8' : '#64748b'} strokeWidth="3" />

              {/* Power Transformer 1 (5 MVA, 33/11 KV) */}
              <g
                className="cursor-pointer group"
                onClick={() => setSelectedElement({
                  type: 'TRANSFORMER',
                  id: 'ptr-1',
                  title: 'Power Transformer No. 1 (PTR-1)',
                  data: transformers[0]
                })}
              >
                {/* Transformer Housing Glow */}
                <rect
                  x="280"
                  y="255"
                  width="120"
                  height="85"
                  rx="8"
                  fill="#0f172a"
                  stroke={isPtr1HVLive ? '#38bdf8' : '#475569'}
                  strokeWidth="2"
                  className="group-hover:stroke-amber-400 transition-colors"
                />

                {/* IEC Dual Overlapping Circles (Primary 33KV Delta, Secondary 11KV Star) */}
                <circle cx="340" cy="285" r="16" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                <circle cx="340" cy="310" r="16" fill="none" stroke="#10b981" strokeWidth="2.5" />

                {/* Symbols Delta and Star */}
                <text x="340" y="289" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="bold">△</text>
                <text x="340" y="314" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="bold">⅄</text>

                <text x="340" y="270" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">
                  PTR - 1 (5 MVA)
                </text>
                <text x="340" y="334" textAnchor="middle" fill="#94a3b8" fontSize="8">
                  33/11 KV | Dyn11
                </text>
              </g>

              {/* 11 KV LV-1 Conductor from Transformer */}
              <line x1="340" y1="340" x2="340" y2="365" stroke={isPtr1HVLive ? '#10b981' : '#64748b'} strokeWidth="3.5" />

              {/* 11 KV LV-1 CT */}
              {renderCT(340, 372, '11 KV Incomer No. 1 CT', '400/5 A', 'ct-lv1')}

              {/* Conductor to 11 KV LV-1 VCB */}
              <line x1="340" y1="384" x2="340" y2="405" stroke={isPtr1HVLive ? '#10b981' : '#64748b'} strokeWidth="3.5" />

              {/* 11 KV LV-1 Incomer VCB Breaker */}
              {renderBreaker(340, 420, sldState.vcbLV1, '11 KV LV-1 Incomer VCB', 'LV-1', 'vcbLV1', '11 KV Incomer 1')}

              {/* Conductor to 11 KV Bus Section 1 */}
              <line x1="340" y1="438" x2="340" y2="465" stroke={isBus1Live ? '#10b981' : '#64748b'} strokeWidth="3.5" />
            </g>

            {/* ============================================================== */}
            {/* 4. BRANCH TO PTR-2 (H.V. 2): 33KV Breaker + CT + 5 MVA PTR-2 */}
            {/* ============================================================== */}
            <g id="branch-ptr2">
              {/* Conductor from Bus to PTR-2 HV VCB */}
              <line x1="780" y1="126" x2="780" y2="160" stroke={is33KVIncomerLive ? '#38bdf8' : '#64748b'} strokeWidth="3" />

              {/* 33 KV PTR-2 HV VCB Breaker */}
              {renderBreaker(780, 175, sldState.vcbPtr2HV, '33 KV PTR-2 HV VCB', 'HV-2', 'vcbPtr2HV', 'PTR-2 High Voltage')}

              {/* Conductor between VCB and CT */}
              <line x1="780" y1="192" x2="780" y2="215" stroke={isPtr2HVLive ? '#38bdf8' : '#64748b'} strokeWidth="3" />

              {/* 33 KV PTR-2 CT */}
              {renderCT(780, 222, '33 KV PTR-2 HV CT', '100/1 A', 'ct-hv2')}

              {/* Conductor to Transformer */}
              <line x1="780" y1="234" x2="780" y2="260" stroke={isPtr2HVLive ? '#38bdf8' : '#64748b'} strokeWidth="3" />

              {/* Power Transformer 2 (5 MVA, 33/11 KV) */}
              <g
                className="cursor-pointer group"
                onClick={() => setSelectedElement({
                  type: 'TRANSFORMER',
                  id: 'ptr-2',
                  title: 'Power Transformer No. 2 (PTR-2)',
                  data: transformers[1]
                })}
              >
                {/* Transformer Housing */}
                <rect
                  x="720"
                  y="255"
                  width="120"
                  height="85"
                  rx="8"
                  fill="#0f172a"
                  stroke={isPtr2HVLive ? '#38bdf8' : '#475569'}
                  strokeWidth="2"
                  className="group-hover:stroke-amber-400 transition-colors"
                />

                {/* Overlapping Circles */}
                <circle cx="780" cy="285" r="16" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                <circle cx="780" cy="310" r="16" fill="none" stroke="#10b981" strokeWidth="2.5" />

                <text x="780" y="289" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="bold">△</text>
                <text x="780" y="314" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="bold">⅄</text>

                <text x="780" y="270" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">
                  PTR - 2 (5 MVA)
                </text>
                <text x="780" y="334" textAnchor="middle" fill="#94a3b8" fontSize="8">
                  33/11 KV | Dyn11
                </text>
              </g>

              {/* 11 KV LV-2 Conductor from Transformer */}
              <line x1="780" y1="340" x2="780" y2="365" stroke={isPtr2HVLive ? '#10b981' : '#64748b'} strokeWidth="3.5" />

              {/* 11 KV LV-2 CT */}
              {renderCT(780, 372, '11 KV Incomer No. 2 CT', '400/5 A', 'ct-lv2')}

              {/* Conductor to 11 KV LV-2 VCB */}
              <line x1="780" y1="384" x2="780" y2="405" stroke={isPtr2HVLive ? '#10b981' : '#64748b'} strokeWidth="3.5" />

              {/* 11 KV LV-2 Incomer VCB Breaker */}
              {renderBreaker(780, 420, sldState.vcbLV2, '11 KV LV-2 Incomer VCB', 'LV-2', 'vcbLV2', '11 KV Incomer 2')}

              {/* Conductor to 11 KV Bus Section 2 */}
              <line x1="780" y1="438" x2="780" y2="465" stroke={isBus2Live ? '#10b981' : '#64748b'} strokeWidth="3.5" />
            </g>

            {/* ============================================================== */}
            {/* 5. 11 KV BUSBAR SECTIONS & COMMON 11 KV P.T. */}
            {/* ============================================================== */}
            <g id="busbar-11kv">
              {/* 11 KV Bus Section 1 (Under Incomer 1) */}
              <rect
                x="140"
                y="465"
                width="400"
                height="8"
                rx="4"
                fill="url(#bus11kvGrad)"
                stroke="#059669"
                strokeWidth="1.5"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'BUS',
                  id: 'bus-11kv-1',
                  title: '11 KV बस सेक्शन 1 (Bus Section 1)',
                  data: {
                    incomer: 'LV-1 (PTR-1)',
                    feeders: '11 KV सफाळा (205), DFCCIL रेल्वे एक्सप्रेस (204), SPARE (206)',
                    pt: '11 KV Common Bus PT'
                  }
                })}
              />
              <text x="340" y="460" textAnchor="middle" fill="#34d399" fontSize="10.5" fontWeight="bold">
                11 KV BUS SECTION 1 (PTR-1)
              </text>

              {/* Bus Coupler between Section 1 & Section 2 */}
              <line x1="540" y1="469" x2="550" y2="469" stroke="#64748b" strokeWidth="2.5" />
              {renderBreaker(560, 469, sldState.busCouplerStatus, '11 KV Bus Coupler', 'BC-11', 'busCouplerStatus', '11 KV Bus Coupler')}
              <line x1="570" y1="469" x2="580" y2="469" stroke="#64748b" strokeWidth="2.5" />

              {/* 11 KV Bus Section 2 (Under Incomer 2) */}
              <rect
                x="580"
                y="465"
                width="400"
                height="8"
                rx="4"
                fill="url(#bus11kvGrad)"
                stroke="#059669"
                strokeWidth="1.5"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'BUS',
                  id: 'bus-11kv-2',
                  title: '11 KV बस सेक्शन 2 (Bus Section 2)',
                  data: {
                    incomer: 'LV-2 (PTR-2)',
                    feeders: '11 KV पारगाव (201), 11 KV नवघर (203), SPARE (202)',
                    pt: '11 KV Common Bus PT'
                  }
                })}
              />
              <text x="780" y="460" textAnchor="middle" fill="#34d399" fontSize="10.5" fontWeight="bold">
                11 KV BUS SECTION 2 (PTR-2)
              </text>

              {/* COMMON 11 KV P.T. (As user specified: "11kv side ला सर्वांना कॉमन पी.टी. आहे") */}
              <line x1="560" y1="486" x2="560" y2="505" stroke="#f59e0b" strokeWidth="2" />
              {renderPT(560, 515, '11 KV Common Bus PT', '11kV/√3 / 110V/√3', 'pt-common-11')}
              <rect x="495" y="542" width="130" height="18" rx="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1" />
              <text x="560" y="554" textAnchor="middle" fill="#fbbf24" fontSize="7.5" fontWeight="bold">
                ★ 11 KV COMMON BUS P.T. ★
              </text>
            </g>

            {/* ============================================================== */}
            {/* 6. OUTGOING FEEDERS ON INCOMER 1 (BUS 1): 3 BAYS */}
            {/* - Bay 205: 11 KV सफाळा फिडर */}
            {/* - Bay 204: 11 KV DFCCIL RAILWAY EXPRESS FEEDER */}
            {/* - Bay 206: SPARE */}
            {/* ============================================================== */}
            {/* Feeder 1: 11 KV सफाळा फिडर (205) */}
            <g id="feeder-205">
              <line x1="200" y1="473" x2="200" y2="505" stroke={isBus1Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderBreaker(200, 520, sldState.vcbFeeder205, '11 KV सफाळा फिडर', '205', 'vcbFeeder205', '11 KV सफाळा फिडर')}
              <line x1="200" y1="538" x2="200" y2="560" stroke={isFeeder205Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderCT(200, 570, 'Feeder 205 CT', '200/5 A', 'ct-f205')}
              <line x1="200" y1="582" x2="200" y2="600" stroke={isFeeder205Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderMeter(175, 608, '11 KV Saphale Meter', 'meter-f205')}
              <line x1="200" y1="600" x2="200" y2="640" stroke={isFeeder205Live ? '#10b981' : '#64748b'} strokeWidth="3" />

              {/* Feeder Arrow & Label Card */}
              <polygon points="195,640 205,640 200,650" fill={isFeeder205Live ? '#10b981' : '#64748b'} />
              <rect
                x="135"
                y="655"
                width="130"
                height="50"
                rx="6"
                fill="#0f172a"
                stroke={isFeeder205Live ? '#10b981' : '#475569'}
                strokeWidth="1.5"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'VCB',
                  id: 'feeder-205',
                  title: '11 KV सफाळा फिडर (Bay 205)',
                  data: {
                    feederName: '11 KV सफाळा फिडर',
                    bay: '205',
                    current: `${sldState.loadFeeder205Amps} A`,
                    status: sldState.vcbFeeder205,
                    ctRatio: '200/5 A',
                    relay: 'MiCOM P111 (50/51, 50N/51N)'
                  }
                })}
              />
              <text x="200" y="670" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="bold">
                11KV सफाळा फिडर (205)
              </text>
              <text x="200" y="684" textAnchor="middle" fill="#34d399" fontSize="9" fontWeight="600">
                लोड: {sldState.loadFeeder205Amps} A | 2.1 MW
              </text>
              <text x="200" y="697" textAnchor="middle" fill="#94a3b8" fontSize="8">
                CT: 200/5A | ग्रामीण/व्यापारी
              </text>
            </g>

            {/* Feeder 2: 11 KV DFCCIL RAILWAY EXPRESS FEEDER (204) */}
            <g id="feeder-204">
              <line x1="330" y1="473" x2="330" y2="505" stroke={isBus1Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderBreaker(330, 520, sldState.vcbFeeder204, 'DFCCIL RAILWAY EXPRESS', '204', 'vcbFeeder204', '11 KV DFCCIL RAILWAY EXPRESS FEEDER')}
              <line x1="330" y1="538" x2="330" y2="560" stroke={isFeeder204Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderCT(330, 570, 'Feeder 204 CT', '200/5 A', 'ct-f204')}
              <line x1="330" y1="582" x2="330" y2="600" stroke={isFeeder204Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderMeter(305, 608, 'DFCCIL Railway Meter', 'meter-f204')}
              <line x1="330" y1="600" x2="330" y2="640" stroke={isFeeder204Live ? '#10b981' : '#64748b'} strokeWidth="3" />

              <polygon points="325,640 335,640 330,650" fill={isFeeder204Live ? '#10b981' : '#64748b'} />
              <rect
                x="268"
                y="655"
                width="144"
                height="50"
                rx="6"
                fill="#0f172a"
                stroke={isFeeder204Live ? '#f59e0b' : '#475569'}
                strokeWidth="2"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'VCB',
                  id: 'feeder-204',
                  title: '11 KV DFCCIL RAILWAY EXPRESS FEEDER (Bay 204)',
                  data: {
                    feederName: '11 KV DFCCIL RAILWAY EXPRESS FEEDER',
                    bay: '204',
                    current: `${sldState.loadFeeder204Amps} A`,
                    status: sldState.vcbFeeder204,
                    priority: 'अति महत्त्वाचा रेल्वे डेडिकेटेड एक्सप्रेस फिडर',
                    ctRatio: '200/5 A',
                    relay: 'ABB REF615'
                  }
                })}
              />
              <text x="340" y="670" textAnchor="middle" fill="#fbbf24" fontSize="9" fontWeight="800">
                11KV DFCCIL RAILWAY (204)
              </text>
              <text x="340" y="684" textAnchor="middle" fill="#34d399" fontSize="9" fontWeight="600">
                लोड: {sldState.loadFeeder204Amps} A | 1.7 MW
              </text>
              <text x="340" y="697" textAnchor="middle" fill="#f59e0b" fontSize="8" fontWeight="bold">
                ★ रेल्वे एक्सप्रेस डेडिकेटेड ★
              </text>
            </g>

            {/* Feeder 3: 11 KV SPARE BAY (206) */}
            <g id="feeder-206">
              <line x1="460" y1="473" x2="460" y2="505" stroke={isBus1Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderBreaker(460, 520, sldState.vcbFeeder206, 'SPARE Bay (206)', '206', 'vcbFeeder206', '11 KV SPARE Bay (206)')}
              <line x1="460" y1="538" x2="460" y2="560" stroke="#64748b" strokeWidth="2" strokeDasharray="4,4" />
              {renderCT(460, 570, 'Spare 206 CT', '100/5 A', 'ct-f206')}
              <line x1="460" y1="582" x2="460" y2="640" stroke="#64748b" strokeWidth="2" strokeDasharray="4,4" />

              <rect
                x="415"
                y="655"
                width="90"
                height="50"
                rx="6"
                fill="#0f172a"
                stroke="#64748b"
                strokeWidth="1.5"
                strokeDasharray="4,4"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'VCB',
                  id: 'feeder-206',
                  title: '11 KV SPARE Bay (206)',
                  data: { status: 'OPEN (स्पेयर बे उपलब्ध)', ctRatio: '100/5 A', bay: '206' }
                })}
              />
              <text x="460" y="675" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="bold">
                SPARE (206)
              </text>
              <text x="460" y="692" textAnchor="middle" fill="#64748b" fontSize="8.5">
                भविष्यातील फिडर
              </text>
            </g>

            {/* ============================================================== */}
            {/* 7. OUTGOING FEEDERS ON INCOMER 2 (BUS 2): 3 BAYS */}
            {/* - Bay 201: 11 KV पारगाव फिडर */}
            {/* - Bay 203: 11 KV नवघर फिडर */}
            {/* - Bay 202: SPARE */}
            {/* ============================================================== */}
            {/* Feeder 4: 11 KV पारगाव फिडर (201) */}
            <g id="feeder-201">
              <line x1="660" y1="473" x2="660" y2="505" stroke={isBus2Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderBreaker(660, 520, sldState.vcbFeeder201, '11 KV पारगाव फिडर', '201', 'vcbFeeder201', '11 KV पारगाव फिडर')}
              <line x1="660" y1="538" x2="660" y2="560" stroke={isFeeder201Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderCT(660, 570, 'Feeder 201 CT', '200/5 A', 'ct-f201')}
              <line x1="660" y1="582" x2="660" y2="600" stroke={isFeeder201Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderMeter(635, 608, '11 KV Pargaon Meter', 'meter-f201')}
              <line x1="660" y1="600" x2="660" y2="640" stroke={isFeeder201Live ? '#10b981' : '#64748b'} strokeWidth="3" />

              <polygon points="655,640 665,640 660,650" fill={isFeeder201Live ? '#10b981' : '#64748b'} />
              <rect
                x="595"
                y="655"
                width="130"
                height="50"
                rx="6"
                fill="#0f172a"
                stroke={isFeeder201Live ? '#10b981' : '#475569'}
                strokeWidth="1.5"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'VCB',
                  id: 'feeder-201',
                  title: '11 KV पारगाव फिडर (Bay 201)',
                  data: {
                    feederName: '11 KV पारगाव फिडर',
                    bay: '201',
                    current: `${sldState.loadFeeder201Amps} A`,
                    status: sldState.vcbFeeder201,
                    ctRatio: '200/5 A',
                    relay: 'MiCOM P111'
                  }
                })}
              />
              <text x="660" y="670" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="bold">
                11KV पारगाव फिडर (201)
              </text>
              <text x="660" y="684" textAnchor="middle" fill="#34d399" fontSize="9" fontWeight="600">
                लोड: {sldState.loadFeeder201Amps} A | 1.8 MW
              </text>
              <text x="660" y="697" textAnchor="middle" fill="#94a3b8" fontSize="8">
                CT: 200/5A | सागरी/कृषी
              </text>
            </g>

            {/* Feeder 5: 11 KV नवघर फिडर (203) */}
            <g id="feeder-203">
              <line x1="790" y1="473" x2="790" y2="505" stroke={isBus2Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderBreaker(790, 520, sldState.vcbFeeder203, '11 KV नवघर फिडर', '203', 'vcbFeeder203', '11 KV नवघर फिडर')}
              <line x1="790" y1="538" x2="790" y2="560" stroke={isFeeder203Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderCT(790, 570, 'Feeder 203 CT', '200/5 A', 'ct-f203')}
              <line x1="790" y1="582" x2="790" y2="600" stroke={isFeeder203Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderMeter(765, 608, '11 KV Navghar Meter', 'meter-f203')}
              <line x1="790" y1="600" x2="790" y2="640" stroke={isFeeder203Live ? '#10b981' : '#64748b'} strokeWidth="3" />

              <polygon points="785,640 795,640 790,650" fill={isFeeder203Live ? '#10b981' : '#64748b'} />
              <rect
                x="725"
                y="655"
                width="130"
                height="50"
                rx="6"
                fill="#0f172a"
                stroke={isFeeder203Live ? '#10b981' : '#475569'}
                strokeWidth="1.5"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'VCB',
                  id: 'feeder-203',
                  title: '11 KV नवघर फिडर (Bay 203)',
                  data: {
                    feederName: '11 KV नवघर फिडर',
                    bay: '203',
                    current: `${sldState.loadFeeder203Amps} A`,
                    status: sldState.vcbFeeder203,
                    ctRatio: '200/5 A',
                    relay: 'MiCOM P111'
                  }
                })}
              />
              <text x="790" y="670" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="bold">
                11KV नवघर फिडर (203)
              </text>
              <text x="790" y="684" textAnchor="middle" fill="#34d399" fontSize="9" fontWeight="600">
                लोड: {sldState.loadFeeder203Amps} A | 2.2 MW
              </text>
              <text x="790" y="697" textAnchor="middle" fill="#94a3b8" fontSize="8">
                CT: 200/5A | गावठाण/कृषी
              </text>
            </g>

            {/* Feeder 6: 11 KV SPARE BAY (202) */}
            <g id="feeder-202">
              <line x1="920" y1="473" x2="920" y2="505" stroke={isBus2Live ? '#10b981' : '#64748b'} strokeWidth="3" />
              {renderBreaker(920, 520, sldState.vcbFeeder202, 'SPARE Bay (202)', '202', 'vcbFeeder202', '11 KV SPARE Bay (202)')}
              <line x1="920" y1="538" x2="920" y2="560" stroke="#64748b" strokeWidth="2" strokeDasharray="4,4" />
              {renderCT(920, 570, 'Spare 202 CT', '100/5 A', 'ct-f202')}
              <line x1="920" y1="582" x2="920" y2="640" stroke="#64748b" strokeWidth="2" strokeDasharray="4,4" />

              <rect
                x="875"
                y="655"
                width="90"
                height="50"
                rx="6"
                fill="#0f172a"
                stroke="#64748b"
                strokeWidth="1.5"
                strokeDasharray="4,4"
                className="cursor-pointer"
                onClick={() => setSelectedElement({
                  type: 'VCB',
                  id: 'feeder-202',
                  title: '11 KV SPARE Bay (202)',
                  data: { status: 'OPEN (स्पेयर बे उपलब्ध)', ctRatio: '100/5 A', bay: '202' }
                })}
              />
              <text x="920" y="675" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="bold">
                SPARE (202)
              </text>
              <text x="920" y="692" textAnchor="middle" fill="#64748b" fontSize="8.5">
                भविष्यातील फिडर
              </text>
            </g>
          </svg>
        </div>
      </div>

      {/* Bottom Quick Control Dock */}
      <div className="bg-slate-900 border-t border-slate-800 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-medium">त्वरित ब्रेकर ऑपरेशन (Click to Switch):</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => handleToggleBreaker('vcbPtr1HV')}
              className={`px-2.5 py-1 rounded font-semibold border transition ${
                sldState.vcbPtr1HV === 'CLOSED'
                  ? 'bg-red-500/20 text-red-300 border-red-500/40 hover:bg-red-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
              }`}
            >
              HV-1 PTR-1: {sldState.vcbPtr1HV}
            </button>
            <button
              onClick={() => handleToggleBreaker('vcbPtr2HV')}
              className={`px-2.5 py-1 rounded font-semibold border transition ${
                sldState.vcbPtr2HV === 'CLOSED'
                  ? 'bg-red-500/20 text-red-300 border-red-500/40 hover:bg-red-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
              }`}
            >
              HV-2 PTR-2: {sldState.vcbPtr2HV}
            </button>
            <button
              onClick={() => handleToggleBreaker('vcbFeeder205')}
              className={`px-2 py-1 rounded font-medium border ${
                sldState.vcbFeeder205 === 'CLOSED' ? 'bg-red-900/40 text-red-300 border-red-700/50' : 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50'
              }`}
            >
              205 सफाळा: {sldState.vcbFeeder205}
            </button>
            <button
              onClick={() => handleToggleBreaker('vcbFeeder204')}
              className={`px-2 py-1 rounded font-medium border ${
                sldState.vcbFeeder204 === 'CLOSED' ? 'bg-red-900/40 text-red-300 border-red-700/50' : 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50'
              }`}
            >
              204 DFCCIL: {sldState.vcbFeeder204}
            </button>
            <button
              onClick={() => handleToggleBreaker('vcbFeeder201')}
              className={`px-2 py-1 rounded font-medium border ${
                sldState.vcbFeeder201 === 'CLOSED' ? 'bg-red-900/40 text-red-300 border-red-700/50' : 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50'
              }`}
            >
              201 पारगाव: {sldState.vcbFeeder201}
            </button>
            <button
              onClick={() => handleToggleBreaker('vcbFeeder203')}
              className={`px-2 py-1 rounded font-medium border ${
                sldState.vcbFeeder203 === 'CLOSED' ? 'bg-red-900/40 text-red-300 border-red-700/50' : 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50'
              }`}
            >
              203 नवघर: {sldState.vcbFeeder203}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              onUpdateSLDState({
                ...sldState,
                vcbPtr1HV: 'CLOSED',
                vcbPtr2HV: 'CLOSED',
                vcbLV1: 'CLOSED',
                vcbLV2: 'CLOSED',
                vcbFeeder205: 'CLOSED',
                vcbFeeder204: 'CLOSED',
                vcbFeeder201: 'CLOSED',
                vcbFeeder203: 'CLOSED'
              });
            }}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold flex items-center gap-1.5 transition"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            सर्व नॉर्मल चार्ज करा
          </button>
        </div>
      </div>

      {/* Component Inspector Modal / Drawer */}
      {selectedElement && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95">
            <div className="bg-slate-800/80 px-5 py-4 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/20 text-amber-400 rounded-lg">
                  <Info className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">{selectedElement.title}</h3>
                  <p className="text-xs text-slate-400">उपकेंद्र उपकरण तांत्रिक माहिती व तपासणी पत्रक</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedElement(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="p-5 max-h-[460px] overflow-y-auto space-y-4 text-xs">
              {/* If Transformer */}
              {selectedElement.type === 'TRANSFORMER' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div><span className="text-slate-400">क्षमता:</span> <span className="font-semibold text-white">{selectedElement.data?.capacityMVA} MVA</span></div>
                    <div><span className="text-slate-400">व्होल्टेज रेशो:</span> <span className="font-semibold text-white">{selectedElement.data?.voltageRatio}</span></div>
                    <div><span className="text-slate-400">मेक (Make):</span> <span className="font-semibold text-white">{selectedElement.data?.make}</span></div>
                    <div><span className="text-slate-400">सिरिअल नं:</span> <span className="font-semibold text-white font-mono">{selectedElement.data?.serialNumber}</span></div>
                    <div><span className="text-slate-400">व्हेक्टर ग्रुप:</span> <span className="font-semibold text-white">{selectedElement.data?.vectorGroup}</span></div>
                    <div><span className="text-slate-400">% Impedance:</span> <span className="font-semibold text-white">{selectedElement.data?.impedancePercent}%</span></div>
                    <div><span className="text-slate-400">ऑइल BDV:</span> <span className="font-semibold text-emerald-400">{selectedElement.data?.oilBDVkV} kV (सुरक्षित)</span></div>
                    <div><span className="text-slate-400">टॅप पोझिशन:</span> <span className="font-semibold text-amber-300">Tap {selectedElement.data?.currentTap} of 17</span></div>
                    <div><span className="text-slate-400">वाइंडिंग टेम्प (WTI):</span> <span className="font-semibold text-white">{selectedElement.data?.windingTempC}°C</span></div>
                    <div><span className="text-slate-400">ऑइल टेम्प (OTI):</span> <span className="font-semibold text-white">{selectedElement.data?.oilTempC}°C</span></div>
                    <div className="col-span-2"><span className="text-slate-400">सिलिका जेल स्थिती:</span> <span className="font-semibold text-sky-400">{selectedElement.data?.silicaGelCondition}</span></div>
                  </div>
                </div>
              )}

              {/* If VCB Breaker */}
              {selectedElement.type === 'VCB' && (
                <div className="space-y-3">
                  <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                      <span className="text-slate-400">वर्तमान स्थिती (Status):</span>
                      <span className={`px-2.5 py-1 rounded font-bold ${
                        selectedElement.data?.status === 'CLOSED'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                          : selectedElement.data?.status === 'OPEN'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                      }`}>
                        {selectedElement.data?.status === 'CLOSED' ? 'CLOSED (सप्लाय चालू)' : selectedElement.data?.status === 'OPEN' ? 'OPEN (बंद)' : 'TRIPPED (ट्रिप)'}
                      </span>
                    </div>
                    {selectedElement.data?.vcbData && (
                      <div className="grid grid-cols-2 gap-2 pt-1 text-slate-300">
                        <div><span className="text-slate-400">मेक:</span> {selectedElement.data.vcbData.make}</div>
                        <div><span className="text-slate-400">रेटेड करंट:</span> {selectedElement.data.vcbData.ratedCurrentAmps} A</div>
                        <div><span className="text-slate-400">ब्रेकिंग क्षमता:</span> {selectedElement.data.vcbData.breakingCapacityKA} kA</div>
                        <div><span className="text-slate-400">ऑपरेशन काउंन्टर:</span> {selectedElement.data.vcbData.operationCounter} Ops</div>
                        <div><span className="text-slate-400">कंट्रोल व्होल्टेज:</span> 110V DC</div>
                        <div><span className="text-slate-400">शेवटची दुरुस्ती:</span> {selectedElement.data.vcbData.lastOverhaulDate}</div>
                      </div>
                    )}
                  </div>

                  {/* Actions for this Breaker */}
                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      onClick={() => {
                        if (selectedElement.data?.key) {
                          handleToggleBreaker(selectedElement.data.key);
                          setSelectedElement(null);
                        }
                      }}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition"
                    >
                      <Power className="w-4 h-4" />
                      ब्रेकर स्थिती टॉगल करा (Switch ON / OFF)
                    </button>

                    {selectedElement.data?.feederName && (
                      <button
                        onClick={() => {
                          if (selectedElement.data?.key) {
                            handleSimulateTrip(
                              selectedElement.data.key,
                              selectedElement.data.feederName,
                              selectedElement.data.bayNumber
                            );
                            setSelectedElement(null);
                          }
                        }}
                        className="w-full py-2 bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500 text-amber-300 font-semibold rounded-lg flex items-center justify-center gap-2 transition"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        फॉल्ट ट्रिपिंग सिम्युलेट करा व नोंद करा
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* If CT */}
              {selectedElement.type === 'CT' && (
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                  <div><span className="text-slate-400">स्थान:</span> <span className="font-semibold text-white">{selectedElement.data?.location || selectedElement.title}</span></div>
                  <div><span className="text-slate-400">रेशो (Ratio):</span> <span className="font-mono text-cyan-300 font-bold">{selectedElement.data?.ratio}</span></div>
                  <div><span className="text-slate-400">अचूकता वर्ग Core 1 (Metering):</span> <span className="text-white">{selectedElement.data?.accuracyClassCore1 || '0.2S'}</span></div>
                  <div><span className="text-slate-400">अचूकता वर्ग Core 2 (Protection):</span> <span className="text-white">{selectedElement.data?.accuracyClassCore2 || '5P10 / 5P20'}</span></div>
                  <div><span className="text-slate-400">बर्डन (Burden):</span> <span className="text-white">{selectedElement.data?.burdenVA || 15} VA</span></div>
                  <div><span className="text-slate-400">आरोग्य स्थिती:</span> <span className="text-emerald-400 font-semibold">Healthy (चाचणी अहवाल नॉर्मल)</span></div>
                </div>
              )}

              {/* If PT */}
              {selectedElement.type === 'PT' && (
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                  <div><span className="text-slate-400">स्थान:</span> <span className="font-semibold text-white">{selectedElement.data?.location || selectedElement.title}</span></div>
                  <div><span className="text-slate-400">व्होल्टेज रेशो:</span> <span className="font-mono text-amber-300 font-bold">{selectedElement.data?.ratio}</span></div>
                  <div><span className="text-slate-400">अचूकता वर्ग:</span> <span className="text-white">{selectedElement.data?.accuracyClass || '0.2 / 3P'}</span></div>
                  <div><span className="text-slate-400">फ्युज रेटिंग:</span> <span className="text-white">2 Amps HT HRC Fuse</span></div>
                  <div><span className="text-slate-400">वैशिष्ट्य:</span> <span className="text-sky-300">
                    {selectedElement.id.includes('common') ? 'दोन्ही ट्रान्सफॉर्मर/फिडरसाठी कॉमन पी.टी.' : 'मेन लाईन पी.टी.'}
                  </span></div>
                </div>
              )}

              {/* If Incomer or Bus */}
              {(selectedElement.type === 'INCOMER' || selectedElement.type === 'BUS') && (
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2 text-slate-300">
                  {Object.entries(selectedElement.data || {}).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-slate-400 capitalize">{k}:</span>
                      <span className="font-semibold text-white">{String(v)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-800/80 px-5 py-3 border-t border-slate-700 flex justify-end">
              <button
                onClick={() => setSelectedElement(null)}
                className="px-4 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition"
              >
                बंद करा
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
