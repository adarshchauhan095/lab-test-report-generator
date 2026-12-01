import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import confetti from 'canvas-confetti';
import { Pause, Play, Volume2, VolumeX, Sparkles } from 'lucide-react';
import type { AnimationStyle } from '@/types/domain';

interface InvitationAnimationLayerProps {
  style: AnimationStyle;
  accentHex: string;
  animationEnabled: boolean;
  musicEnabled: boolean;
  openButtonLabel: string;
  headline: string;
  isInteractiveCover?: boolean;
  children: React.ReactNode;
}

/**
 * Unified Framer Motion + GSAP + Canvas Confetti animation engine.
 * Respects reduced-motion preferences, user pause/resume, and browser autoplay policies
 * (ambient Web Audio synth chime plays ONLY after explicit user interaction).
 */
export function InvitationAnimationLayer({
  style,
  accentHex,
  animationEnabled,
  musicEnabled,
  openButtonLabel,
  headline,
  isInteractiveCover = true,
  children,
}: InvitationAnimationLayerProps) {
  const prefersReducedMotion = useReducedMotion();
  const effectiveAnimation = animationEnabled && !prefersReducedMotion;

  const [opened, setOpened] = useState(!isInteractiveCover || !effectiveAnimation);
  const [paused, setPaused] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);

  const particlesRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chimeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isInteractiveCover) {
      setOpened(true);
    }
  }, [isInteractiveCover]);

  // GSAP floating decorative motes / petals
  useEffect(() => {
    if (!effectiveAnimation || paused || !particlesRef.current) return;
    if (style !== 'floral-petals' && style !== 'celestial-shimmer' && style !== 'royal-curtain') {
      return;
    }

    const ctx = gsap.context(() => {
      const nodes = particlesRef.current?.querySelectorAll('.anim-particle');
      if (!nodes || nodes.length === 0) return;

      nodes.forEach((node, idx) => {
        gsap.to(node, {
          y: style === 'floral-petals' ? 140 : -50,
          x: idx % 2 === 0 ? 18 : -18,
          rotation: style === 'floral-petals' ? 160 : 45,
          opacity: style === 'celestial-shimmer' ? 0.85 : 0.65,
          duration: 3.8 + (idx % 4) * 1.1,
          repeat: -1,
          yoyo: style !== 'floral-petals',
          ease: 'sine.inOut',
          delay: idx * 0.25,
        });
      });
    }, particlesRef);

    return () => ctx.revert();
  }, [effectiveAnimation, paused, style, opened]);

  // Gentle Web Audio chime loop (no external mp3 dependencies, strictly user-triggered)
  const stopAudio = () => {
    if (chimeTimerRef.current) {
      window.clearInterval(chimeTimerRef.current);
      chimeTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioPlaying(false);
  };

  const startGentleChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const notes = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25];
      let step = 0;

      const playTone = () => {
        if (!audioCtxRef.current) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = notes[step % notes.length];
        step++;
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.45);
      };

      playTone();
      chimeTimerRef.current = window.setInterval(playTone, 1600);
      setAudioPlaying(true);
    } catch {
      setAudioPlaying(false);
    }
  };

  useEffect(() => {
    return () => stopAudio();
  }, []);

  const handleOpenInvitation = () => {
    setOpened(true);
    if (effectiveAnimation && style === 'confetti-burst') {
      try {
        confetti({
          particleCount: 65,
          spread: 75,
          origin: { y: 0.65 },
        });
      } catch {
        // Ignore in headless environments
      }
    }
    if (musicEnabled && !audioPlaying) {
      startGentleChime();
    }
  };

  const toggleMusic = () => {
    if (audioPlaying) {
      stopAudio();
    } else {
      startGentleChime();
    }
  };

  return (
    <div className="relative w-full overflow-hidden">
      {/* Control Strip */}
      {(effectiveAnimation || musicEnabled) && (
        <div className="flex items-center justify-end gap-2 mb-3 no-print">
          {effectiveAnimation && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume animation' : 'Pause animation'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-stone-900/80 text-white hover:bg-stone-900 transition cursor-pointer"
            >
              {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{paused ? 'Resume Motion' : 'Pause Motion'}</span>
            </button>
          )}
          {musicEnabled && (
            <button
              type="button"
              onClick={toggleMusic}
              aria-label={audioPlaying ? 'Mute ambient chime' : 'Play ambient chime'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-stone-900/80 text-white hover:bg-stone-900 transition cursor-pointer"
            >
              {audioPlaying ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
              <span>{audioPlaying ? 'Mute Audio' : 'Play Chime'}</span>
            </button>
          )}
        </div>
      )}

      {/* Interactive Curtain / Seal Cover */}
      <AnimatePresence mode="wait">
        {!opened && isInteractiveCover && effectiveAnimation ? (
          <motion.div
            key="cover"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 1.02 }}
            transition={{ duration: 0.55 }}
            className="min-h-[420px] rounded-2xl border p-8 flex flex-col items-center justify-center text-center shadow-xl bg-stone-950 text-amber-50 relative overflow-hidden"
            style={{ borderColor: accentHex }}
          >
            <motion.div
              animate={paused ? {} : { scale: [1, 1.06, 1], opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="w-16 h-16 rounded-full border-2 flex items-center justify-center mb-6"
              style={{ borderColor: accentHex }}
            >
              <Sparkles className="w-7 h-7" style={{ color: accentHex }} />
            </motion.div>
            <p className="text-xs uppercase tracking-[0.25em] text-amber-200/80 mb-2">
              Digital Invitation
            </p>
            <h3 className="font-display text-3xl sm:text-4xl font-semibold max-w-md mb-8">
              {headline}
            </h3>
            <button
              type="button"
              onClick={handleOpenInvitation}
              className="px-7 py-3 rounded-full text-sm font-semibold text-stone-950 shadow-lg hover:scale-105 transition cursor-pointer"
              style={{ backgroundColor: accentHex }}
            >
              {openButtonLabel}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="card"
            initial={effectiveAnimation ? { opacity: 0, y: 18 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="relative"
          >
            {/* Ambient GSAP particles overlay */}
            {effectiveAnimation && !paused && (
              <div
                ref={particlesRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden z-10"
              >
                {[12, 28, 46, 65, 84, 92].map((leftPct, i) => (
                  <span
                    key={leftPct}
                    className="anim-particle absolute top-4 w-2.5 h-2.5 rounded-full opacity-40"
                    style={{
                      left: `${leftPct}%`,
                      backgroundColor: accentHex,
                      borderRadius: style === 'floral-petals' ? '70% 0 70% 0' : '9999px',
                      transform: `scale(${0.8 + (i % 3) * 0.25})`,
                    }}
                  />
                ))}
              </div>
            )}

            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
