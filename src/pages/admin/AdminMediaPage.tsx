import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import couplePortraitFallbackImg from '../../assets/images/memory_special_day_1794843622213.jpg';
import { AlbumGalleryManager } from '../../components/admin/media/AlbumGalleryManager';
import { BackgroundMusicManager } from '../../components/admin/media/BackgroundMusicManager';
import { MemoryCardsManager } from '../../components/admin/media/MemoryCardsManager';
import {
  sanitizeSafeMediaUrl,
  validateImageFile,
  validateVideoFile,
} from '../../lib/mediaCompression';
import {
  buildMediaBundleFromRecords,
  fetchAdminMediaSnapshot,
  getAdminAlbumPhotos,
  getAdminMusicRecord,
  getAdminWeddingVideo,
  removeMainCoverPhoto,
  removeWeddingVideo,
  resetPassPhotoToDefault,
  saveCustomPassPhoto,
  saveMainCoverPhoto,
  saveWeddingVideo,
  setPassPhotoUseCover,
  updateMainCoverCaption,
  updateWeddingVideoDetails,
  type AdminMediaSnapshot,
  type UploadProgressInfo,
} from '../../lib/mediaService';
import { buildManagedMemoryCards } from '../../lib/memoryMerger';

type MediaTabKey = 'all' | 'cover' | 'album' | 'memories' | 'pass' | 'video' | 'music';

