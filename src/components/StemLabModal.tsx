import { useMemo, useState } from 'react';
import { X, Sliders, Atom, Cpu, Wrench, Calculator } from 'lucide-react';
import { PILLAR_META } from '../game/data';
import { StemPillar } from '../game/types';

interface StemLabModalProps {
  open: boolean;
  onClose: () => void;
}

const PILLAR_ICONS: Record<StemPillar, typeof Atom> = {
  S: Atom,
  T: Cpu,
  E: Wrench,
  M: Calculator
};

export function StemLabModal({ open, onClose }: StemLabModalProps) {
  const [activeTab, setActiveTab] = useState<'lab' | 'materi'>('lab');
  const [massKg, setMassKg] = useState(1300);
  const [forceN, setForceN] = useState(5500);
  const [dragCoeff, setDragCoeff] = useState(0.28);

  const physics = useMemo(() => {
    const accel = forceN / massKg;
    const testVelMs = 33.33; // 120 km/jam
    const dragAt120 = 0.5 * 1.225 * testVelMs * testVelMs * dragCoeff * 2.1;
    const netAccelAt120 = Math.max(0, (forceN - dragAt120) / massKg);
    const kineticKj = (0.5 * massKg * testVelMs * testVelMs) / 1000;
    // Perkiraan kecepatan puncak saat F_mesin = F_drag
    const maxSpeedMs = Math.sqrt(forceN / (0.5 * 1.225 * dragCoeff * 2.1));
    const maxSpeedKmh = maxSpeedMs * 3.6;

    // Kurva kecepatan v(t) selama 10 detik
    const points: { t: number; v: number }[] = [];
    let v = 0;
    const dt = 0.5;
    for (let t = 0; t <= 10; t += dt) {
      points.push({ t, v: Math.min(maxSpeedKmh, v * 3.6) });
      const fd = 0.5 * 1.225 * v * v * dragCoeff * 2.1;
      const a = Math.max(0, (forceN - fd) / massKg);
      v += a * dt;
    }

    return {
      accel: accel.toFixed(2),
      dragAt120: Math.round(dragAt120),
      netAccelAt120: netAccelAt120.toFixed(2),
      kineticKj: Math.round(kineticKj),
      maxSpeedKmh: Math.round(maxSpeedKmh),
      points
    };
  }, [massKg, forceN, dragCoeff]);

  if (!open) return null;

  const svgWidth = 420;
  const svgHeight = 140;
  const padX = 32;
  const padY = 16;
  const maxChartV = Math.max(180, physics.maxSpeedKmh + 20);
  const polylinePoints = physics.points
    .map((p) => {
      const x = padX + (p.t / 10) * (svgWidth - padX * 1.5);
      const y = svgHeight - padY - (p.v / maxChartV) * (svgHeight - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div>
            <p className="text-xs font-medium text-sky-400">
              Pembelajaran Berbasis STEM · Simulasi & Konsep
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              Laboratorium Fisika & Materi STEM
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup Laboratorium STEM"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tab */}
        <div className="px-6 pt-4">
          <div className="inline-flex p-1 bg-slate-950 border border-slate-800 rounded-xl gap-1">
            <button
              onClick={() => setActiveTab('lab')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                activeTab === 'lab'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Simulasi Fisika Mobil</span>
            </button>
            <button
              onClick={() => setActiveTab('materi')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                activeTab === 'materi'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Atom className="w-4 h-4" />
              <span>Ringkasan 4 Pilar STEM</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {activeTab === 'lab' ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Sliders */}
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm font-semibold mb-1.5">
                      <label htmlFor="slider-mass" className="text-slate-200">
                        Massa Mobil (m)
                      </label>
                      <span className="font-mono-tech text-sky-400">{massKg} kg</span>
                    </div>
                    <input
                      id="slider-mass"
                      type="range"
                      min={900}
                      max={2000}
                      step={20}
                      value={massKg}
                      onChange={(e) => setMassKg(Number(e.target.value))}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-1">
                      <span>900 kg (Ringan)</span>
                      <span>2.000 kg (Berat)</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm font-semibold mb-1.5">
                      <label htmlFor="slider-force" className="text-slate-200">
                        Gaya Dorong Mesin (F)
                      </label>
                      <span className="font-mono-tech text-emerald-400">{forceN} N</span>
                    </div>
                    <input
                      id="slider-force"
                      type="range"
                      min={3000}
                      max={8500}
                      step={100}
                      value={forceN}
                      onChange={(e) => setForceN(Number(e.target.value))}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-1">
                      <span>3.000 N</span>
                      <span>8.500 N (Turbo)</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm font-semibold mb-1.5">
                      <label htmlFor="slider-drag" className="text-slate-200">
                        Koefisien Drag Udara (Cd)
                      </label>
                      <span className="font-mono-tech text-amber-400">{dragCoeff.toFixed(2)}</span>
                    </div>
                    <input
                      id="slider-drag"
                      type="range"
                      min={0.20}
                      max={0.55}
                      step={0.01}
                      value={dragCoeff}
                      onChange={(e) => setDragCoeff(Number(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-1">
                      <span>0,20 (Aerodinamis)</span>
                      <span>0,55 (Kotak)</span>
                    </div>
                  </div>
                </div>

                {/* Live Chart & Metrics */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-300">
                        Kurva Kecepatan v(t) · 0–10 detik
                      </span>
                      <span className="font-mono-tech text-xs text-sky-400">
                        v_maks ≈ {physics.maxSpeedKmh} km/jam
                      </span>
                    </div>

                    <svg
                      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                      className="w-full h-36 bg-slate-900/70 rounded-lg border border-slate-800"
                    >
                      <line
                        x1={padX}
                        y1={svgHeight - padY}
                        x2={svgWidth - 10}
                        y2={svgHeight - padY}
                        stroke="#334155"
                        strokeWidth="1"
                      />
                      <line
                        x1={padX}
                        y1={padY}
                        x2={padX}
                        y2={svgHeight - padY}
                        stroke="#334155"
                        strokeWidth="1"
                      />
                      <polyline
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={polylinePoints}
                      />
                      <text x={padX + 4} y={padY + 10} fill="#94a3b8" fontSize="10">
                        {Math.round(maxChartV)} km/j
                      </text>
                      <text x={svgWidth - 36} y={svgHeight - 4} fill="#94a3b8" fontSize="10">
                        10 dtk
                      </text>
                    </svg>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-800">
                    <div>
                      <div className="text-xs text-slate-400">Percepatan Awal (a = F/m)</div>
                      <div className="font-mono-tech text-lg font-bold text-emerald-400">
                        {physics.accel} m/s²
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Hambatan Udara @ 120 km/j</div>
                      <div className="font-mono-tech text-lg font-bold text-amber-400">
                        {physics.dragAt120} N
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Energi Kinetik @ 120 km/j</div>
                      <div className="font-mono-tech text-lg font-bold text-sky-400">
                        {physics.kineticKj} kJ
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Percepatan Bersih @ 120 km/j</div>
                      <div className="font-mono-tech text-lg font-bold text-violet-400">
                        {physics.netAccelAt120} m/s²
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <strong className="text-white">Kesimpulan Eksperimen:</strong> Menurunkan massa (<em>m</em>) meningkatkan percepatan awal sesuai Hukum II Newton (<span className="font-mono-tech text-sky-300">a = F/m</span>), sedangkan mengecilkan koefisien drag (<span className="font-mono-tech text-amber-300">Cd</span>) mengurangi gaya hambat udara yang tumbuh kuadratik terhadap kecepatan (<span className="font-mono-tech text-amber-300">Fd ∝ v²</span>).
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(['S', 'T', 'E', 'M'] as StemPillar[]).map((code) => {
                const meta = PILLAR_META[code];
                const Icon = PILLAR_ICONS[code];
                return (
                  <div
                    key={code}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-9 h-9 rounded-lg ${meta.badgeBg} ${meta.badgeText} flex items-center justify-center shrink-0`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-400">
                          Pilar {meta.code} · {meta.english}
                        </div>
                        <h3 className="font-display text-lg font-bold text-white">{meta.name}</h3>
                      </div>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">{meta.summary}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors"
          >
            Kembali ke Balapan
          </button>
        </div>
      </div>
    </div>
  );
}
