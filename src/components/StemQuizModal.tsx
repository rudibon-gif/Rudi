import { useState } from 'react';
import { Atom, Calculator, CheckCircle2, Cpu, Wrench, XCircle } from 'lucide-react';
import { PILLAR_META } from '../game/data';
import { StemPillar, StemQuestion } from '../game/types';

interface StemQuizModalProps {
  question: StemQuestion | null;
  quizNumber: number;
  onAnswerSelected: (isCorrect: boolean, pillar: StemPillar) => void;
  onResume: (wasCorrect: boolean) => void;
}

const PILLAR_ICONS: Record<StemPillar, typeof Atom> = {
  S: Atom,
  T: Cpu,
  E: Wrench,
  M: Calculator
};

export function StemQuizModal({
  question,
  quizNumber,
  onAnswerSelected,
  onResume
}: StemQuizModalProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!question) return null;

  const meta = PILLAR_META[question.pillar];
  const Icon = PILLAR_ICONS[question.pillar];
  const answered = selectedIndex !== null;
  const isCorrect = selectedIndex === question.correctIndex;
  const letters = ['A', 'B', 'C', 'D'];

  const handleSelect = (idx: number) => {
    if (answered) return;
    setSelectedIndex(idx);
    onAnswerSelected(idx === question.correctIndex, question.pillar);
  };

  const handleContinue = () => {
    const correct = isCorrect;
    setSelectedIndex(null);
    onResume(correct);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/88">
      <div
        className={`bg-slate-900 border-2 ${meta.accentBorder} rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl ${meta.badgeBg} ${meta.badgeText} flex items-center justify-center shrink-0`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-300">
                Gerbang {meta.code} · {meta.name} · {question.topic}
                {question.isSportsStem ? ' · STEM Olahraga' : ''}
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                Jawab Tepat untuk Aktifkan Turbo Boost
              </h3>
            </div>
          </div>
          <span className="font-mono-tech text-xs font-bold text-slate-300 shrink-0 pt-1">
            #{quizNumber}
          </span>
        </div>

        {/* Formula / Concept Hint */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 mb-3 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">Petunjuk Konsep:</span>
          <span className="font-mono-tech text-xs sm:text-sm font-semibold text-amber-300 text-right">
            {question.formulaHint}
          </span>
        </div>

        {/* Question */}
        <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 mb-4">
          <p className="text-sm sm:text-base font-semibold text-white leading-relaxed">
            {question.question}
          </p>
        </div>

        {/* Answer Options */}
        <div className="space-y-2.5">
          {question.options.map((opt, idx) => {
            let btnStyle =
              'bg-slate-800 hover:bg-slate-700/90 border-slate-700 hover:border-sky-400 text-slate-100';

            if (answered) {
              if (idx === question.correctIndex) {
                btnStyle = 'bg-emerald-950/90 border-emerald-400 text-emerald-100';
              } else if (idx === selectedIndex) {
                btnStyle = 'bg-rose-950/90 border-rose-400 text-rose-100';
              } else {
                btnStyle = 'bg-slate-900 border-slate-800 text-slate-400 opacity-70';
              }
            }

            return (
              <button
                key={idx}
                disabled={answered}
                onClick={() => handleSelect(idx)}
                className={`w-full text-left border-2 rounded-xl px-4 py-3 text-sm sm:text-base font-medium flex items-center gap-3 transition-colors ${btnStyle}`}
              >
                <span className="w-8 h-8 rounded-lg bg-slate-950 text-amber-300 font-mono-tech font-bold flex items-center justify-center shrink-0">
                  {letters[idx]}
                </span>
                <span className="flex-1">{opt}</span>
              </button>
            );
          })}
        </div>

        {/* STEM Feedback & Explanation */}
        {answered && (
          <div
            className={`mt-4 p-4 rounded-xl border ${
              isCorrect
                ? 'bg-emerald-950/85 border-emerald-500/70'
                : 'bg-rose-950/85 border-rose-500/70'
            }`}
          >
            <div className="flex items-center gap-2 font-display text-base sm:text-lg font-bold mb-1.5">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span className="text-emerald-300">Benar! +100 Skor & Turbo Boost Aktif</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  <span className="text-rose-300">Kurang Tepat! Polisi Mendekat</span>
                </>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {question.explanation}
            </p>
            <p className="text-xs text-slate-300 mt-2 pt-2 border-t border-white/10">
              <strong className="text-white">Aplikasi Nyata:</strong> {question.realWorldConnection}
            </p>

            <button
              onClick={handleContinue}
              className="mt-4 w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-base transition-colors"
            >
              Lanjut Melaju
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