export function AdminMediaPage() {
  const [activeTab, setActiveTab] = useState<MediaTabKey>('all');
  const [loading, setLoading] = useState(true);
  const [snapshot, setSnapshot] = useState<AdminMediaSnapshot | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Section 1: Main Cover Photo state
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [coverCaption, setCoverCaption] = useState('');
  const [coverSaving, setCoverSaving] = useState(false);
  const [coverProgress, setCoverProgress] = useState<UploadProgressInfo | null>(null);
  const [confirmRemoveCover, setConfirmRemoveCover] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  // Section 4: Confirmation Pass Photo state
  const [passPreviewUrl, setPassPreviewUrl] = useState<string | null>(null);
  const [passSaving, setPassSaving] = useState(false);
  const [passProgress, setPassProgress] = useState<UploadProgressInfo | null>(null);
  const passInputRef = useRef<HTMLInputElement | null>(null);

  // Section 5: Optional Wedding Video state
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoCaption, setVideoCaption] = useState('');
  const [videoSaving, setVideoSaving] = useState(false);
  const [videoProgress, setVideoProgress] = useState<UploadProgressInfo | null>(null);
  const [confirmRemoveVideo, setConfirmRemoveVideo] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const next = await fetchAdminMediaSnapshot();
      setSnapshot(next);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load Photo & Media configuration.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const bundle = useMemo(() => {
    if (!snapshot) return buildMediaBundleFromRecords([]);
    return buildMediaBundleFromRecords(
      snapshot.records,
      snapshot.couplePhotoSetting,
      snapshot.musicUrlSetting
    );
  }, [snapshot]);

  const adminAlbumPhotos = useMemo(
    () => getAdminAlbumPhotos(snapshot?.records ?? []),
    [snapshot?.records]
  );

  const adminWeddingVideo = useMemo(
    () => getAdminWeddingVideo(snapshot?.records ?? []),
    [snapshot?.records]
  );

  const adminMusicRecord = useMemo(
    () => getAdminMusicRecord(snapshot?.records ?? []),
    [snapshot?.records]
  );

  const memoryCards = useMemo(
    () => buildManagedMemoryCards(snapshot?.records ?? []),
    [snapshot?.records]
  );

  useEffect(() => {
    setCoverCaption(bundle.coverPhoto?.caption ?? '');
  }, [bundle.coverPhoto?.caption, bundle.coverPhoto?.id]);

  useEffect(() => {
    setVideoCaption(adminWeddingVideo?.caption ?? '');
  }, [adminWeddingVideo?.caption, adminWeddingVideo?.id]);

  useEffect(() => {
    return () => {
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
      if (passPreviewUrl) URL.revokeObjectURL(passPreviewUrl);
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [coverPreviewUrl, passPreviewUrl, videoPreviewUrl]);

  const handleSuccess = useCallback((message: string) => {
    setFeedback({ type: 'success', text: message });
  }, []);

  const handleError = useCallback((message: string) => {
    setFeedback({ type: 'error', text: message });
    requestAnimationFrame(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }, []);

  // --------------------------------------------------------------------------
  // Section 1 Handlers: Main Cover Photo (Immediate Upload & DB Save)
  // --------------------------------------------------------------------------
  const handlePickCoverFile = async (file: File | null) => {
    if (!file) return;
    try {
      validateImageFile(file);
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Invalid cover photo.');
      if (coverInputRef.current) coverInputRef.current.value = '';
      return;
    }

    if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
    const localPreview = URL.createObjectURL(file);
    setCoverPreviewUrl(localPreview);
    setCoverSaving(true);
    setCoverProgress({ percent: 5, label: 'Preparing cover photo...' });
    setFeedback(null);

    try {
      await saveMainCoverPhoto({
        file,
        caption: coverCaption,
        existingRecord: bundle.coverPhoto,
        passPhotoUsesCover: bundle.passPhotoMode === 'use_cover',
        onProgress: setCoverProgress,
      });
      await loadSnapshot();
      handleSuccess(
        'Main Cover Photo uploaded and published to the opening invitation scene.'
      );
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Failed to upload Main Cover Photo.');
    } finally {
      URL.revokeObjectURL(localPreview);
      setCoverPreviewUrl(null);
      setCoverSaving(false);
      setCoverProgress(null);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleSaveCoverCaption = async () => {
    if (!bundle.coverPhoto) return;
    setCoverSaving(true);
    setFeedback(null);

    try {
      await updateMainCoverCaption(bundle.coverPhoto.id, coverCaption);
      await loadSnapshot();
      handleSuccess('Main Cover Photo caption saved.');
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Failed to save Main Cover Photo caption.');
    } finally {
      setCoverSaving(false);
    }
  };

  const handleRemoveCoverPhoto = async () => {
    if (!bundle.coverPhoto) return;
    setCoverSaving(true);
    setFeedback(null);

    try {
      await removeMainCoverPhoto({
        existingRecord: bundle.coverPhoto,
        passPhotoUsesCover: bundle.passPhotoMode === 'use_cover',
      });
      setConfirmRemoveCover(false);
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
      setCoverPreviewUrl(null);
      await loadSnapshot();
      handleSuccess(
        'Main Cover Photo removed. The invitation hero smoothly shows the original Taj Mahal scene.'
      );
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Failed to remove Main Cover Photo.');
    } finally {
      setCoverSaving(false);
    }
  };

  // --------------------------------------------------------------------------
  // Section 4 Handlers: Wedding Confirmation Pass Photo (Immediate Upload & Sync)
  // --------------------------------------------------------------------------
  const handleSelectPassUseCover = async () => {
    setPassSaving(true);
    setFeedback(null);
    try {
      await setPassPhotoUseCover({
        coverPhotoUrl: bundle.coverPhoto?.file_url ?? null,
        existingPassRecord: bundle.passPhotoRecord,
      });
      if (passPreviewUrl) URL.revokeObjectURL(passPreviewUrl);
      setPassPreviewUrl(null);
      await loadSnapshot();
      handleSuccess(
        bundle.coverPhoto?.file_url
          ? 'Confirmation Pass Photo is now synced with the Main Cover Photo.'
          : 'Confirmation Pass linked to Main Cover Photo (upload a Main Cover Photo anytime or keep default portrait).'
      );
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Unable to link Confirmation Pass Photo.');
    } finally {
      setPassSaving(false);
    }
  };

  const handlePickPassFile = async (file: File | null) => {
    if (!file) return;
    try {
      validateImageFile(file);
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Invalid confirmation pass image.');
      if (passInputRef.current) passInputRef.current.value = '';
      return;
    }

    if (passPreviewUrl) URL.revokeObjectURL(passPreviewUrl);
    const localPreview = URL.createObjectURL(file);
    setPassPreviewUrl(localPreview);
    setPassSaving(true);
    setPassProgress({ percent: 5, label: 'Preparing confirmation pass photo...' });
    setFeedback(null);

    try {
      await saveCustomPassPhoto({
        file,
        existingPassRecord: bundle.passPhotoRecord,
        onProgress: setPassProgress,
      });
      await loadSnapshot();
      handleSuccess(
        'Wedding Confirmation Pass Photo saved and synced with on-screen, PNG, and PDF passes.'
      );
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Failed to save Confirmation Pass Photo.');
    } finally {
      URL.revokeObjectURL(localPreview);
      setPassPreviewUrl(null);
      setPassSaving(false);
      setPassProgress(null);
      if (passInputRef.current) passInputRef.current.value = '';
    }
  };

  const handleResetPassDefault = async () => {
    setPassSaving(true);
    setFeedback(null);
    try {
      await resetPassPhotoToDefault(bundle.passPhotoRecord);
      if (passPreviewUrl) URL.revokeObjectURL(passPreviewUrl);
      setPassPreviewUrl(null);
      await loadSnapshot();
      handleSuccess('Confirmation Pass Photo restored to the classic default portrait.');
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Failed to restore default pass portrait.');
    } finally {
      setPassSaving(false);
    }
  };

  // --------------------------------------------------------------------------
  // Section 5 Handlers: Optional Wedding Video (Immediate Upload & Visibility)
  // --------------------------------------------------------------------------
  const handlePickVideoFile = async (file: File | null) => {
    if (!file) return;
    try {
      validateVideoFile(file);
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Invalid MP4 video file.');
      if (videoInputRef.current) videoInputRef.current.value = '';
      return;
    }

    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    const localPreview = URL.createObjectURL(file);
    setVideoPreviewUrl(localPreview);
    setVideoSaving(true);
    setVideoProgress({ percent: 5, label: 'Preparing MP4 video upload...' });
    setFeedback(null);

    try {
      await saveWeddingVideo({
        file,
        caption: videoCaption,
        existingRecord: adminWeddingVideo,
        onProgress: setVideoProgress,
      });
      await loadSnapshot();
      handleSuccess('Wedding MP4 video uploaded and published.');
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Failed to upload wedding video.');
    } finally {
      URL.revokeObjectURL(localPreview);
      setVideoPreviewUrl(null);
      setVideoSaving(false);
      setVideoProgress(null);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleSaveVideoCaption = async () => {
    if (!adminWeddingVideo) return;
    setVideoSaving(true);
    setFeedback(null);

    try {
      await updateWeddingVideoDetails({
        id: adminWeddingVideo.id,
        caption: videoCaption,
        isActive: adminWeddingVideo.is_active,
      });
      await loadSnapshot();
      handleSuccess('Wedding video caption saved.');
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Failed to save wedding video caption.');
    } finally {
      setVideoSaving(false);
    }
  };

  const handleToggleVideoActive = async () => {
    if (!adminWeddingVideo) return;
    const nextActive = !adminWeddingVideo.is_active;
    setVideoSaving(true);
    setFeedback(null);
    try {
      await updateWeddingVideoDetails({
        id: adminWeddingVideo.id,
        caption: videoCaption,
        isActive: nextActive,
      });
      await loadSnapshot();
      handleSuccess(
        nextActive
          ? 'Wedding video is now visible on the public invitation.'
          : 'Wedding video hidden. The public video section is completely hidden.'
      );
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Unable to update video visibility.');
    } finally {
      setVideoSaving(false);
    }
  };

  const handleRemoveVideo = async () => {
    if (!adminWeddingVideo) return;
    setVideoSaving(true);
    setFeedback(null);
    try {
      await removeWeddingVideo(adminWeddingVideo);
      setConfirmRemoveVideo(false);
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      setVideoPreviewUrl(null);
      await loadSnapshot();
      handleSuccess('Wedding video deleted. The public video section is now hidden.');
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Failed to delete wedding video.');
    } finally {
      setVideoSaving(false);
    }
  };

  const safeCoverDisplayUrl =
    coverPreviewUrl || sanitizeSafeMediaUrl(bundle.coverPhoto?.file_url);
  const safePassDisplayUrl =
    passPreviewUrl ||
    sanitizeSafeMediaUrl(bundle.resolvedPassPhotoUrl) ||
    couplePortraitFallbackImg;
  const safeVideoDisplayUrl =
    videoPreviewUrl || sanitizeSafeMediaUrl(adminWeddingVideo?.file_url);

  const migrationRequired = Boolean(snapshot?.migrationRequired);

  const showSection = (key: Exclude<MediaTabKey, 'all'>) =>
    activeTab === 'all' || activeTab === key;

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-ornament text-[11px] tracking-[0.22em] uppercase text-[#98752F]">
            Curated Gallery &amp; Media
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#123D2B]">
            Photo &amp; Media
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#705C43]">
            Upload and manage the couple cover portrait, album photos, Journey of Love memory
            cards, confirmation pass portrait, optional wedding video, and background music.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadSnapshot()}
          disabled={loading}
          className="min-h-[42px] px-4 rounded-xl border border-[#C5A45D] bg-[#FFFDF9] hover:bg-[#F3EBDD] text-[#123D2B] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 self-start sm:self-auto cursor-pointer disabled:opacity-55"
        >
          <RefreshCw className={`w-4 h-4 text-[#98752F] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh Media</span>
        </button>
      </div>

      {/* Phase 3 SQL Migration Setup Alert (only if DB columns or Storage bucket are missing) */}
      {migrationRequired && (
        <div
          role="alert"
          className="rounded-xl border border-[#C5A45D] bg-[#FFF8E6] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#5C461B]"
        >
          <AlertTriangle className="w-5 h-5 text-[#98752F] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-[#123D2B]">Supabase Storage &amp; Media Setup Needed</p>
            <p>
              {snapshot?.migrationNotice ||
                'Execute supabase_phase3_media_migration.sql in your Supabase SQL Editor to create the wedding-media bucket and Phase 3 permissions.'}
            </p>
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          ref={feedbackRef}
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'border-[#B9382C]/35 bg-[#FDF3F2] text-[#8B241A]'
              : 'border-[#175A36]/30 bg-[#E7F3EB] text-[#175A36]'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Clean Rectangular Section Switcher */}
      <div
        role="tablist"
        aria-label="Media management sections"
        className="flex flex-wrap gap-2 rounded-xl bg-[#EFE6D4]/75 border border-[#DFD2B8] p-1.5"
      >
        {(
          [
            { key: 'all', label: 'All Sections' },
            { key: 'cover', label: 'Main Cover Photo' },
            { key: 'album', label: 'Wedding Album' },
            { key: 'memories', label: 'Memory Cards' },
            { key: 'pass', label: 'Confirmation Pass' },
            { key: 'video', label: 'Wedding Video' },
            { key: 'music', label: 'Background Music' },
          ] as Array<{ key: MediaTabKey; label: string }>
        ).map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.key)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#123D2B] text-[#FFF9EF] shadow-xs'
                  : 'text-[#5C461B] hover:bg-[#FFFDF9]/80'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading && !snapshot ? (
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD2B8] p-10 flex flex-col items-center justify-center text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#123D2B]" aria-hidden="true" />
          <p className="mt-3 font-serif text-lg text-[#123D2B]">
            Loading Photo &amp; Media Manager...
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* ================================================================ */}
          {/* SECTION 1: Main Cover Photo                                      */}
          {/* ================================================================ */}
          {showSection('cover') && (
            <section className="rounded-2xl bg-[#FFFDF9] border border-[#DFD2B8] p-4 sm:p-6 space-y-5 shadow-xs">
              <div className="flex items-start gap-3 pb-4 border-b border-[#EFE7D6]">
                <div className="w-10 h-10 rounded-xl bg-[#123D2B] text-[#E6CE8C] flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#123D2B]">
                    Main Cover Photo
                  </h2>
                  <p className="text-xs sm:text-sm text-[#705C43]">
                    Displayed in an antique-gold arched frame on the invitation&rsquo;s opening
                    welcome scene while keeping the envelope opening animation and Taj Mahal scene
                    intact.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-5 items-start">
                <div className="flex flex-col items-center space-y-2.5">
                  <div className="w-40 h-48 rounded-t-full rounded-b-xl border-2 border-[#C5A45D] bg-[#FAF6EC] p-1.5 shadow-sm overflow-hidden flex items-center justify-center">
                    {safeCoverDisplayUrl ? (
                      <img
                        src={safeCoverDisplayUrl}
                        alt="Main couple cover preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top rounded-t-full rounded-b-lg"
                      />
                    ) : (
                      <div className="text-center px-3 space-y-1">
                        <Sparkles className="w-5 h-5 text-[#98752F] mx-auto" aria-hidden="true" />
                        <p className="text-xs font-medium text-[#705C43]">
                          Default Taj Mahal Scene Active
                        </p>
                      </div>
                    )}
                  </div>

                  <label
                    className={`min-h-[40px] px-4 rounded-xl border border-[#C5A45D] bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer w-full max-w-[180px] transition-colors ${
                      migrationRequired || coverSaving ? 'opacity-55 pointer-events-none' : ''
                    }`}
                  >
                    {coverSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E6CE8C]" aria-hidden="true" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-[#E6CE8C]" aria-hidden="true" />
                    )}
                    <span>
                      {coverSaving
                        ? 'Uploading...'
                        : safeCoverDisplayUrl
                          ? 'Replace Cover Photo'
                          : 'Upload Cover Photo'}
                    </span>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={migrationRequired || coverSaving}
                      onChange={(e) => void handlePickCoverFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="cover-photo-caption"
                      className="block text-xs font-semibold text-[#123D2B] mb-1"
                    >
                      Optional Cover Portrait Label / Alt Text
                    </label>
                    <input
                      id="cover-photo-caption"
                      type="text"
                      value={coverCaption}
                      onChange={(e) => setCoverCaption(e.target.value)}
                      placeholder="e.g. Jackson & Ancy Engagement Portrait"
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#40382F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
                    />
                  </div>

                  {coverSaving && coverProgress && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-[#123D2B]">
                        <span>{coverProgress.label}</span>
                        <span className="font-mono">{coverProgress.percent}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E5D7BA] overflow-hidden">
                        <div
                          className="h-full bg-[#175A36] transition-all duration-300"
                          style={{ width: `${coverProgress.percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    {bundle.coverPhoto && (
                      <button
                        type="button"
                        disabled={
                          migrationRequired ||
                          coverSaving ||
                          coverCaption.trim() === (bundle.coverPhoto.caption ?? '').trim()
                        }
                        onClick={() => void handleSaveCoverCaption()}
                        className="min-h-[42px] px-4 rounded-xl border border-[#C5A45D] bg-white hover:bg-[#F3EBDD] text-[#123D2B] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {coverSaving ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#98752F]" aria-hidden="true" />
                        ) : (
                          <Save className="w-4 h-4 text-[#98752F]" aria-hidden="true" />
                        )}
                        <span>Save Cover Caption</span>
                      </button>
                    )}

                    {bundle.coverPhoto && (
                      confirmRemoveCover ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={coverSaving}
                            onClick={() => void handleRemoveCoverPhoto()}
                            className="min-h-[42px] px-4 rounded-xl bg-[#9A2D22] text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveCover(false)}
                            className="min-h-[42px] px-3 rounded-xl border border-[#D4C5A3] bg-white text-xs text-[#705C43] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={coverSaving || migrationRequired}
                          onClick={() => setConfirmRemoveCover(true)}
                          className="min-h-[42px] px-4 rounded-xl border border-[#B9382C]/35 text-[#9A2D22] hover:bg-[#FDF3F2] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          <span>Remove Cover Photo</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ================================================================ */}
          {/* SECTION 2: Wedding Photo Album                                   */}
          {/* ================================================================ */}
          {showSection('album') && (
            <AlbumGalleryManager
              photos={adminAlbumPhotos}
              disabled={migrationRequired}
              onRefresh={loadSnapshot}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}

          {/* ================================================================ */}
          {/* SECTION 3: Memory Cards — Our Journey of Love                    */}
          {/* ================================================================ */}
          {showSection('memories') && (
            <MemoryCardsManager
              cards={memoryCards}
              disabled={migrationRequired}
              onRefresh={loadSnapshot}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}

          {/* ================================================================ */}
          {/* SECTION 4: Wedding Confirmation Pass Photo                       */}
          {/* ================================================================ */}
          {showSection('pass') && (
            <section className="rounded-2xl bg-[#FFFDF9] border border-[#DFD2B8] p-4 sm:p-6 space-y-5 shadow-xs">
              <div className="flex items-start gap-3 pb-4 border-b border-[#EFE7D6]">
                <div className="w-10 h-10 rounded-xl bg-[#123D2B] text-[#E6CE8C] flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#123D2B]">
                    Wedding Confirmation Pass Photo
                  </h2>
                  <p className="text-xs sm:text-sm text-[#705C43]">
                    Choose the portrait displayed inside the arched antique-gold frame on the
                    on-screen Confirmation Pass, high-resolution PNG export, and PDF download.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-5 items-start">
                <div className="flex flex-col items-center space-y-2">
                  <div className="w-40 h-48 rounded-t-full rounded-b-xl border-[3px] border-[#C5A45D] bg-[#123D2B] overflow-hidden shadow-md">
                    <img
                      src={safePassDisplayUrl}
                      alt="Confirmation pass portrait preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#705C43] text-center">
                    {passSaving && passPreviewUrl
                      ? 'Uploading Dedicated Pass Photo...'
                      : bundle.passPhotoMode === 'use_cover'
                        ? 'Synced with Main Cover Photo'
                        : bundle.passPhotoMode === 'custom'
                          ? 'Dedicated Pass Photo Active'
                          : 'Classic Default Portrait Active'}
                  </span>
                </div>

                <div className="space-y-4">
                  {/* Option 1: Use Main Cover Photo */}
                  <div
                    className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      bundle.passPhotoMode === 'use_cover'
                        ? 'border-[#123D2B] bg-[#E7F3EB]/55'
                        : 'border-[#DFD2B8] bg-[#FAF6EC]/65'
                    }`}
                  >
                    <div>
                      <p className="font-serif text-lg font-semibold text-[#123D2B]">
                        Option 1: Use Main Cover Photo
                      </p>
                      <p className="text-xs text-[#705C43]">
                        {bundle.coverPhoto
                          ? 'Automatically keeps your Confirmation Pass portrait matched to the Main Cover Photo.'
                          : 'Upload a Main Cover Photo above to use it automatically on confirmation passes.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={migrationRequired || passSaving}
                      onClick={() => void handleSelectPassUseCover()}
                      className="min-h-[40px] px-4 rounded-xl bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs font-medium shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {bundle.passPhotoMode === 'use_cover' ? 'Linked to Cover' : 'Use Cover Photo'}
                    </button>
                  </div>

                  {/* Option 2: Upload Separate Pass Photo (Immediate Upload & DB Sync) */}
                  <div
                    className={`rounded-xl border p-4 space-y-3 ${
                      bundle.passPhotoMode === 'custom'
                        ? 'border-[#123D2B] bg-[#E7F3EB]/45'
                        : 'border-[#DFD2B8] bg-[#FAF6EC]/65'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-serif text-lg font-semibold text-[#123D2B]">
                          Option 2: Upload Dedicated Pass Photo
                        </p>
                        <p className="text-xs text-[#705C43]">
                          Upload a dedicated couple portrait saved exclusively for the on-screen,
                          PNG, and PDF Wedding Confirmation Pass.
                        </p>
                      </div>

                      <label
                        className={`min-h-[40px] px-4 rounded-xl border border-[#C5A45D] bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs font-medium inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                          migrationRequired || passSaving ? 'opacity-55 pointer-events-none' : ''
                        }`}
                      >
                        {passSaving ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E6CE8C]" aria-hidden="true" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-[#E6CE8C]" aria-hidden="true" />
                        )}
                        <span>
                          {passSaving
                            ? 'Uploading...'
                            : bundle.passPhotoMode === 'custom'
                              ? 'Replace Pass Photo'
                              : 'Upload Pass Photo'}
                        </span>
                        <input
                          ref={passInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={migrationRequired || passSaving}
                          onChange={(e) => void handlePickPassFile(e.target.files?.[0] ?? null)}
                        />
                      </label>
                    </div>

                    {passSaving && passProgress && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-[#123D2B]">
                          <span>{passProgress.label}</span>
                          <span className="font-mono">{passProgress.percent}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#E5D7BA] overflow-hidden">
                          <div
                            className="h-full bg-[#175A36] transition-all duration-300"
                            style={{ width: `${passProgress.percent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {bundle.passPhotoMode !== 'default' && (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={migrationRequired || passSaving}
                          onClick={() => void handleResetPassDefault()}
                          className="min-h-[40px] px-3.5 rounded-xl border border-[#D4C5A3] bg-white hover:bg-[#F3EBDD] text-[#705C43] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reset to Default Portrait</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ================================================================ */}
          {/* SECTION 5: Optional Wedding Video                                */}
          {/* ================================================================ */}
          {showSection('video') && (
            <section className="rounded-2xl bg-[#FFFDF9] border border-[#DFD2B8] p-4 sm:p-6 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE7D6]">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#123D2B] text-[#E6CE8C] flex items-center justify-center shrink-0">
                    <Film className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-2xl font-semibold text-[#123D2B]">
                        Optional Wedding Video
                      </h2>
                      {adminWeddingVideo && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            adminWeddingVideo.is_active
                              ? 'bg-[#E7F3EB] text-[#175A36]'
                              : 'bg-[#FCECEB] text-[#9A2D22]'
                          }`}
                        >
                          {adminWeddingVideo.is_active ? 'Visible on Public' : 'Hidden from Public'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-[#705C43]">
                      Upload a short MP4 save-the-date or wedding highlight reel (max 50 MB). Hidden
                      completely when no active video exists; starts muted and never autoplays over
                      background music.
                    </p>
                  </div>
                </div>

                {adminWeddingVideo && (
                  <button
                    type="button"
                    disabled={videoSaving || migrationRequired}
                    onClick={() => void handleToggleVideoActive()}
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#D4C5A3] bg-white hover:bg-[#F3EBDD] text-xs font-medium text-[#123D2B] inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer disabled:opacity-50"
                  >
                    {adminWeddingVideo.is_active ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-[#856422]" aria-hidden="true" />
                        <span>Hide from Public</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-[#175A36]" aria-hidden="true" />
                        <span>Show on Public</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5 items-start">
                <div className="space-y-2.5">
                  <div className="rounded-xl overflow-hidden border border-[#C5A45D]/60 bg-[#0E2B1E] aspect-video flex items-center justify-center">
                    {safeVideoDisplayUrl ? (
                      <video
                        key={safeVideoDisplayUrl}
                        src={safeVideoDisplayUrl}
                        controls
                        playsInline
                        muted
                        preload="metadata"
                        className="w-full h-full object-contain bg-black"
                      >
                        <track kind="captions" />
                      </video>
                    ) : (
                      <div className="p-4 text-center space-y-1 text-[#E6CE8C]/85">
                        <Film className="w-6 h-6 mx-auto" aria-hidden="true" />
                        <p className="text-xs">No Wedding Video Uploaded</p>
                      </div>
                    )}
                  </div>

                  <label
                    className={`min-h-[40px] px-4 rounded-xl border border-[#C5A45D] bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer w-full transition-colors ${
                      migrationRequired || videoSaving ? 'opacity-55 pointer-events-none' : ''
                    }`}
                  >
                    {videoSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E6CE8C]" aria-hidden="true" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-[#E6CE8C]" aria-hidden="true" />
                    )}
                    <span>
                      {videoSaving
                        ? 'Uploading MP4...'
                        : safeVideoDisplayUrl
                          ? 'Replace MP4 Video'
                          : 'Upload MP4 Video'}
                    </span>
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/mp4,.mp4"
                      className="sr-only"
                      disabled={migrationRequired || videoSaving}
                      onChange={(e) => void handlePickVideoFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="wedding-video-caption"
                      className="block text-xs font-semibold text-[#123D2B] mb-1"
                    >
                      Optional Video Caption
                    </label>
                    <input
                      id="wedding-video-caption"
                      type="text"
                      value={videoCaption}
                      onChange={(e) => setVideoCaption(e.target.value)}
                      placeholder="e.g. A glimpse of our engagement moments in Kerala."
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#40382F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
                    />
                  </div>

                  {videoSaving && videoProgress && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-[#123D2B]">
                        <span>{videoProgress.label}</span>
                        <span className="font-mono">{videoProgress.percent}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E5D7BA] overflow-hidden">
                        <div
                          className="h-full bg-[#175A36] transition-all duration-300"
                          style={{ width: `${videoProgress.percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    {adminWeddingVideo && (
                      <button
                        type="button"
                        disabled={
                          migrationRequired ||
                          videoSaving ||
                          videoCaption.trim() === (adminWeddingVideo.caption ?? '').trim()
                        }
                        onClick={() => void handleSaveVideoCaption()}
                        className="min-h-[42px] px-4 rounded-xl border border-[#C5A45D] bg-white hover:bg-[#F3EBDD] text-[#123D2B] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {videoSaving ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#98752F]" aria-hidden="true" />
                        ) : (
                          <Save className="w-4 h-4 text-[#98752F]" aria-hidden="true" />
                        )}
                        <span>Save Video Caption</span>
                      </button>
                    )}

                    {adminWeddingVideo && (
                      confirmRemoveVideo ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={videoSaving}
                            onClick={() => void handleRemoveVideo()}
                            className="min-h-[42px] px-4 rounded-xl bg-[#9A2D22] text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveVideo(false)}
                            className="min-h-[42px] px-3 rounded-xl border border-[#D4C5A3] bg-white text-xs text-[#705C43] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={videoSaving || migrationRequired}
                          onClick={() => setConfirmRemoveVideo(true)}
                          className="min-h-[42px] px-4 rounded-xl border border-[#B9382C]/35 text-[#9A2D22] hover:bg-[#FDF3F2] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          <span>Remove Video</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ================================================================ */}
          {/* SECTION 6: Background Music                                      */}
          {/* ================================================================ */}
          {showSection('music') && (
            <BackgroundMusicManager
              musicRecord={adminMusicRecord}
              musicConfig={bundle.musicConfig}
              disabled={migrationRequired}
              onRefresh={loadSnapshot}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}
        </div>
      )}
    </div>
  );
}
