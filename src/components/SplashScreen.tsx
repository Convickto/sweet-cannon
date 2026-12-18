import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FrostingDripTop } from './CandyFrameDecorations';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const completedRef = useRef(false);

  const handleStart = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setStarted(true);
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const start = performance.now();
    const duration = 700;
    let raf = 0;

    const step = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(step);
      } else {
        setReady(true);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ready, handleStart]);

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bakery-wood-bg text-white px-6 overflow-hidden">
      <FrostingDripTop variant="strawberry" heightClass="h-6 sm:h-8" />

      {/* Spinning Lollipop Medallion */}
      <div className="relative mb-6 flex flex-col items-center">
        <svg viewBox="0 0 120 120" className="w-24 h-24 animate-lollipop drop-shadow-[0_6px_0_rgba(24,7,6,0.55)]" aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill="#ff5ca8" stroke="#2c110c" strokeWidth="6" />
          <path
            d="M60,60 m0,-36 a36,36 0 1,1 -0.1,0 M60,60 m0,-22 a22,22 0 1,0 0.1,0"
            fill="none"
            stroke="#fff7ee"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="60" cy="60" r="9" fill="#ffd63b" />
        </svg>
        <div className="w-3.5 h-10 -mt-2 rounded-b-full bg-[#f3c892] border-[2.5px] border-[#2c110c]" />
      </div>

      {/* Melt Logo */}
      <h1 className="font-candy text-4xl sm:text-5xl tracking-wide text-[#fff8ee] text-stroke-candy text-center mb-2">
        Sweet Cannon
      </h1>
      <p className="font-candy text-xl text-[#ffe76b] tracking-wider text-stroke-sm mb-8">
        Candy Defense
      </p>

      {/* Progress Bar */}
      <div className="w-64 h-4.5 rounded-full bg-[#240c09] border-[2.5px] border-[#85462f] overflow-hidden mb-5 p-0.5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#ff5ca8] via-[#ff88c0] to-[#ffd63b]"
          style={{ width: `${progress}%` }}
        />
      </div>

      {ready ? (
        <button
          type="button"
          disabled={started}
          onClick={handleStart}
          className="candy-btn-gold px-8 py-3 rounded-2xl disabled:opacity-80 font-candy text-xl tracking-wide transition-transform cursor-pointer whitespace-nowrap shrink-0"
        >
          Toque para começar
        </button>
      ) : (
        <p className="font-display font-bold text-sm text-[#ffe4b5] tabular-nums">Preparando calda... {progress}%</p>
      )}
    </div>
  );
};
