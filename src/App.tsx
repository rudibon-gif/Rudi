import { useEffect, useRef, useState } from 'react';
import {
  Atom,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flag,
  FlaskConical,
  Home,
  Play,
  RotateCcw,
  ShieldAlert,
  Trophy,
  Volume2,
  VolumeX
} from 'lucide-react';
import { HowToModal } from './components/HowToModal';
import { StemLabModal } from './components/StemLabModal';
import { StemQuizModal } from './components/StemQuizModal';
import { CAR_CATALOG, LEARNING_MODES, PILLAR_META, TARGET_DISTANCE } from './game/data';
import { RacingEngine } from './game/RacingEngine';
import { soundEngine } from './game/sound';
import {
  BestRecord,
  HudToastMessage,
  LearningMode,
  LiveTelemetry,
  SceneState,
  StemMasteryRecord,
  StemPillar,
  StemQuestion
} from './game/types';

const INITIAL_TELEMETRY: LiveTelemetry = {
  score: 0,
  distanceMeters: 0,
  targetMeters: TARGET_DISTANCE,
  policeGapPct: 72,
  speedKmh: 83,
  speedMs: 23.1,
  accelMs2: 0,
  dragForceN: 192,
  kineticEnergyKj: 352,
  elapsedSec: 0,
  turboRemaining: 0,
  slowRemaining: 0,
  streak: 0
};

const EMPTY_MASTERY: StemMasteryRecord = {
  S: { correct: 0, total: 0 },
  T: { correct: 0, total: 0 },
  E: { correct: 0, total: 0 },
  M: { correct: 0, total: 0 }
};

const STORAGE_KEY = 'balap_edukasi_stem_best_v1';

