import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Music,
  Pause,
  Play,
  Repeat,
  Save,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatBytesCompact, validateAudioFile } from '../../../lib/mediaCompression';
import {
  removeCustomBackgroundMusic,
  saveBackgroundMusicSettings,
  saveCustomBackgroundMusic,
  type UploadProgressInfo,
} from '../../../lib/mediaService';
import type { BackgroundMusicConfig, WeddingMediaRecord } from '../../../types/database';

interface BackgroundMusicManagerProps {
  musicRecord: WeddingMediaRecord | null;
  musicConfig: BackgroundMusicConfig;
  disabled?: boolean;
  onRefresh: () => Promise<void>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

const PREVIEW_AMBIENT_CHORDS: number[][] = [
  [261.63, 329.63, 392.0, 493.88],
  [220.0, 261.63, 329.63, 392.0],
  [174.61, 261.63, 329.63, 440.0],
  [196.0, 293.66, 392.0, 493.88],
];

export function BackgroundMusicManager({
  musicRecord,
  musicConfig,
  disabled = false,
  onRefresh,
  onSuccess,
  onError,
}: BackgroundMusicManagerProps) {
  const [enabledDraft, setEnabledDraft] = useState(musicConfig.enabled);
  const [volumeDraft, setVolumeDraft] = useState(musicConfig.volume);
  const [loopDraft, setLoopDraft] = useState(musicConfig.loop);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressInfo | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewInfoLabel, setPreviewInfoLabel] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioCtxRef = useRef<AudioContext | null>(null);
  const previewGainRef = useRef<GainNode | null>(null);
  const previewTimerRef = useRef<number | null>(null);
  const previewChordIdxRef = useRef(0);

  // Sync local drafts when Supabase snapshot updates
  useEffect(() => {
    setEnabledDraft(musicConfig.enabled);
    setVolumeDraft(musicConfig.volume);
    setLoopDraft(musicConfig.loop);
  }, [musicConfig.enabled, musicConfig.volume, musicConfig.loop, musicConfig.customAudioUrl]);

  const stopPreview = useCallback(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
      previewAudioRef.current.onended = null;
      previewAudioRef.current.onerror = null;
      previewAudioRef.current = null;
    }
    if (previewTimerRef.current !== null) {
      window.clearInterval(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    if (previewAudioCtxRef.current && previewAudioCtxRef.current.state === 'running') {
      void previewAudioCtxRef.current.suspend().catch(() => {});
    }
    setIsPreviewPlaying(false);
  }, []);

  // Stop active preview cleanly if custom track URL changes or component unmounts
  useEffect(() => {
    stopPreview();
    setPreviewInfoLabel(null);
  }, [musicConfig.customAudioUrl, stopPreview]);

  useEffect(() => {
    return () => {
      stopPreview();
      if (previewAudioCtxRef.current) {
        void previewAudioCtxRef.current.close().catch(() => {});
        previewAudioCtxRef.current = null;
      }
    };
  }, [stopPreview]);

  // Live-sync preview volume and loop while auditioning inside Admin
  useEffect(() => {
    const normalized = Math.min(1, Math.max(0, volumeDraft / 100));
    if (previewAudioRef.current) {
      previewAudioRef.current.volume = normalized;
      previewAudioRef.current.loop = loopDraft;
    }
    if (previewGainRef.current && previewAudioCtxRef.current) {
      previewGainRef.current.gain.setTargetAtTime(
        normalized * 0.42,
        previewAudioCtxRef.current.currentTime,
        0.05
      );
    }
  }, [volumeDraft, loopDraft]);

