import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { DEFAULT_MUSIC_CONFIG } from '../lib/mediaService';
import type { BackgroundMusicConfig } from '../types/database';

interface MusicControlProps {
  autoStartSignal: number;
  musicConfig?: BackgroundMusicConfig;
}

const AMBIENT_CHORDS: number[][] = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 261.63, 329.63, 440.0], // Fmaj7
  [196.0, 293.66, 392.0, 493.88], // G6
];

export function MusicControl({ autoStartSignal, musicConfig }: MusicControlProps) {
  const effectiveConfig = useMemo<BackgroundMusicConfig>(
    () => ({
      enabled: musicConfig?.enabled ?? DEFAULT_MUSIC_CONFIG.enabled,
      customAudioUrl: musicConfig?.customAudioUrl ?? DEFAULT_MUSIC_CONFIG.customAudioUrl,
      trackName: musicConfig?.trackName ?? DEFAULT_MUSIC_CONFIG.trackName,
      volume:
        typeof musicConfig?.volume === 'number'
          ? Math.min(100, Math.max(0, musicConfig.volume))
          : DEFAULT_MUSIC_CONFIG.volume,
      loop: musicConfig?.loop ?? DEFAULT_MUSIC_CONFIG.loop,
    }),
    [
      musicConfig?.enabled,
      musicConfig?.customAudioUrl,
      musicConfig?.trackName,
      musicConfig?.volume,
      musicConfig?.loop,
    ]
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [customAudioErroredUrl, setCustomAudioErroredUrl] = useState<string | null>(null);

  const activeCustomUrl =
    effectiveConfig.customAudioUrl && effectiveConfig.customAudioUrl !== customAudioErroredUrl
      ? effectiveConfig.customAudioUrl
      : null;

  const isPlayingRef = useRef(false);
  const userIntentPlayingRef = useRef(false);
  const wasPlayingBeforeVideoRef = useRef(false);
  const videoPlayingRef = useRef(false);
  const hasAutoStartedRef = useRef(false);

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const schedulerRef = useRef<number | null>(null);
  const chordIndexRef = useRef(0);

  const volumeRef = useRef(effectiveConfig.volume);
  volumeRef.current = effectiveConfig.volume;
  const loopRef = useRef(effectiveConfig.loop);
  loopRef.current = effectiveConfig.loop;
  const enabledRef = useRef(effectiveConfig.enabled);
  enabledRef.current = effectiveConfig.enabled;
  const activeCustomUrlRef = useRef(activeCustomUrl);
  activeCustomUrlRef.current = activeCustomUrl;

  const updatePlayingState = useCallback((next: boolean) => {
    isPlayingRef.current = next;
    setIsPlaying(next);
  }, []);

  const stopWebAudioScheduler = useCallback(() => {
    if (schedulerRef.current !== null) {
      window.clearInterval(schedulerRef.current);
      schedulerRef.current = null;
    }
  }, []);

  const suspendWebAudio = useCallback(() => {
    stopWebAudioScheduler();
    const ctx = audioCtxRef.current;
    if (ctx && ctx.state === 'running') {
      void ctx.suspend().catch(() => {});
    }
  }, [stopWebAudioScheduler]);

  const stopCustomAudio = useCallback(() => {
    const el = audioElementRef.current;
    if (el) {
      el.pause();
    }
  }, []);

  const playChordNote = useCallback((ctx: AudioContext, dest: GainNode, freq: number, delaySec: number) => {
    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delaySec);

    const start = ctx.currentTime + delaySec;
    noteGain.gain.setValueAtTime(0.0001, start);
    noteGain.gain.linearRampToValueAtTime(0.055, start + 0.55);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, start + 3.4);

    osc.connect(noteGain);
    noteGain.connect(dest);
    osc.start(start);
    osc.stop(start + 3.5);
  }, []);

  const scheduleAmbientBar = useCallback(() => {
    const ctx = audioCtxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master || ctx.state !== 'running') return;

    const chord = AMBIENT_CHORDS[chordIndexRef.current % AMBIENT_CHORDS.length];
    chordIndexRef.current += 1;

    chord.forEach((freq, idx) => {
      playChordNote(ctx, master, freq, idx * 0.24);
    });
  }, [playChordNote]);

  const startBuiltInAmbient = useCallback(() => {
    stopCustomAudio();
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) {
      updatePlayingState(false);
      return;
    }

    if (!audioCtxRef.current) {
      const ctx = new AudioContextCtor();
      const master = ctx.createGain();
      master.gain.value = (volumeRef.current / 100) * 0.42;
      master.connect(ctx.destination);
      audioCtxRef.current = ctx;
      masterGainRef.current = master;
    } else if (masterGainRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        (volumeRef.current / 100) * 0.42,
        audioCtxRef.current.currentTime,
        0.05
      );
    }

    const ctx = audioCtxRef.current;
    const beginLoop = () => {
      if (!enabledRef.current || !userIntentPlayingRef.current || videoPlayingRef.current) return;
      stopWebAudioScheduler();
      scheduleAmbientBar();
      schedulerRef.current = window.setInterval(scheduleAmbientBar, 3200);
      updatePlayingState(true);
    };

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(beginLoop)
        .catch(() => {
          updatePlayingState(false);
        });
    } else {
      beginLoop();
    }
  }, [scheduleAmbientBar, stopCustomAudio, stopWebAudioScheduler, updatePlayingState]);

  const startPlayback = useCallback(() => {
    if (!enabledRef.current) {
      updatePlayingState(false);
      return;
    }

    userIntentPlayingRef.current = true;

    const customUrl = activeCustomUrlRef.current;
    const el = audioElementRef.current;

    if (customUrl && el) {
      suspendWebAudio();
      el.volume = Math.min(1, Math.max(0, volumeRef.current / 100));
      el.loop = loopRef.current;

      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        updatePlayingState(true);
        void playPromise.catch((err: unknown) => {
          const domErr = err as { name?: string } | null;
          if (domErr?.name === 'NotAllowedError') {
            // Mobile browser blocked autoplay until next direct tap
            userIntentPlayingRef.current = false;
            updatePlayingState(false);
            return;
          }
          // Fall back gracefully to built-in ambient harmony if custom track cannot play
          setCustomAudioErroredUrl(customUrl);
          if (enabledRef.current && userIntentPlayingRef.current && !videoPlayingRef.current) {
            startBuiltInAmbient();
          }
        });
      } else {
        updatePlayingState(true);
      }
      return;
    }

    startBuiltInAmbient();
  }, [startBuiltInAmbient, suspendWebAudio, updatePlayingState]);

  const pausePlayback = useCallback(
    (clearUserIntent = true) => {
      if (clearUserIntent) {
        userIntentPlayingRef.current = false;
      }
      stopCustomAudio();
      suspendWebAudio();
      updatePlayingState(false);
    },
    [stopCustomAudio, suspendWebAudio, updatePlayingState]
  );

  // Create or update HTMLAudioElement ONLY when activeCustomUrl changes (never on theme change)
  useEffect(() => {
    const previousEl = audioElementRef.current;
    if (previousEl) {
      previousEl.pause();
      previousEl.onended = null;
      previousEl.onerror = null;
      audioElementRef.current = null;
    }

    if (!activeCustomUrl) {
      // If music was already playing via custom audio before being removed, smoothly continue with built-in audio
      if (enabledRef.current && userIntentPlayingRef.current && !videoPlayingRef.current) {
        startBuiltInAmbient();
      }
      return;
    }

    const audio = new Audio(activeCustomUrl);
    audio.preload = 'auto';
    audio.volume = Math.min(1, Math.max(0, volumeRef.current / 100));
    audio.loop = loopRef.current;

    audio.onended = () => {
      if (!loopRef.current) {
        userIntentPlayingRef.current = false;
        updatePlayingState(false);
      }
    };

    audio.onerror = () => {
      setCustomAudioErroredUrl(activeCustomUrl);
      if (enabledRef.current && userIntentPlayingRef.current && !videoPlayingRef.current) {
        startBuiltInAmbient();
      }
    };

    audioElementRef.current = audio;

    if (enabledRef.current && userIntentPlayingRef.current && !videoPlayingRef.current) {
      startPlayback();
    }

    return () => {
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      if (audioElementRef.current === audio) {
        audioElementRef.current = null;
      }
    };
  }, [activeCustomUrl, startBuiltInAmbient, startPlayback, updatePlayingState]);

  // Dynamically update volume & loop without restarting playback
  useEffect(() => {
    const normalized = Math.min(1, Math.max(0, effectiveConfig.volume / 100));
    if (audioElementRef.current) {
      audioElementRef.current.volume = normalized;
      audioElementRef.current.loop = effectiveConfig.loop;
    }
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        normalized * 0.42,
        audioCtxRef.current.currentTime,
        0.05
      );
    }
  }, [effectiveConfig.volume, effectiveConfig.loop]);

  // Suppress playback cleanly if admin disables background music
  useEffect(() => {
    if (!effectiveConfig.enabled) {
      wasPlayingBeforeVideoRef.current = false;
      pausePlayback(true);
    }
  }, [effectiveConfig.enabled, pausePlayback]);

  // Trigger softly on user interaction (opening envelope / skip intro)
  useEffect(() => {
    if (autoStartSignal > 0 && !hasAutoStartedRef.current) {
      hasAutoStartedRef.current = true;
      if (enabledRef.current && !videoPlayingRef.current) {
        startPlayback();
      }
    }
  }, [autoStartSignal, startPlayback]);

  // Pause/duck background music while WeddingVideoSection plays video, resume on pause/end
  useEffect(() => {
    const handleVideoPlayback = (event: Event) => {
      const customEvent = event as CustomEvent<{ active?: boolean }>;
      const videoActive = Boolean(customEvent.detail?.active);
      videoPlayingRef.current = videoActive;

      if (videoActive) {
        if (isPlayingRef.current) {
          wasPlayingBeforeVideoRef.current = true;
          pausePlayback(false);
        }
      } else if (wasPlayingBeforeVideoRef.current) {
        wasPlayingBeforeVideoRef.current = false;
        if (enabledRef.current) {
          startPlayback();
        }
      }
    };

    window.addEventListener('wedding-video-playback', handleVideoPlayback);
    return () => {
      window.removeEventListener('wedding-video-playback', handleVideoPlayback);
    };
  }, [pausePlayback, startPlayback]);

  // Cleanup all audio resources on unmount
  useEffect(() => {
    return () => {
      stopWebAudioScheduler();
      if (audioElementRef.current) {
        audioElementRef.current.pause();
        audioElementRef.current = null;
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopWebAudioScheduler]);

  const handleToggle = useCallback(() => {
    if (!enabledRef.current) return;
    if (isPlayingRef.current) {
      wasPlayingBeforeVideoRef.current = false;
      pausePlayback(true);
    } else {
      startPlayback();
    }
  }, [pausePlayback, startPlayback]);

  const [avoidMobilePinOverlap, setAvoidMobilePinOverlap] = useState(false);

  useEffect(() => {
    if (!effectiveConfig.enabled) {
      setAvoidMobilePinOverlap(false);
      return;
    }

    let rafId = 0;

    const evaluateOverlap = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (window.innerWidth >= 640) {
          setAvoidMobilePinOverlap(false);
          return;
        }
        const pinGroup = document.querySelector<HTMLElement>('[data-pin-input-group="true"]');
        if (!pinGroup) {
          setAvoidMobilePinOverlap(false);
          return;
        }

        const isPinFocused = pinGroup.contains(document.activeElement);
        const rect = pinGroup.getBoundingClientRect();
        const inBottomCornerBand =
          rect.height > 0 && rect.bottom > window.innerHeight - 96 && rect.top < window.innerHeight;

        setAvoidMobilePinOverlap(isPinFocused || inBottomCornerBand);
      });
    };

    evaluateOverlap();
    window.addEventListener('scroll', evaluateOverlap, { passive: true });
    window.addEventListener('resize', evaluateOverlap);
    document.addEventListener('focusin', evaluateOverlap);
    document.addEventListener('focusout', evaluateOverlap);

    const observer = new MutationObserver(evaluateOverlap);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', evaluateOverlap);
      window.removeEventListener('resize', evaluateOverlap);
      document.removeEventListener('focusin', evaluateOverlap);
      document.removeEventListener('focusout', evaluateOverlap);
      observer.disconnect();
    };
  }, [effectiveConfig.enabled]);

  if (!effectiveConfig.enabled) {
    return null;
  }

  return (
    <div
      className={`fixed right-4 z-50 transition-all duration-200 ${
        avoidMobilePinOverlap ? 'top-3 sm:top-auto sm:bottom-4' : 'bottom-4'
      }`}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={isPlaying}
        aria-label={isPlaying ? 'Pause wedding background music' : 'Play wedding background music'}
        title={
          effectiveConfig.trackName
            ? `${effectiveConfig.trackName} (${isPlaying ? 'Playing' : 'Paused'})`
            : isPlaying
              ? 'Music On'
              : 'Music Off'
        }
        style={{ outlineColor: 'var(--theme-gold)' }}
        className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-full emerald-pill-btn flex items-center gap-2 text-xs font-medium tracking-wide cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 transition-transform active:scale-[0.97]"
      >
        {isPlaying ? (
          <Volume2
            className="w-4 h-4 shrink-0"
            style={{ color: 'var(--theme-gold-light)' }}
            aria-hidden="true"
          />
        ) : (
          <VolumeX
            className="w-4 h-4 shrink-0 opacity-85"
            style={{ color: 'var(--theme-gold-light)' }}
            aria-hidden="true"
          />
        )}
        <span className="hidden sm:inline" style={{ color: 'var(--theme-on-primary-text)' }}>
          {isPlaying ? 'Music On' : 'Music Off'}
        </span>
      </button>
    </div>
  );
}
