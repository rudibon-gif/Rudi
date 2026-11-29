import { X, ArrowLeftRight, AlertTriangle, Zap, Flag } from 'lucide-react';

interface HowToModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToModal({ open, onClose }: HowToModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            Cara Bermain & Pembelajaran STEM
          </h2>
          <button
            onClick={onClose}
            aria-label="Tutup Petunjuk"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-slate-200">
          <div className="flex items-start gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <ArrowLeftRight className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">1. Kendalikan Mobil Sport (3 Jalur)</p>
              <p className="text-slate-300 text-xs sm:text-sm mt-0.5">
                Gunakan tombol Panah Kiri/Kanan, tombol A/D di keyboard, atau geser layar & tombol sentuh di ponsel untuk berpindah jalur.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">2. Hindari Barikade & Kerucut</p>
              <p className="text-slate-300 text-xs sm:text-sm mt-0.5">
                Menabrak rintangan mengurangi kecepatan dan energi kinetik mobilmu sehingga mobil patroli polisi semakin mendekat.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <Zap className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">3. Masuki Gerbang STEM (S · T · E · M)</p>
              <p className="text-slate-300 text-xs sm:text-sm mt-0.5">
                Tabrak kotak bercahaya berlabel S (Sains), T (Teknologi), E (Rekayasa), atau M (Matematika). Jawaban tepat memberi +100 skor (+bonus beruntun) dan mengaktifkan Turbo Boost!
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <Flag className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">4. Pantau Telemetri & Capai 1.000 Meter</p>
              <p className="text-slate-300 text-xs sm:text-sm mt-0.5">
                Amati hubungan langsung kecepatan (km/j), hambatan udara (N), dan energi kinetik (kJ) hingga melintasi garis finis 1.000 meter.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-5 w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-base transition-colors"
        >
          Siap Meluncur
        </button>
      </div>
    </div>
  );
}
