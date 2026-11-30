import React, { useState } from 'react';
import { ArrowLeft, Plus, Edit3, Eye, X, Cpu, Save, Copy } from 'lucide-react';
import {
  AuxNameplate,
  CTNameplate,
  NameplateCategory,
  PTNameplate,
  SubstationRecord,
  TransformerNameplate,
  VCBNameplate
} from '../../types/portal';

interface EquipmentMasterViewProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  onBack: () => void;
  onOpenNameplate: (cat: NameplateCategory, id: string | null) => void;
}

export const EquipmentMasterView: React.FC<EquipmentMasterViewProps> = ({
  sub,
  isAdmin,
  onBack,
  onOpenNameplate
}) => {
  const [tab, setTab] = useState<NameplateCategory>('transformers');

  const tabs: { id: NameplateCategory; label: string; count: number }[] = [
    { id: 'transformers', label: 'ट्रान्सफॉर्मर (T/F)', count: sub.nameplates.transformers.length },
    { id: 'cts', label: 'C.T. (R-Y-B)', count: sub.nameplates.cts.length },
    { id: 'pts', label: 'P.T. (R-Y-B)', count: sub.nameplates.pts.length },
    { id: 'vcbs', label: 'VCB ब्रेकर्स', count: sub.nameplates.vcbs.length },
    { id: 'aux', label: 'मीटर्स, चार्जर व रिले', count: sub.nameplates.aux.length }
  ];

  return (
    <section className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold px-3 py-1.5 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>मुख्यपृष्ठ</span>
          </button>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              उपकरण मास्टर (संपूर्ण R-Y-B नेमप्लेट डेटा)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ट्रान्सफॉर्मर, R-Y-B CT/PT, VCB ब्रेकर, एनर्जी मीटर्स, बॅटरी चार्जर व प्रोटेक्शन रिले तपशील
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => onOpenNameplate(tab, null)}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>नवीन उपकरण जोडा</span>
          </button>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              tab === t.id
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-400'
            }`}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {/* Transformers */}
      {tab === 'transformers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sub.nameplates.transformers.map((tf) => (
            <div
              key={tf.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                    {tf.bay}
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {tf.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenNameplate('transformers', tf.id)}
                  className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold px-2.5 py-1.5 rounded-lg"
                >
                  {isAdmin ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{isAdmin ? 'संपादन' : 'पहा'}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div className="bg-slate-50 dark:bg-slate-800/70 p-2 rounded-lg">
                  <span className="text-slate-500 block text-[10px]">Make / Year</span>
                  <span className="font-bold">{tf.make} ({tf.year})</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/70 p-2 rounded-lg">
                  <span className="text-slate-500 block text-[10px]">Serial No.</span>
                  <span className="font-bold font-mono">{tf.serialNo}</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/70 p-2 rounded-lg">
                  <span className="text-slate-500 block text-[10px]">Capacity / Ratio</span>
                  <span className="font-bold">{tf.capacity} • {tf.voltageRatio}</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/70 p-2 rounded-lg">
                  <span className="text-slate-500 block text-[10px]">Impedance / Vector</span>
                  <span className="font-bold">{tf.impedance} • {tf.vectorGroup}</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/70 p-2 rounded-lg">
                  <span className="text-slate-500 block text-[10px]">Oil / Total Wt</span>
                  <span className="font-bold">{tf.oilQty} / {tf.totalWeight}</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/70 p-2 rounded-lg">
                  <span className="text-slate-500 block text-[10px]">Tap Changer</span>
                  <span className="font-bold">{tf.tapChanger}</span>
                </div>
              </div>
              {tf.notes && (
                <div className="text-xs text-slate-600 dark:text-slate-400 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900 rounded-lg px-3 py-2">
                  {tf.notes}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* CTs with R-Y-B Phase Tables */}
      {tab === 'cts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sub.nameplates.cts.map((ct) => {
            const st = (ct.status || 'In Service (ON)').toLowerCase();
            const statusCls = st.includes('fault')
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800'
              : st.includes('spare') || st.includes('maint')
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
            return (
              <div
                key={ct.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                        {ct.bay} • MF: {ct.mf} • Ratio: {ct.connectedRatio}
                      </span>
                      {ct.status && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusCls}`}>
                          {ct.status}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {ct.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenNameplate('cts', ct.id)}
                    className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold px-2.5 py-1.5 rounded-lg shrink-0"
                  >
                    {isAdmin ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{isAdmin ? 'संपादन' : 'पहा'}</span>
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Available: <strong>{ct.availableRatios || '—'}</strong> • STC: <strong>{ct.stc || '—'}</strong> • {ct.insulationType || '—'}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                    <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                      <tr>
                        <th className="px-2 py-1.5 text-left">फेज</th>
                        <th className="px-2 py-1.5 text-left">Make</th>
                        <th className="px-2 py-1.5 text-left">Serial No.</th>
                        <th className="px-2 py-1.5 text-left">Year</th>
                        <th className="px-2 py-1.5 text-left">Metering Core</th>
                        <th className="px-2 py-1.5 text-left">Protection Core</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {(['R', 'Y', 'B'] as const).map((ph) => {
                        const info = ct.phases?.[ph];
                        const phColor =
                          ph === 'R'
                            ? 'text-rose-600 dark:text-rose-400'
                            : ph === 'Y'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-blue-600 dark:text-blue-400';
                        return (
                          <tr key={ph}>
                            <td className={`px-2 py-1.5 font-black whitespace-nowrap ${phColor}`}>{ph}-Ph</td>
                            <td className="px-2 py-1.5">{info?.make || '—'}</td>
                            <td className="px-2 py-1.5 font-mono">{info?.serialNo || '—'}</td>
                            <td className="px-2 py-1.5 font-semibold whitespace-nowrap">{info?.year || '—'}</td>
                            <td className="px-2 py-1.5">{info?.metCore || '—'}</td>
                            <td className="px-2 py-1.5">{info?.protCore || '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {ct.notes && (
                  <div className="text-xs text-slate-600 dark:text-slate-400 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900 rounded-lg px-3 py-2">
                    {ct.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* PTs with R-Y-B Phase Tables */}
      {tab === 'pts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sub.nameplates.pts.map((pt) => {
            const st = (pt.status || 'In Service (ON)').toLowerCase();
            const statusCls = st.includes('fault')
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800'
              : st.includes('spare') || st.includes('maint')
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
            return (
              <div
                key={pt.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                        {pt.bay} • {pt.voltageRatio}
                      </span>
                      {pt.status && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusCls}`}>
                          {pt.status}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {pt.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenNameplate('pts', pt.id)}
                    className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold px-2.5 py-1.5 rounded-lg shrink-0"
                  >
                    {isAdmin ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{isAdmin ? 'संपादन' : 'पहा'}</span>
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Voltage Factor: <strong>{pt.voltageFactor || '—'}</strong> • {pt.insulationType || '—'}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                    <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                      <tr>
                        <th className="px-2 py-1.5 text-left">फेज</th>
                        <th className="px-2 py-1.5 text-left">Make</th>
                        <th className="px-2 py-1.5 text-left">Serial No.</th>
                        <th className="px-2 py-1.5 text-left">Year</th>
                        <th className="px-2 py-1.5 text-left">Metering Wdg</th>
                        <th className="px-2 py-1.5 text-left">Protection Wdg</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {(['R', 'Y', 'B'] as const).map((ph) => {
                        const info = pt.phases?.[ph];
                        const phColor =
                          ph === 'R'
                            ? 'text-rose-600 dark:text-rose-400'
                            : ph === 'Y'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-blue-600 dark:text-blue-400';
                        return (
                          <tr key={ph}>
                            <td className={`px-2 py-1.5 font-black whitespace-nowrap ${phColor}`}>{ph}-Ph</td>
                            <td className="px-2 py-1.5">{info?.make || '—'}</td>
                            <td className="px-2 py-1.5 font-mono">{info?.serialNo || '—'}</td>
                            <td className="px-2 py-1.5 font-semibold whitespace-nowrap">{info?.year || '—'}</td>
                            <td className="px-2 py-1.5">{info?.metWinding || '—'}</td>
                            <td className="px-2 py-1.5">{info?.protWinding || '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {pt.notes && (
                  <div className="text-xs text-slate-600 dark:text-slate-400 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900 rounded-lg px-3 py-2">
                    {pt.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* VCB Table */}
      {tab === 'vcbs' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                <tr>
                  <th className="px-3 py-2.5">बे / नाव</th>
                  <th className="px-3 py-2.5">Make / S.No.</th>
                  <th className="px-3 py-2.5">Rated kV / Amp</th>
                  <th className="px-3 py-2.5">Breaking kA</th>
                  <th className="px-3 py-2.5">DC Coils</th>
                  <th className="px-3 py-2.5">स्थिती</th>
                  <th className="px-3 py-2.5 text-right">कृती</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {sub.nameplates.vcbs.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2">
                      <div className="font-bold text-slate-900 dark:text-white">{v.name}</div>
                      <div className="text-[11px] text-slate-500">{v.bay}</div>
                    </td>
                    <td className="px-3 py-2">
                      <div>{v.make} ({v.year})</div>
                      <div className="font-mono text-[11px] text-slate-500">{v.serialNo}</div>
                    </td>
                    <td className="px-3 py-2 font-semibold">{v.ratedKv} • {v.ratedAmp}</td>
                    <td className="px-3 py-2">{v.breakingKa}</td>
                    <td className="px-3 py-2">{v.closingCoil} / {v.tripCoil}</td>
                    <td className="px-3 py-2 font-bold text-emerald-700 dark:text-emerald-400">
                      {v.status}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenNameplate('vcbs', v.id)}
                        className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold px-2.5 py-1 rounded-lg"
                      >
                        {isAdmin ? 'संपादन' : 'पहा'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Aux & SECURE Meters */}
      {tab === 'aux' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {sub.nameplates.aux.map((a) => (
            <div
              key={a.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-2.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                    {a.bay}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenNameplate('aux', a.id)}
                    className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600"
                  >
                    {isAdmin ? 'संपादन' : 'पहा'}
                  </button>
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {a.name}
                </div>
                <div className="mt-2 text-xs space-y-1">
                  <div>
                    <span className="text-slate-500">Make:</span> <strong>{a.make}</strong> ({a.year})
                  </div>
                  <div>
                    <span className="text-slate-500">Serial No.:</span>{' '}
                    <strong className="font-mono text-indigo-700 dark:text-indigo-300">{a.serialNo}</strong>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">{a.spec}</div>
                </div>
              </div>
              {a.notes && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2">
                  {a.notes}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

// ==================== SHARED NAMEPLATE VIEW/EDIT MODAL ====================
interface NameplateModalProps {
  sub: SubstationRecord;
  cat: NameplateCategory;
  itemId: string | null;
  isAdmin: boolean;
  onClose: () => void;
  onSave: (
    cat: NameplateCategory,
    item: TransformerNameplate | CTNameplate | PTNameplate | VCBNameplate | AuxNameplate
  ) => void;
}

export const NameplateModal: React.FC<NameplateModalProps> = ({
  sub,
  cat,
  itemId,
  isAdmin,
  onClose,
  onSave
}) => {
  const existing = itemId
    ? (sub.nameplates[cat] as { id: string }[]).find((x) => x.id === itemId)
    : null;

  const [form, setForm] = useState<Record<string, any>>(() => {
    if (existing) {
      const cloned = JSON.parse(JSON.stringify(existing));
      if (cat === 'cts' || cat === 'pts') {
        cloned.phases = {
          R: { ...(cloned.phases?.R || {}) },
          Y: { ...(cloned.phases?.Y || {}) },
          B: { ...(cloned.phases?.B || {}) }
        };
      }
      return cloned;
    }
    const baseId = `${cat}_${Date.now()}`;
    if (cat === 'transformers') {
      return {
        id: baseId, bay: '', name: '', make: '', serialNo: '', year: '2025',
        capacity: '5 MVA', voltageRatio: '33 / 11 kV', ratedCurrent: '',
        impedance: '', vectorGroup: 'Dyn11', cooling: 'ONAN', tapChanger: 'OCTC',
        oilQty: '', coreWeight: '', totalWeight: '', status: 'In Service (ON)', notes: ''
      };
    }
    if (cat === 'cts') {
      return {
        id: baseId, bay: '', name: '', availableRatios: '400-200 / 5-5 A',
        connectedRatio: '200 / 5 A', mf: '40', insulationType: 'Outdoor Oil Filled (12/28/75 kV)',
        stc: '13.1 kA / 1s', status: 'In Service (ON)', notes: '',
        phases: {
          R: { make: '', serialNo: '', year: '', metCore: '', protCore: '' },
          Y: { make: '', serialNo: '', year: '', metCore: '', protCore: '' },
          B: { make: '', serialNo: '', year: '', metCore: '', protCore: '' }
        }
      };
    }
    if (cat === 'pts') {
      return {
        id: baseId, bay: '', name: '', voltageRatio: '11 kV / √3 : 110 V / √3',
        voltageFactor: '1.2 Cont.', insulationType: 'Outdoor Oil Filled (12/28/75 kV)', status: 'In Service (ON)', notes: '',
        phases: {
          R: { make: '', serialNo: '', year: '', metWinding: '', protWinding: '' },
          Y: { make: '', serialNo: '', year: '', metWinding: '', protWinding: '' },
          B: { make: '', serialNo: '', year: '', metWinding: '', protWinding: '' }
        }
      };
    }
    if (cat === 'vcbs') {
      return {
        id: baseId, bay: '', name: '', make: '', serialNo: '', year: '2025',
        ratedKv: '12 kV', ratedAmp: '800 A', breakingKa: '20 kA (3s)',
        closingCoil: '30 V DC', tripCoil: '30 V DC', motorVolt: '230 V AC / 30 V DC',
        status: 'In Service (ON)'
      };
    }
    return {
      id: baseId, bay: '', name: '', make: 'SECURE', serialNo: '', year: '2025',
      spec: '', status: 'In Service (ON)', notes: ''
    };
  });

  const setField = (k: string, v: string) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const setPhaseField = (ph: 'R' | 'Y' | 'B', k: string, v: string) =>
    setForm((prev) => ({
      ...prev,
      phases: {
        R: {},
        Y: {},
        B: {},
        ...(prev.phases || {}),
        [ph]: { ...(prev.phases?.[ph] || {}), [k]: v }
      }
    }));

  const copyRPhaseSpecsToYB = () => {
    if (!isAdmin) return;
    setForm((prev) => {
      const r = prev.phases?.R || {};
      const shared =
        cat === 'cts'
          ? {
              make: r.make || '',
              year: r.year || '',
              metCore: r.metCore || '',
              protCore: r.protCore || ''
            }
          : {
              make: r.make || '',
              year: r.year || '',
              metWinding: r.metWinding || '',
              protWinding: r.protWinding || ''
            };
      return {
        ...prev,
        phases: {
          R: { ...r },
          Y: { ...(prev.phases?.Y || {}), ...shared },
          B: { ...(prev.phases?.B || {}), ...shared }
        }
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    onSave(cat, form as any);
    onClose();
  };

  const disabled = !isAdmin;
  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:bg-slate-100 disabled:dark:bg-slate-800/60 disabled:opacity-75';

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-3xl w-full p-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              {existing ? form.name : 'नवीन उपकरण नेमप्लेट जोडा'}
            </h3>
            <p className="text-[11px] text-slate-500">
              {isAdmin
                ? 'ॲडमिन संपादन मोड — सर्व तपशील एडिट करून सेव्ह करा'
                : 'सदस्य व्यू (केवळ पाहण्यासाठी — Read-Only)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <datalist id="equip-status-options">
          <option value="In Service (ON)" />
          <option value="Spare / Standby" />
          <option value="Under Maintenance" />
          <option value="Faulty" />
          <option value="Replaced" />
        </datalist>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">उपकरणाचे नाव</label>
              <input
                type="text"
                required
                disabled={disabled}
                value={form.name || ''}
                onChange={(e) => setField('name', e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">बे / लोकेशन</label>
              <input
                type="text"
                required
                disabled={disabled}
                value={form.bay || ''}
                onChange={(e) => setField('bay', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {cat === 'transformers' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                ['make', 'Make'],
                ['serialNo', 'Serial No.'],
                ['year', 'Year'],
                ['capacity', 'Capacity'],
                ['voltageRatio', 'Voltage Ratio'],
                ['ratedCurrent', 'Rated Current'],
                ['impedance', 'Impedance (%)'],
                ['vectorGroup', 'Vector Group'],
                ['cooling', 'Cooling'],
                ['tapChanger', 'Tap Changer'],
                ['oilQty', 'Oil Quantity'],
                ['coreWeight', 'Core & Wdg Weight'],
                ['totalWeight', 'Total Weight'],
                ['status', 'स्थिती (Status)']
              ].map(([k, lbl]) => (
                <div key={k}>
                  <label className="block font-bold mb-1">{lbl}</label>
                  <input
                    type="text"
                    list={k === 'status' ? 'equip-status-options' : undefined}
                    disabled={disabled}
                    value={form[k] || ''}
                    onChange={(e) => setField(k, e.target.value)}
                    className={inputCls}
                  />
                </div>
              ))}
              <div className="col-span-2 sm:col-span-3">
                <label className="block font-bold mb-1">विशेष टिपणी (Notes)</label>
                <textarea
                  rows={2}
                  disabled={disabled}
                  value={form.notes || ''}
                  onChange={(e) => setField('notes', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {(cat === 'cts' || cat === 'pts') && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {cat === 'cts' ? (
                  <>
                    <div>
                      <label className="block font-bold mb-1">Available Ratios (उपलब्ध रेशो)</label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={form.availableRatios || ''}
                        onChange={(e) => setField('availableRatios', e.target.value)}
                        placeholder="उदा. 200-400/5 A"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Connected Ratio (कनेक्टेड रेशो)</label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={form.connectedRatio || ''}
                        onChange={(e) => setField('connectedRatio', e.target.value)}
                        placeholder="उदा. 400/200/5-5 A"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">M.F. (Multiplying Factor)</label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={form.mf || ''}
                        onChange={(e) => setField('mf', e.target.value)}
                        placeholder="उदा. 40 / 60 / 80 / 600"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Short Time Current (STC)</label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={form.stc || ''}
                        onChange={(e) => setField('stc', e.target.value)}
                        placeholder="उदा. 13.1 kA / 1s किंवा 25 kA / 1s"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Insulation Type / BIL</label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={form.insulationType || ''}
                        onChange={(e) => setField('insulationType', e.target.value)}
                        placeholder="उदा. Outdoor Oil Filled (12/28/75 kV)"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">स्थिती (Status)</label>
                      <input
                        type="text"
                        list="equip-status-options"
                        disabled={disabled}
                        value={form.status || ''}
                        onChange={(e) => setField('status', e.target.value)}
                        placeholder="In Service (ON)"
                        className={inputCls}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block font-bold mb-1">Voltage Ratio</label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={form.voltageRatio || ''}
                        onChange={(e) => setField('voltageRatio', e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Voltage Factor</label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={form.voltageFactor || ''}
                        onChange={(e) => setField('voltageFactor', e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Insulation Type / BIL</label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={form.insulationType || ''}
                        onChange={(e) => setField('insulationType', e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">स्थिती (Status)</label>
                      <input
                        type="text"
                        list="equip-status-options"
                        disabled={disabled}
                        value={form.status || ''}
                        onChange={(e) => setField('status', e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-slate-800 dark:text-slate-100">
                    R - Y - B फेजनिहाय संपूर्ण नेमप्लेट तपशील
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={copyRPhaseSpecsToYB}
                      className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                      title="R-Phase मधील Make, Year व Core/Winding तपशील Y आणि B फेजमध्ये कॉपी करा (Serial No. कायम राहील)"
                    >
                      <Copy className="w-3 h-3" />
                      <span>R-फेज → Y व B कॉपी</span>
                    </button>
                  )}
                </div>
                {(['R', 'Y', 'B'] as const).map((ph) => {
                  const badgeCls =
                    ph === 'R'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      : ph === 'Y'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      : 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-800';
                  const borderCls =
                    ph === 'R'
                      ? 'border-l-4 border-l-rose-500'
                      : ph === 'Y'
                      ? 'border-l-4 border-l-amber-500'
                      : 'border-l-4 border-l-blue-500';
                  return (
                    <div
                      key={ph}
                      className={`p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2 ${borderCls}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`inline-block text-[11px] font-black px-2 py-0.5 rounded-md border ${badgeCls}`}>
                          {ph}-Phase ({ph === 'R' ? 'Red' : ph === 'Y' ? 'Yellow' : 'Blue'})
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="block font-bold mb-0.5 text-[11px]">Make (कंपनी)</label>
                          <input
                            type="text"
                            disabled={disabled}
                            value={form.phases?.[ph]?.make || ''}
                            onChange={(e) => setPhaseField(ph, 'make', e.target.value)}
                            placeholder="उदा. Prasanna Electrotech"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="block font-bold mb-0.5 text-[11px]">Serial No. (अनुक्रमांक)</label>
                          <input
                            type="text"
                            disabled={disabled}
                            value={form.phases?.[ph]?.serialNo || ''}
                            onChange={(e) => setPhaseField(ph, 'serialNo', e.target.value)}
                            placeholder="उदा. SV/OD/1637"
                            className={`${inputCls} font-mono`}
                          />
                        </div>
                        <div>
                          <label className="block font-bold mb-0.5 text-[11px]">Year (उत्पादन वर्ष)</label>
                          <input
                            type="text"
                            disabled={disabled}
                            value={form.phases?.[ph]?.year || ''}
                            onChange={(e) => setPhaseField(ph, 'year', e.target.value)}
                            placeholder="उदा. 2021"
                            className={inputCls}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold mb-0.5 text-[11px]">
                            {cat === 'cts' ? 'Metering Core (VA व Class)' : 'Metering Winding (VA व Class)'}
                          </label>
                          <input
                            type="text"
                            disabled={disabled}
                            value={
                              cat === 'cts'
                                ? form.phases?.[ph]?.metCore || ''
                                : form.phases?.[ph]?.metWinding || ''
                            }
                            onChange={(e) =>
                              setPhaseField(ph, cat === 'cts' ? 'metCore' : 'metWinding', e.target.value)
                            }
                            placeholder={cat === 'cts' ? 'उदा. 15 VA, Class 0.5' : 'उदा. 100 VA, Class 0.5'}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="block font-bold mb-0.5 text-[11px]">
                            {cat === 'cts' ? 'Protection Core (VA व Class)' : 'Protection Winding (VA व Class)'}
                          </label>
                          <input
                            type="text"
                            disabled={disabled}
                            value={
                              cat === 'cts'
                                ? form.phases?.[ph]?.protCore || ''
                                : form.phases?.[ph]?.protWinding || ''
                            }
                            onChange={(e) =>
                              setPhaseField(ph, cat === 'cts' ? 'protCore' : 'protWinding', e.target.value)
                            }
                            placeholder={cat === 'cts' ? 'उदा. 15 VA, Class 5P10' : 'उदा. 100 VA, Class 3P'}
                            className={inputCls}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block font-bold mb-1">विशेष टिपणी / अतिरिक्त तांत्रिक माहिती (Notes)</label>
                <textarea
                  rows={2}
                  disabled={disabled}
                  value={form.notes || ''}
                  onChange={(e) => setField('notes', e.target.value)}
                  placeholder="IS मानक, Knee Point Voltage, टेस्टिंग तारीख किंवा रिप्लेसमेंट माहिती..."
                  className={inputCls}
                />
              </div>
            </>
          )}

          {cat === 'vcbs' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                ['make', 'Make'],
                ['serialNo', 'Serial No.'],
                ['year', 'Year'],
                ['ratedKv', 'Rated kV'],
                ['ratedAmp', 'Rated Amp'],
                ['breakingKa', 'Breaking kA'],
                ['closingCoil', 'Closing Coil'],
                ['tripCoil', 'Trip Coil'],
                ['motorVolt', 'Motor Voltage'],
                ['status', 'Status']
              ].map(([k, lbl]) => (
                <div key={k}>
                  <label className="block font-bold mb-1">{lbl}</label>
                  <input
                    type="text"
                    list={k === 'status' ? 'equip-status-options' : undefined}
                    disabled={disabled}
                    value={form[k] || ''}
                    onChange={(e) => setField(k, e.target.value)}
                    className={inputCls}
                  />
                </div>
              ))}
            </div>
          )}

          {cat === 'aux' && (
            <div className="grid grid-cols-2 gap-2.5">
              {[
                ['make', 'Make'],
                ['serialNo', 'Serial No.'],
                ['year', 'Year'],
                ['status', 'Status']
              ].map(([k, lbl]) => (
                <div key={k}>
                  <label className="block font-bold mb-1">{lbl}</label>
                  <input
                    type="text"
                    list={k === 'status' ? 'equip-status-options' : undefined}
                    disabled={disabled}
                    value={form[k] || ''}
                    onChange={(e) => setField(k, e.target.value)}
                    className={inputCls}
                  />
                </div>
              ))}
              <div className="col-span-2">
                <label className="block font-bold mb-1">Specification</label>
                <input type="text" disabled={disabled} value={form.spec || ''} onChange={(e) => setField('spec', e.target.value)} className={inputCls} />
              </div>
              <div className="col-span-2">
                <label className="block font-bold mb-1">Notes</label>
                <textarea rows={2} disabled={disabled} value={form.notes || ''} onChange={(e) => setField('notes', e.target.value)} className={inputCls} />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-bold"
            >
              बंद करा
            </button>
            {isAdmin && (
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>नेमप्लेट सेव्ह करा</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