  const schedulePreviewBar = useCallback(() => {
    const ctx = previewAudioCtxRef.current;
    const gain = previewGainRef.current;
    if (!ctx || !gain || ctx.state !== 'running') return;

    const chord = PREVIEW_AMBIENT_CHORDS[previewChordIdxRef.current % PREVIEW_AMBIENT_CHORDS.length];
    previewChordIdxRef.current += 1;

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = 'sine';
      const start = ctx.currentTime + idx * 0.22;
      osc.frequency.setValueAtTime(freq, start);
      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.linearRampToValueAtTime(0.055, start + 0.5);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, start + 3.2);
      osc.connect(noteGain);
      noteGain.connect(gain);
      osc.start(start);
      osc.stop(start + 3.3);
    });
  }, []);

  const handleTogglePreview = async () => {
    if (isPreviewPlaying) {
      stopPreview();
      return;
    }

    setPreviewInfoLabel(null);

    if (musicConfig.customAudioUrl) {
      try {
        const audio = new Audio(musicConfig.customAudioUrl);
        audio.volume = Math.min(1, Math.max(0, volumeDraft / 100));
        audio.loop = loopDraft;
        audio.preload = 'auto';
        audio.onended = () => {
          if (!audio.loop) {
            setIsPreviewPlaying(false);
          }
        };
        audio.onerror = () => {
          setIsPreviewPlaying(false);
          onError('Unable to stream the uploaded audio preview in this browser.');
        };
        previewAudioRef.current = audio;
        await audio.play();
        setIsPreviewPlaying(true);
        setPreviewInfoLabel(`Previewing ${musicConfig.trackName || 'custom track'}`);
        return;
      } catch (err) {
        stopPreview();
        onError(
          err instanceof Error ? err.message : 'Unable to play the uploaded audio preview.'
        );
        return;
      }
    }

    // Preview built-in Royal Ambient Harmony
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) {
      onError('Web Audio preview is unavailable in this browser.');
      return;
    }

    try {
      if (!previewAudioCtxRef.current) {
        const ctx = new AudioContextCtor();
        const gain = ctx.createGain();
        gain.gain.value = Math.min(1, Math.max(0, volumeDraft / 100)) * 0.42;
        gain.connect(ctx.destination);
        previewAudioCtxRef.current = ctx;
        previewGainRef.current = gain;
      }

      const ctx = previewAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (previewTimerRef.current !== null) {
        window.clearInterval(previewTimerRef.current);
      }
      schedulePreviewBar();
      previewTimerRef.current = window.setInterval(schedulePreviewBar, 3200);
      setIsPreviewPlaying(true);
      setPreviewInfoLabel('Previewing Built-in Royal Ambient Harmony');
    } catch {
      stopPreview();
      onError('Unable to start built-in ambient audio preview.');
    }
  };

  const handlePickAudioFile = async (file: File | null) => {
    if (!file) return;
    try {
      const validated = validateAudioFile(file);
      stopPreview();
      setUploading(true);
      setUploadProgress({
        percent: 5,
        label: `Preparing "${validated.originalName}" (${formatBytesCompact(validated.sizeBytes)})...`,
      });

      await saveCustomBackgroundMusic({
        file,
        currentConfig: {
          ...musicConfig,
          enabled: enabledDraft,
          volume: volumeDraft,
          loop: loopDraft,
        },
        existingRecord: musicRecord,
        onProgress: setUploadProgress,
      });

      await onRefresh();
      onSuccess(
        `Uploaded "${validated.originalName}" as the wedding invitation background music.`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to upload custom background music.');
    } finally {
      setUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      await saveBackgroundMusicSettings({
        settings: {
          enabled: enabledDraft,
          volume: volumeDraft,
          loop: loopDraft,
        },
        currentConfig: musicConfig,
        existingRecord: musicRecord,
      });
      await onRefresh();
      onSuccess(
        enabledDraft
          ? 'Background music settings saved and active for guests.'
          : 'Background music settings saved (currently disabled for public invitation).'
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save background music settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRemoveCustomMusic = async () => {
    stopPreview();
    setSavingSettings(true);
    try {
      await removeCustomBackgroundMusic({
        existingRecord: musicRecord,
        currentConfig: {
          ...musicConfig,
          enabled: enabledDraft,
          volume: volumeDraft,
          loop: loopDraft,
        },
      });
      setConfirmRemove(false);
      await onRefresh();
      onSuccess(
        'Custom music removed. Reverted cleanly to Built-in Royal Ambient Harmony (Default).'
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to remove custom music.');
    } finally {
      setSavingSettings(false);
    }
  };

  const hasCustomTrack = Boolean(musicConfig.customAudioUrl);
  const currentTrackDisplayName = hasCustomTrack
    ? musicConfig.trackName || 'Custom Wedding Music'
    : 'Built-in Royal Ambient Harmony (Default)';

  const hasUnsavedSettings =
    enabledDraft !== musicConfig.enabled ||
    volumeDraft !== musicConfig.volume ||
    loopDraft !== musicConfig.loop;

  const isBusy = uploading || savingSettings;

  return (
    <section className="rounded-2xl bg-[#FFFDF9] border border-[#DFD2B8] p-4 sm:p-6 space-y-5 shadow-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE7D6]">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#123D2B] text-[#E6CE8C] flex items-center justify-center shrink-0">
            <Music className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-2xl font-semibold text-[#123D2B]">
                Background Music
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                  enabledDraft
                    ? 'bg-[#E7F3EB] text-[#175A36]'
                    : 'bg-[#FCECEB] text-[#9A2D22]'
                }`}
              >
                {enabledDraft ? 'Music Enabled' : 'Music Disabled'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#705C43]">
              Upload a custom romantic track (MP3, M4A, or WAV up to 15 MB) or use the built-in
              Royal Ambient Harmony. Starts softly after a guest opens the invitation.
            </p>
          </div>
        </div>
      </div>

      {/* Active Track Card + Preview & Upload Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-5 items-start">
        <div className="rounded-xl border border-[#DFD2B8] bg-[#FAF6EC]/75 p-4 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-ornament text-[10px] tracking-[0.2em] uppercase text-[#98752F]">
                Current Music Track
              </p>
              <p
                className="mt-1 font-serif text-lg sm:text-xl font-semibold text-[#123D2B] break-words"
                title={currentTrackDisplayName}
              >
                {currentTrackDisplayName}
              </p>
              <p className="mt-0.5 text-xs text-[#705C43]">
                {hasCustomTrack
                  ? 'Custom uploaded audio stored securely in Supabase Storage.'
                  : 'Royalty-free gentle chord synthesizer built into the invitation.'}
              </p>
            </div>

            <span
              className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                hasCustomTrack
                  ? 'bg-[#E7F3EB] border-[#175A36]/25 text-[#175A36]'
                  : 'bg-[#FFF8E6] border-[#C5A45D]/45 text-[#856422]'
              }`}
            >
              {hasCustomTrack ? 'Custom Track' : 'Built-in Default'}
            </span>
          </div>

          {/* Preview + Upload + Remove Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleTogglePreview()}
              className="min-h-[42px] px-4 rounded-xl border border-[#C5A45D] bg-white hover:bg-[#F3EBDD] text-[#123D2B] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isPreviewPlaying ? (
                <>
                  <Pause className="w-4 h-4 text-[#98752F]" aria-hidden="true" />
                  <span>Pause Preview</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 text-[#98752F]" aria-hidden="true" />
                  <span>Play Preview</span>
                </>
              )}
            </button>

            <label
              className={`min-h-[42px] px-4 rounded-xl border border-[#C5A45D] bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                disabled || isBusy ? 'opacity-55 pointer-events-none' : ''
              }`}
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#E6CE8C]" aria-hidden="true" />
              ) : (
                <Upload className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
              )}
              <span>
                {uploading
                  ? 'Uploading...'
                  : hasCustomTrack
                    ? 'Replace Music'
                    : 'Upload Custom Music'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/x-wav"
                className="sr-only"
                disabled={disabled || isBusy}
                onChange={(e) => void handlePickAudioFile(e.target.files?.[0] ?? null)}
              />
            </label>

            {hasCustomTrack &&
              (confirmRemove ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleRemoveCustomMusic()}
                    className="min-h-[42px] px-4 rounded-xl bg-[#9A2D22] text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    Confirm Remove
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmRemove(false)}
                    className="min-h-[42px] px-3 rounded-xl border border-[#D4C5A3] bg-white text-xs text-[#705C43] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={disabled || isBusy}
                  onClick={() => setConfirmRemove(true)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#B9382C]/35 text-[#9A2D22] hover:bg-[#FDF3F2] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Remove Custom Music</span>
                </button>
              ))}
          </div>

          {previewInfoLabel && isPreviewPlaying && (
            <p className="text-xs text-[#175A36] flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{previewInfoLabel}</span>
            </p>
          )}

          {uploading && uploadProgress && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-[#123D2B]">
                <span>{uploadProgress.label}</span>
                <span className="font-mono">{uploadProgress.percent}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#E5D7BA] overflow-hidden">
                <div
                  className="h-full bg-[#175A36] transition-all duration-300"
                  style={{ width: `${uploadProgress.percent}%` }}
                />
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#705C43]">
            Supported formats: MP3, M4A, WAV &bull; Maximum file size: 15 MB.
          </p>
        </div>

        {/* Playback Settings Card */}
        <div className="rounded-xl border border-[#DFD2B8] bg-[#FAF6EC]/60 p-4 space-y-4">
          <p className="font-ornament text-[10px] tracking-[0.2em] uppercase text-[#98752F]">
            Playback Preferences
          </p>

          {/* Enable / Disable Toggle */}
          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-start gap-2.5">
              {enabledDraft ? (
                <Volume2 className="w-4 h-4 text-[#123D2B] mt-0.5 shrink-0" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#9A2D22] mt-0.5 shrink-0" aria-hidden="true" />
              )}
              <div>
                <p className="text-sm font-medium text-[#123D2B]">Enable Background Music</p>
                <p className="text-xs text-[#705C43]">
                  When off, public music playback and the floating toggle are hidden.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabledDraft}
              aria-label="Enable background music"
              disabled={disabled || isBusy}
              onClick={() => setEnabledDraft((prev) => !prev)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                enabledDraft
                  ? 'bg-[#123D2B] border-[#123D2B]'
                  : 'bg-[#DFD2B8] border-[#C5B391]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-[#FFFDF9] shadow-xs transition-transform ${
                  enabledDraft ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Default Volume Slider */}
          <div className="space-y-2 pt-2 border-t border-[#EFE7D6]">
            <div className="flex items-center justify-between">
              <label
                htmlFor="wedding-music-volume"
                className="text-sm font-medium text-[#123D2B]"
              >
                Default Volume
              </label>
              <span className="font-mono text-xs font-semibold text-[#123D2B] bg-white border border-[#DFD2B8] px-2 py-0.5 rounded-md">
                {volumeDraft}%
              </span>
            </div>
            <input
              id="wedding-music-volume"
              type="range"
              min={0}
              max={100}
              step={1}
              value={volumeDraft}
              disabled={disabled || isBusy}
              onChange={(e) => setVolumeDraft(Number(e.target.value))}
              className="w-full accent-[#123D2B] cursor-pointer"
            />
          </div>

          {/* Loop Playback Toggle */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#EFE7D6]">
            <div className="flex items-start gap-2.5">
              <Repeat className="w-4 h-4 text-[#123D2B] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-[#123D2B]">Loop Playback</p>
                <p className="text-xs text-[#705C43]">
                  Continuously repeat music while guests browse the invitation.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={loopDraft}
              aria-label="Loop background music playback"
              disabled={disabled || isBusy}
              onClick={() => setLoopDraft((prev) => !prev)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                loopDraft
                  ? 'bg-[#123D2B] border-[#123D2B]'
                  : 'bg-[#DFD2B8] border-[#C5B391]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-[#FFFDF9] shadow-xs transition-transform ${
                  loopDraft ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Save Music Settings Button */}
          <div className="pt-2 border-t border-[#EFE7D6] flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={disabled || isBusy || (!hasUnsavedSettings && Boolean(musicRecord))}
              onClick={() => void handleSaveSettings()}
              className="min-h-[42px] px-4 rounded-xl border border-[#C5A45D] bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#E6CE8C]" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
              )}
              <span>{savingSettings ? 'Saving Settings...' : 'Save Music Settings'}</span>
            </button>

            {hasUnsavedSettings && (
              <span className="text-[11px] font-medium text-[#98752F]">Unsaved changes</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
