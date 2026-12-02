import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import confetti from 'canvas-confetti';
import { Pause, Play, Volume2, VolumeX, Sparkles } from 'lucide-react';
import type { AnimationStyle } from '@/types/domain';
import waxSealSvg from '@/assets/templates/vectors/wax-seal.svg';

interface InvitationAnimationLayerProps {
  style: AnimationStyle;
  accentHex: string;
  backgroundUrl?: string;
  animationEnabled: boolean;
  musicEnabled: boolean;
  openButtonLabel: string;
  headline: string;
  isInteractiveCover?: boolean;
  children: React.ReactNode;
}

/**
 * Unified Framer Motion + GSAP + Canvas Confetti animation engine.
 * Features a 3D wax-seal envelope opening, distinct particle systems per template style,
 * reduced-motion accessibility, pause/resume, and user-initiated ambient Web Audio chime.
 */
export function InvitationAnimationLayer({
  style,
  accentHex,
  backgroundUrl,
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
  const shimmerRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chimeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isInteractiveCover) {
      setOpened(true);
    }
  }, [isInteractiveCover]);

  // Distinct GSAP animation behaviors tailored by template animationStyle
  useEffect(() => {
    if (!effectiveAnimation || paused || !particlesRef.current) return;

    const ctx = gsap.context(() => {
      const nodes = particlesRef.current?.querySelectorAll('.anim-particle');
      if (nodes && nodes.length > 0) {
        nodes.forEach((node, idx) => {
          if (style === 'floral-petals') {
            gsap.fromTo(
              node,
              { y: -20, rotation: 0, opacity: 0.75 },
              {
                y: 420,
                x: idx % 2 === 0 ? 34 : -34,
                rotation: idx % 2 === 0 ? 220 : -180,
                opacity: 0,
                duration: 6.5 + (idx % 4) * 1.4,
                repeat: -1,
                ease: 'none',
                delay: idx * 0.65,
              }
            );
          } else if (style === 'celestial-shimmer' || style === 'royal-curtain') {
            gsap.to(node, {
              scale: idx % 2 === 0 ? 1.45 : 0.75,
              opacity: idx % 2 === 0 ? 0.95 : 0.2,
              y: idx % 2 === 0 ? -18 : 14,
              duration: 2.2 + (idx % 3) * 0.9,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
              delay: idx * 0.28,
            });
          } else if (style === 'parallax-editorial') {
            gsap.to(node, {
              y: idx % 2 === 0 ? -24 : 24,
              x: idx % 2 === 0 ? 14 : -14,
              rotation: idx % 2 === 0 ? 18 : -18,
              duration: 4.5 + (idx % 3) * 1.2,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
              delay: idx * 0.4,
            });
          } else {
            gsap.to(node, {
              y: -16,
              opacity: 0.55,
              duration: 3.4 + (idx % 3),
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
              delay: idx * 0.35,
            });
          }
        });
      }

      if (shimmerRef.current && (style === 'royal-curtain' || style === 'celestial-shimmer')) {
        gsap.fromTo(
          shimmerRef.current,
          { xPercent: -120 },
          {
            xPercent: 220,
            duration: 4.2,
            repeat: -1,
            repeatDelay: 2.5,
            ease: 'power2.inOut',
          }
        );
      }
    }, particlesRef);

    return () => ctx.revert();
  }, [effectiveAnimation, paused, style, opened]);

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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

  const triggerCelebrationBurst = () => {
    if (!effectiveAnimation) return;
    try {
      confetti({
        particleCount: 55,
        spread: 70,
        origin: { y: 0.65 },
        colors: [accentHex, '#fbbf24', '#f43f5e', '#ffffff'],
      });
    } catch {
      // Safe fallback in headless tests
    }
  };

  const handleOpenInvitation = () => {
    setOpened(true);
    if (style === 'confetti-burst' || style === 'royal-curtain' || style === 'floral-petals') {
      triggerCelebrationBurst();
    }
    if (musicEnabled && !audioPlaying) {
      startGentleChime();
    }
  };

  const toggleMusic = () => {
    if (audioPlaying) stopAudio();
    else startGentleChime();
  };

  const particlePositions = [8, 19, 31, 44, 57, 70, 82, 91];

  return (
    <div className="relative w-full overflow-hidden">
      {(effectiveAnimation || musicEnabled) && (
        <div className="flex flex-wrap items-center justify-end gap-2 mb-3 no-print">
          {effectiveAnimation && (
            <>
              <button
                type="button"
                onClick={triggerCelebrationBurst}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-950 border border-amber-300 hover:bg-amber-200 transition cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-amber-700" />
                <span>Celebrate</span>
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume animation' : 'Pause animation'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-stone-900/85 text-white hover:bg-stone-900 transition cursor-pointer"
              >
                {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                <span>{paused ? 'Resume Motion' : 'Pause Motion'}</span>
              </button>
            </>
          )}
          {musicEnabled && (
            <button
              type="button"
              onClick={toggleMusic}
              aria-label={audioPlaying ? 'Mute ambient chime' : 'Play ambient chime'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-stone-900/85 text-white hover:bg-stone-900 transition cursor-pointer"
            >
              {audioPlaying ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
              <span>{audioPlaying ? 'Mute Audio' : 'Play Chime'}</span>
            </button>
          )}
        </div>
      )}

      {/* Interactive 3D Envelope / Wax Seal Reveal Cover */}
      <AnimatePresence mode="wait">
        {!opened && isInteractiveCover && effectiveAnimation ? (
          <motion.div
            key="cover"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, rotateX: 18, y: -32, scale: 1.03 }}
            transition={{ duration: 0.65, ease: 'easeInOut' }}
            className="min-h-[460px] rounded-2xl border-2 p-8 flex flex-col items-center justify-center text-center shadow-2xl bg-stone-950 text-amber-50 relative overflow-hidden"
            style={{ borderColor: accentHex }}
          >
            {backgroundUrl && (
              <img
                src={backgroundUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-35 blur-[1px]"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/65 to-stone-950/85" />

            <motion.button
              type="button"
              onClick={handleOpenInvitation}
              animate={paused ? {} : { scale: [1, 1.07, 1], rotate: [0, 2, -2, 0] }}
              transition={{ duration: 3.4, repeat: Infinity }}
              aria-label={openButtonLabel}
              className="relative z-10 w-24 h-24 rounded-full flex items-center justify-center mb-5 cursor-pointer drop-shadow-xl"
            >
              <img src={waxSealSvg} alt="Royal Wax Seal" className="w-full h-full object-contain" />
            </motion.button>

            <p className="relative z-10 text-xs uppercase tracking-[0.28em] text-amber-200/90 mb-2">
              Tap Wax Seal to Unseal
            </p>
            <h3 className="relative z-10 font-display text-3xl sm:text-4xl font-semibold max-w-md mb-8 drop-shadow">
              {headline}
            </h3>
            <button
              type="button"
              onClick={handleOpenInvitation}
              className="relative z-10 px-8 py-3.5 rounded-full text-sm font-bold text-stone-950 shadow-xl hover:scale-105 transition cursor-pointer"
              style={{ backgroundColor: accentHex }}
            >
              {openButtonLabel}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="card"
            initial={effectiveAnimation ? { opacity: 0, y: 24, scale: 0.98 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="relative"
          >
            {/* Ambient GSAP particles + metallic gold shimmer sweep */}
            {effectiveAnimation && !paused && (
              <div
                ref={particlesRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden z-20"
              >
                {(style === 'royal-curtain' || style === 'celestial-shimmer') && (
                  <div
                    ref={shimmerRef}
                    className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/10 to-transparent skew-x-12"
                  />
                )}
                {particlePositions.map((leftPct, i) => (
                  <span
                    key={leftPct}
                    className="anim-particle absolute top-3 w-3 h-3 opacity-50"
                    style={{
                      left: `${leftPct}%`,
                      backgroundColor: i % 2 === 0 ? accentHex : '#fde68a',
                      borderRadius:
                        style === 'floral-petals'
                          ? '75% 0 75% 0'
                          : style === 'parallax-editorial'
                          ? '80% 10% 80% 10%'
                          : '9999px',
                      boxShadow:
                        style === 'celestial-shimmer'
                          ? `0 0 10px ${accentHex}`
                          : undefined,
                      transform: `scale(${0.75 + (i % 3) * 0.25})`,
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