function loadBestRecord(): BestRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { highScore: 0, bestAccuracy: 0, wins: 0 };
    return JSON.parse(raw) as BestRecord;
  } catch {
    return { highScore: 0, bestAccuracy: 0, wins: 0 };
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RacingEngine | null>(null);

  const [sceneState, setSceneState] = useState<SceneState>('SPLASH');
  const sceneStateRef = useRef<SceneState>('SPLASH');

  const [selectedCarIdx, setSelectedCarIdx] = useState(0);
  const [learningMode, setLearningMode] = useState<LearningMode>('ALL_STEM');
  const [muted, setMuted] = useState(false);

  const [telemetry, setTelemetry] = useState<LiveTelemetry>(INITIAL_TELEMETRY);
  const [activeQuestion, setActiveQuestion] = useState<StemQuestion | null>(null);
  const [quizCount, setQuizCount] = useState(0);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [stemMastery, setStemMastery] = useState<StemMasteryRecord>(EMPTY_MASTERY);
  const [toast, setToast] = useState<HudToastMessage | null>(null);

  const [showHowTo, setShowHowTo] = useState(false);
  const [showStemLab, setShowStemLab] = useState(false);
  const [showLiveTelemetry, setShowLiveTelemetry] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [bestRecord, setBestRecord] = useState<BestRecord>(() => loadBestRecord());

  const quizStatsRef = useRef({ count: 0, correct: 0 });
  const touchStartXRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    sceneStateRef.current = sceneState;
  }, [sceneState]);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new RacingEngine(mountEl, {
      onTelemetry: (snap) => setTelemetry(snap),
      onTriggerQuiz: (q) => {
        quizStatsRef.current.count += 1;
        setQuizCount(quizStatsRef.current.count);
        setActiveQuestion(q);
        setSceneState('QUIZ');
      },
      onToast: (msg) => {
        setToast(msg);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
          setToast(null);
        }, 2200);
      },
      onGameOver: (finalSnap) => {
        setTelemetry(finalSnap);
        setSceneState('GAMEOVER');
        saveBestRecord(finalSnap.score, false);
      },
      onVictory: (finalSnap) => {
        setTelemetry(finalSnap);
        setSceneState('VICTORY');
        saveBestRecord(finalSnap.score, true);
      },
      onContextLost: (lost) => setContextLost(lost)
    });

    engineRef.current = engine;

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const saveBestRecord = (finalScore: number, isWin: boolean) => {
    const { count, correct } = quizStatsRef.current;
    const acc = count > 0 ? Math.round((correct / count) * 100) : 100;
    setBestRecord((prev) => {
      const next: BestRecord = {
        highScore: Math.max(prev.highScore, finalScore),
        bestAccuracy: Math.max(prev.bestAccuracy, acc),
        wins: prev.wins + (isWin ? 1 : 0)
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Keyboard & swipe listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = sceneStateRef.current;
      if (state === 'PLAYING') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          engineRef.current?.moveLane(-1);
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          engineRef.current?.moveLane(1);
        }
      } else if (state === 'GARAGE') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          cycleCar(-1);
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          cycleCar(1);
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStartXRef.current = e.changedTouches[0].screenX;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (sceneStateRef.current !== 'PLAYING') return;
      const diffX = e.changedTouches[0].screenX - touchStartXRef.current;
      if (Math.abs(diffX) > 36) {
        engineRef.current?.moveLane(diffX > 0 ? 1 : -1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  const handleToggleAudio = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted && sceneStateRef.current === 'PLAYING') {
      soundEngine.startSiren();
    }
  };

  const goToGarage = () => {
    soundEngine.init();
    soundEngine.playLaneSwitch();
    engineRef.current?.enterGarage();
    setSceneState('GARAGE');
  };

  const backToSplash = () => {
    soundEngine.playLaneSwitch();
    engineRef.current?.enterSplash();
    setToast(null);
    setSceneState('SPLASH');
  };

  const cycleCar = (dir: -1 | 1) => {
    soundEngine.playLaneSwitch();
    setSelectedCarIdx((prev) => {
      const next = (prev + dir + CAR_CATALOG.length) % CAR_CATALOG.length;
      engineRef.current?.setSelectedCar(next);
      return next;
    });
  };

  const selectCarIndex = (idx: number) => {
    soundEngine.playLaneSwitch();
    setSelectedCarIdx(idx);
    engineRef.current?.setSelectedCar(idx);
  };

  const handleSelectLearningMode = (mode: LearningMode) => {
    soundEngine.playLaneSwitch();
    setLearningMode(mode);
    engineRef.current?.setLearningMode(mode);
  };

  const startRace = () => {
    quizStatsRef.current = { count: 0, correct: 0 };
    setQuizCount(0);
    setQuizCorrectCount(0);
    setStemMastery({
      S: { correct: 0, total: 0 },
      T: { correct: 0, total: 0 },
      E: { correct: 0, total: 0 },
      M: { correct: 0, total: 0 }
    });
    setActiveQuestion(null);
    setToast(null);
    engineRef.current?.setLearningMode(learningMode);
    engineRef.current?.startRace();
    setSceneState('PLAYING');
  };

  const handleAnswerSelected = (isCorrect: boolean, pillar: StemPillar) => {
    if (isCorrect) {
      soundEngine.playCorrectAndTurbo();
      quizStatsRef.current.correct += 1;
      setQuizCorrectCount(quizStatsRef.current.correct);
    } else {
      soundEngine.playWrong();
    }

    setStemMastery((prev) => ({
      ...prev,
      [pillar]: {
        correct: prev[pillar].correct + (isCorrect ? 1 : 0),
        total: prev[pillar].total + 1
      }
    }));

    engineRef.current?.applyQuizOutcome(isCorrect);
  };

  const handleResumeFromQuiz = (wasCorrect: boolean) => {
    setActiveQuestion(null);
    setSceneState('PLAYING');
    engineRef.current?.resumeRaceFromQuiz(wasCorrect);
  };

  const currentCar = CAR_CATALOG[selectedCarIdx];
  const progressPct = Math.min(100, (telemetry.distanceMeters / telemetry.targetMeters) * 100);
  const accuracyPct = quizCount > 0 ? Math.round((quizCorrectCount / quizCount) * 100) : 100;

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 text-slate-50 select-none">
      {/* Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0 w-full h-full" />

      {/* Context Lost Fallback Banner */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center">
          <div className="max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6">
            <h2 className="font-display text-xl font-bold text-white mb-2">
              Tampilan 3D Sedang Dipulihkan
            </h2>
            <p className="text-sm text-slate-300">
              Konteks grafis WebGL terputus sementara. Sistem sedang memulihkan lintasan balap secara otomatis.
            </p>
          </div>
        </div>
      )}

      {/* Danger Vignette when Police is Very Close (<= 28%) */}
      {sceneState === 'PLAYING' && telemetry.policeGapPct <= 28 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-10 pointer-events-none shadow-[inset_0_0_90px_rgba(239,68,68,0.55)]"
        />
      )}

      {/* Global Top-Right Audio Control */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-30 flex items-center gap-2">
        <button
          onClick={handleToggleAudio}
          title={muted ? 'Aktifkan Suara' : 'Matikan Suara'}
          aria-label={muted ? 'Aktifkan Suara' : 'Matikan Suara'}
          className="p-2.5 sm:p-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white shadow-lg transition-colors"
        >
          {muted ? (
            <VolumeX className="w-5 h-5 text-rose-400" />
          ) : (
            <Volume2 className="w-5 h-5 text-emerald-400" />
          )}
        </button>
      </div>

      {/* =================================================================== */}
      {/* SCENE 1: SPLASH SCREEN                                              */}
      {/* =================================================================== */}
      {sceneState === 'SPLASH' && (
        <div className="fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 bg-gradient-to-b from-slate-950/75 via-slate-950/25 to-slate-950/85">
          {/* Top Metadata Line (Zero Pill) */}
          <div className="flex items-center justify-between max-w-6xl w-full mx-auto pr-12">
            <div className="text-xs sm:text-sm font-semibold text-sky-300 tracking-wide">
              Edisi Pembelajaran Berbasis STEM · Sains · Teknologi · Rekayasa · Matematika
            </div>
            {bestRecord.highScore > 0 && (
              <div className="hidden sm:block font-mono-tech text-xs text-slate-200">
                Rekor Terbaik: {bestRecord.highScore} poin · Menang {bestRecord.wins}x
              </div>
            )}
          </div>

          {/* Center Hero Copy */}
          <div className="max-w-3xl mx-auto text-center my-auto px-2">
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_12px_rgba(2,6,23,0.9)] leading-[1.08] text-balance">
              Balap Edukasi STEM: Mobil Sport Dikejar Polisi
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-100 max-w-2xl mx-auto bg-slate-950/80 border border-slate-800 px-5 py-3 rounded-xl leading-relaxed">
              Pacu mobil sport di lintasan 3D, hindari barikade, pantau telemetri fisika gerak secara langsung, dan taklukkan gerbang kuis <strong>STEM &amp; Olahraga</strong> untuk mengaktifkan Turbo Boost.
            </p>
          </div>

          {/* Bottom Primary Actions */}
          <div className="max-w-xl w-full mx-auto mb-2 sm:mb-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={goToGarage}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display text-lg sm:text-xl font-bold px-6 py-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Mulai Bermain</span>
            </button>

            <button
              onClick={() => setShowStemLab(true)}
              className="bg-slate-900/95 hover:bg-slate-800 border border-sky-500/60 text-sky-300 font-display text-base font-bold px-5 py-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <FlaskConical className="w-5 h-5" />
              <span>Lab Fisika STEM</span>
            </button>

            <button
              onClick={() => setShowHowTo(true)}
              className="bg-slate-900/95 hover:bg-slate-800 border border-slate-700 text-slate-200 font-display text-base font-bold px-5 py-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-5 h-5" />
              <span>Petunjuk</span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SCENE 2: GARAGE & STEM LEARNING MODE SELECTION                      */}
      {/* =================================================================== */}
      {sceneState === 'GARAGE' && (
        <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
          {/* Top Bar */}
          <div className="flex items-center justify-between max-w-5xl w-full mx-auto pointer-events-auto pr-12">
            <button
              onClick={backToSplash}
              className="bg-slate-900/95 hover:bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-xl font-semibold text-sm flex items-center gap-2 shadow-lg transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>

            <h2 className="font-display text-lg sm:text-2xl font-bold text-white bg-slate-950/85 border border-slate-800 px-5 py-2 rounded-xl">
              Garasi Mobil &amp; Fokus STEM
            </h2>

            <button
              onClick={() => setShowStemLab(true)}
              className="hidden sm:flex bg-slate-900/95 hover:bg-slate-800 border border-sky-500/50 text-sky-300 px-4 py-2 rounded-xl font-semibold text-sm items-center gap-2 shadow-lg transition-colors"
            >
              <FlaskConical className="w-4 h-4" />
              <span>Lab STEM</span>
            </button>
          </div>

          {/* Left / Right Car Cycling */}
          <div className="flex items-center justify-between max-w-4xl w-full mx-auto my-auto pointer-events-auto px-1">
            <button
              onClick={() => cycleCar(-1)}
              aria-label="Mobil Sebelumnya"
              className="bg-slate-900/90 hover:bg-sky-500 hover:text-slate-950 border border-slate-700 text-white w-12 h-12 rounded-xl shadow-xl flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={() => cycleCar(1)}
              aria-label="Mobil Berikutnya"
              className="bg-slate-900/90 hover:bg-sky-500 hover:text-slate-950 border border-slate-700 text-white w-12 h-12 rounded-xl shadow-xl flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Bottom Dock: Car Specs + STEM Mode Selector */}
          <div className="pointer-events-auto max-w-3xl w-full mx-auto bg-slate-950/94 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-sky-400">
                  {currentCar.roleLabel} · Massa {currentCar.massKg} kg · Drag Cd {currentCar.dragCoeff}
                </div>
                <h3 className="font-display text-2xl font-bold text-white">{currentCar.name}</h3>
              </div>
              <div className="flex items-center gap-2">
                {CAR_CATALOG.map((car, idx) => (
                  <button
                    key={car.id}
                    onClick={() => selectCarIndex(idx)}
                    aria-label={`Pilih ${car.name}`}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === selectedCarIdx ? 'w-8 bg-sky-400' : 'w-2.5 bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300">{currentCar.desc}</p>

            {/* 3 Performance Bars */}
            <div className="grid grid-cols-3 gap-3 bg-slate-900 p-3 rounded-xl border border-slate-800">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Kecepatan</span>
                  <span className="font-mono-tech text-sky-400">{currentCar.speedStat}%</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-400 rounded-full"
                    style={{ width: `${currentCar.speedStat}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Kendali</span>
                  <span className="font-mono-tech text-emerald-400">{currentCar.handlingStat}%</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 rounded-full"
                    style={{ width: `${currentCar.handlingStat}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Turbo</span>
                  <span className="font-mono-tech text-amber-400">{currentCar.turboStat}%</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full"
                    style={{ width: `${currentCar.turboStat}%` }}
                  />
                </div>
              </div>
            </div>

            {/* STEM Topic Selector */}
            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                <Atom className="w-3.5 h-3.5 text-sky-400" />
                <span>Pilih Topik Pembelajaran STEM:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LEARNING_MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => handleSelectLearningMode(m.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      learningMode === m.id
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={startRace}
              className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg sm:text-xl font-bold py-3.5 rounded-xl shadow-lg transition-colors"
            >
              Pilih &amp; Mulai Balapan STEM
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SCENE 3: GAMEPLAY HUD & LIVE STEM TELEMETRY                         */}
      {/* =================================================================== */}
      {sceneState === 'PLAYING' && (
        <div className="fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 pointer-events-none">
          {/* Top HUD */}
          <div className="max-w-5xl w-full mx-auto pr-12 sm:pr-14 space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
              {/* Score */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl px-3.5 py-2 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-amber-300">Skor STEM</div>
                  <div className="font-mono-tech text-xl font-bold text-white leading-tight">
                    {telemetry.score}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Beruntun</div>
                  <div className="font-mono-tech text-sm font-bold text-emerald-400">
                    {telemetry.streak}x
                  </div>
                </div>
              </div>

              {/* Distance Progress */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl px-3.5 py-2">
                <div className="flex justify-between items-center text-[11px] font-semibold text-sky-300">
                  <span>Jarak Finis</span>
                  <span className="font-mono-tech">
                    {telemetry.distanceMeters}/{telemetry.targetMeters} m
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-sky-400 transition-all duration-100"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Police Distance Danger Bar */}
              <div className="col-span-2 bg-slate-950/90 border border-slate-800 rounded-xl px-3.5 py-2">
                <div className="flex justify-between items-center text-[11px] font-semibold">
                  <span className="text-slate-200 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    <span>Jarak Aman dari Polisi</span>
                  </span>
                  <span
                    className={`font-mono-tech font-bold ${
                      telemetry.policeGapPct > 55
                        ? 'text-emerald-400'
                        : telemetry.policeGapPct > 28
                          ? 'text-amber-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {telemetry.policeGapPct > 55
                      ? `AMAN (${telemetry.policeGapPct}%)`
                      : telemetry.policeGapPct > 28
                        ? `MENDEKAT (${telemetry.policeGapPct}%)`
                        : `BAHAYA (${telemetry.policeGapPct}%)`}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden mt-1.5 border border-slate-800">
                  <div
                    className={`h-full transition-all duration-100 ${
                      telemetry.policeGapPct > 55
                        ? 'bg-emerald-400'
                        : telemetry.policeGapPct > 28
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                    }`}
                    style={{ width: `${telemetry.policeGapPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Live STEM Physics Telemetry Bar (Collapsible) */}
            <div className="pointer-events-auto w-fit">
              <button
                onClick={() => setShowLiveTelemetry((v) => !v)}
                className="bg-slate-950/90 border border-slate-800 rounded-t-xl px-3 py-1 text-[11px] font-semibold text-sky-300 flex items-center gap-1.5 hover:text-white"
              >
                <Atom className="w-3.5 h-3.5" />
                <span>Telemetri Fisika STEM</span>
                {showLiveTelemetry ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showLiveTelemetry && (
                <div className="bg-slate-950/92 border border-slate-800 rounded-b-xl rounded-tr-xl px-3.5 py-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                  <div>
                    <span className="text-slate-400">v: </span>
                    <span className="font-mono-tech font-bold text-white">
                      {telemetry.speedKmh} km/j
                    </span>
                    <span className="font-mono-tech text-slate-400 ml-1">
                      ({telemetry.speedMs} m/s)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Fd (Drag): </span>
                    <span className="font-mono-tech font-bold text-amber-300">
                      {telemetry.dragForceN} N
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Ek: </span>
                    <span className="font-mono-tech font-bold text-sky-300">
                      {telemetry.kineticEnergyKj} kJ
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">t: </span>
                    <span className="font-mono-tech font-bold text-slate-200">
                      {telemetry.elapsedSec} dtk
                    </span>
                  </div>
                  {telemetry.turboRemaining > 0 && (
                    <div className="font-mono-tech font-bold text-emerald-400">
                      TURBO {telemetry.turboRemaining}s
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Event Toast */}
            {toast && (
              <div
                className={`mx-auto w-fit px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-xl border ${
                  toast.tone === 'turbo'
                    ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                    : toast.tone === 'danger'
                      ? 'bg-rose-950/95 border-rose-400 text-rose-200'
                      : 'bg-slate-900/95 border-sky-400 text-sky-200'
                }`}
              >
                {toast.text}
              </div>
            )}
          </div>

          {/* Bottom Touch & Keyboard Controls */}
          <div className="max-w-5xl w-full mx-auto flex items-end justify-between pb-2">
            <button
              onPointerDown={() => engineRef.current?.moveLane(-1)}
              aria-label="Pindah Jalur Kiri"
              className="pointer-events-auto bg-slate-950/90 active:bg-sky-500 active:text-slate-950 border border-slate-700 text-white w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-xl flex flex-col items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-7 h-7" />
              <span className="text-[10px] font-bold uppercase text-slate-300">Kiri</span>
            </button>

            <div className="hidden md:flex items-center gap-2 bg-slate-950/88 border border-slate-800 px-4 py-2 rounded-xl text-xs text-slate-300">
              <span>Kontrol:</span>
              <kbd className="px-2 py-0.5 bg-slate-800 rounded border border-slate-700 text-white font-mono-tech">
                A / ◀
              </kbd>
              <kbd className="px-2 py-0.5 bg-slate-800 rounded border border-slate-700 text-white font-mono-tech">
                D / ▶
              </kbd>
              <span>· Tabrak kotak S · T · E · M untuk Turbo</span>
            </div>

            <button
              onPointerDown={() => engineRef.current?.moveLane(1)}
              aria-label="Pindah Jalur Kanan"
              className="pointer-events-auto bg-slate-950/90 active:bg-sky-500 active:text-slate-950 border border-slate-700 text-white w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-xl flex flex-col items-center justify-center transition-colors"
            >
              <ChevronRight className="w-7 h-7" />
              <span className="text-[10px] font-bold uppercase text-slate-300">Kanan</span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SCENE 4: STEM QUIZ MODAL                                            */}
      {/* =================================================================== */}
      {sceneState === 'QUIZ' && (
        <StemQuizModal
          question={activeQuestion}
          quizNumber={quizCount}
          onAnswerSelected={handleAnswerSelected}
          onResume={handleResumeFromQuiz}
        />
      )}

      {/* =================================================================== */}
      {/* SCENE 5: GAME OVER                                                  */}
      {/* =================================================================== */}
      {sceneState === 'GAMEOVER' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/88">
          <div className="bg-slate-900 border-2 border-rose-500 rounded-2xl max-w-md w-full p-6 text-center shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mb-3">
              <ShieldAlert className="w-8 h-8 text-rose-400" />
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-rose-400">
              Tertangkap Polisi
            </h2>
            <p className="text-sm text-slate-300 mt-1 mb-4">
              Mobil patroli menyusulmu. Jawab tantangan STEM lebih tepat untuk mempertahankan Turbo Boost.
            </p>

            <div className="grid grid-cols-3 gap-2.5 bg-slate-950 p-3.5 rounded-xl border border-slate-800 mb-4">
              <div>
                <div className="text-xs text-slate-400">Skor Akhir</div>
                <div className="font-mono-tech text-xl font-bold text-amber-400">
                  {telemetry.score}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Jarak</div>
                <div className="font-mono-tech text-xl font-bold text-sky-400">
                  {telemetry.distanceMeters} m
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Kuis Benar</div>
                <div className="font-mono-tech text-xl font-bold text-emerald-400">
                  {quizCorrectCount}/{quizCount}
                </div>
              </div>
            </div>

            {/* STEM Mastery Breakdown */}
            <div className="grid grid-cols-4 gap-2 mb-5 text-xs">
              {(['S', 'T', 'E', 'M'] as StemPillar[]).map((p) => (
                <div key={p} className="bg-slate-950 border border-slate-800 rounded-lg py-2 px-1">
                  <div className={`font-bold ${PILLAR_META[p].badgeText}`}>{PILLAR_META[p].name}</div>
                  <div className="font-mono-tech text-slate-200 mt-0.5">
                    {stemMastery[p].correct}/{stemMastery[p].total}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={startRace}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display text-lg font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Main Lagi</span>
              </button>
              <button
                onClick={backToSplash}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white font-display text-base font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Kembali ke Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SCENE 6: VICTORY                                                    */}
      {/* =================================================================== */}
      {sceneState === 'VICTORY' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/88 overflow-hidden">
          <div className="relative z-10 bg-slate-900 border-2 border-amber-400 rounded-2xl max-w-md w-full p-6 text-center shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center mb-3">
              <Trophy className="w-8 h-8 text-amber-300" />
            </div>

            <div className="text-xs font-semibold text-emerald-400 mb-1">
              Misi Selesai · Garis Finis 1.000 Meter Tercapai
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Lolos &amp; Kuasai STEM!
            </h2>
            <p className="text-sm text-slate-300 mt-1 mb-4">
              Kamu berhasil menuntaskan balapan dalam {telemetry.elapsedSec} detik sambil menerapkan konsep Sains, Teknologi, Rekayasa, dan Matematika.
            </p>

            <div className="grid grid-cols-3 gap-2.5 bg-slate-950 p-3.5 rounded-xl border border-slate-800 mb-4">
              <div>
                <div className="text-xs text-slate-400">Total Skor</div>
                <div className="font-mono-tech text-xl font-bold text-amber-400">
                  {telemetry.score}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Kuis Benar</div>
                <div className="font-mono-tech text-xl font-bold text-emerald-400">
                  {quizCorrectCount}/{quizCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Akurasi</div>
                <div className="font-mono-tech text-xl font-bold text-sky-400">
                  {accuracyPct}%
                </div>
              </div>
            </div>

            {/* STEM Mastery Breakdown */}
            <div className="grid grid-cols-4 gap-2 mb-5 text-xs">
              {(['S', 'T', 'E', 'M'] as StemPillar[]).map((p) => (
                <div key={p} className="bg-slate-950 border border-slate-800 rounded-lg py-2 px-1">
                  <div className={`font-bold ${PILLAR_META[p].badgeText}`}>{PILLAR_META[p].name}</div>
                  <div className="font-mono-tech text-slate-200 mt-0.5">
                    {stemMastery[p].correct}/{stemMastery[p].total}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={startRace}
                className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Flag className="w-5 h-5" />
                <span>Balapan Lagi</span>
              </button>
              <button
                onClick={() => setShowStemLab(true)}
                className="w-full bg-slate-800 hover:bg-slate-700 border border-sky-500/40 text-sky-300 font-display text-base font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <FlaskConical className="w-4 h-4" />
                <span>Eksplorasi Lab Fisika STEM</span>
              </button>
              <button
                onClick={backToSplash}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white font-display text-base font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Kembali ke Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <HowToModal open={showHowTo} onClose={() => setShowHowTo(false)} />
      <StemLabModal open={showStemLab} onClose={() => setShowStemLab(false)} />
    </div>
  );
}
