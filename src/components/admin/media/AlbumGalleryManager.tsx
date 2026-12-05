import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Images,
  Loader2,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { sanitizeSafeMediaUrl, validateImageFile } from '../../../lib/mediaCompression';
import {
  deleteAlbumPhoto,
  reorderMediaRecords,
  replaceAlbumPhotoImage,
  updateAlbumPhotoMetadata,
  uploadAlbumPhotos,
  type UploadProgressInfo,
} from '../../../lib/mediaService';
import type { WeddingMediaRecord } from '../../../types/database';

interface AlbumGalleryManagerProps {
  photos: WeddingMediaRecord[];
  disabled?: boolean;
  onRefresh: () => Promise<void>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function AlbumGalleryManager({
  photos,
  disabled = false,
  onRefresh,
  onSuccess,
  onError,
}: AlbumGalleryManagerProps) {
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const [uploadingBatch, setUploadingBatch] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressInfo | null>(null);
  const [busyPhotoId, setBusyPhotoId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const multiInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const p of photos) {
      next[p.id] = p.caption ?? '';
    }
    setCaptions(next);
  }, [photos]);

  const handleMultiFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    try {
      for (const file of files) {
        validateImageFile(file);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'One or more selected files are invalid.');
      if (multiInputRef.current) multiInputRef.current.value = '';
      return;
    }

    setUploadingBatch(true);
    setUploadProgress({ percent: 5, label: `Preparing ${files.length} photo(s)...` });

    try {
      const nextOrder =
        photos.reduce((max, p) => Math.max(max, p.display_order ?? 0), 0) + 1;
      await uploadAlbumPhotos({
        files,
        startingOrder: nextOrder,
        onProgress: setUploadProgress,
      });
      await onRefresh();
      onSuccess(
        files.length === 1
          ? '1 wedding album photo uploaded.'
          : `${files.length} wedding album photos uploaded.`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to upload wedding album photos.');
    } finally {
      setUploadingBatch(false);
      setUploadProgress(null);
      if (multiInputRef.current) multiInputRef.current.value = '';
    }
  };

  const handleReplacePhoto = async (record: WeddingMediaRecord, file: File | null) => {
    if (!file) return;
    try {
      validateImageFile(file);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Invalid image file.');
      return;
    }

    setBusyPhotoId(record.id);
    setUploadProgress(null);

    try {
      await replaceAlbumPhotoImage({
        existingRecord: record,
        file,
        onProgress: setUploadProgress,
      });
      await onRefresh();
      onSuccess('Album photo replaced.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to replace photo.');
    } finally {
      setBusyPhotoId(null);
      setUploadProgress(null);
    }
  };

  const handleSaveCaption = async (record: WeddingMediaRecord) => {
    setBusyPhotoId(record.id);
    try {
      await updateAlbumPhotoMetadata({
        id: record.id,
        caption: captions[record.id] ?? '',
      });
      await onRefresh();
      onSuccess('Album photo caption saved.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save caption.');
    } finally {
      setBusyPhotoId(null);
    }
  };

  const handleToggleActive = async (record: WeddingMediaRecord) => {
    setBusyPhotoId(record.id);
    try {
      const nextActive = !record.is_active;
      await updateAlbumPhotoMetadata({
        id: record.id,
        isActive: nextActive,
      });
      await onRefresh();
      onSuccess(
        nextActive
          ? 'Photo activated and shown in the public Wedding Photo Album.'
          : 'Photo hidden from the public Wedding Photo Album.'
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update photo visibility.');
    } finally {
      setBusyPhotoId(null);
    }
  };

  const handleMovePhoto = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= photos.length) return;

    const current = photos[index];
    setBusyPhotoId(current.id);

    try {
      const reordered = [...photos];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(targetIdx, 0, moved);

      await reorderMediaRecords(
        reordered.map((item, idx) => ({
          id: item.id,
          displayOrder: idx + 1,
        }))
      );
      await onRefresh();
      onSuccess('Album photo order updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to reorder album photos.');
    } finally {
      setBusyPhotoId(null);
    }
  };

  const handleDelete = async (record: WeddingMediaRecord) => {
    setBusyPhotoId(record.id);
    try {
      await deleteAlbumPhoto(record);
      setConfirmDeleteId(null);
      await onRefresh();
      onSuccess('Album photo deleted.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete album photo.');
    } finally {
      setBusyPhotoId(null);
    }
  };

  const activeCount = photos.filter((p) => p.is_active).length;

  return (
    <section className="rounded-2xl bg-[#FFFDF9] border border-[#DFD2B8] p-4 sm:p-6 space-y-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE7D6]">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#123D2B] text-[#E6CE8C] flex items-center justify-center shrink-0">
            <Images className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#123D2B]">
              Wedding Photo Album
            </h2>
            <p className="text-xs sm:text-sm text-[#705C43]">
              Upload multiple portraits directly from mobile or computer. Active photos display
              automatically on the public wedding invitation ({activeCount} active).
            </p>
          </div>
        </div>

        <label
          className={`min-h-[44px] px-4 rounded-xl bg-[#123D2B] hover:bg-[#194F38] border border-[#C5A45D]/60 text-[#FFF9EF] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors ${
            disabled || uploadingBatch ? 'opacity-55 pointer-events-none' : ''
          }`}
        >
          {uploadingBatch ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#E6CE8C]" aria-hidden="true" />
          ) : (
            <Upload className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
          )}
          <span>{uploadingBatch ? 'Uploading...' : 'Upload Album Photos'}</span>
          <input
            ref={multiInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={disabled || uploadingBatch}
            onChange={(e) => void handleMultiFileUpload(e.target.files)}
          />
        </label>
      </div>

      {uploadingBatch && uploadProgress && (
        <div className="rounded-xl border border-[#C5A45D]/50 bg-[#FAF6EC] p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-[#123D2B]">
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

      {photos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#C5A45D]/60 bg-[#FAF6EC]/75 p-6 text-center space-y-2">
          <p className="font-serif text-xl font-semibold text-[#123D2B]">
            No Uploaded Wedding Album Photos Yet
          </p>
          <p className="text-xs sm:text-sm text-[#705C43] max-w-md mx-auto">
            Select one or more JPG, PNG, or WebP photographs above to create an interactive Wedding
            Photo Album gallery on the invitation.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {photos.map((photo, index) => {
            const safeUrl = sanitizeSafeMediaUrl(photo.file_url);
            const isBusy = busyPhotoId === photo.id;
            const captionVal = captions[photo.id] ?? '';
            const captionDirty = captionVal !== (photo.caption ?? '');

            return (
              <div
                key={photo.id}
                className={`rounded-xl border p-3.5 sm:p-4 space-y-3 ${
                  photo.is_active
                    ? 'border-[#DFD2B8] bg-[#FAF6EC]/70'
                    : 'border-[#E7DEC8] bg-[#F4EFE4]/75 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#123D2B] text-[#E6CE8C] font-ornament text-[10px] tracking-[0.14em]">
                      #{String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        photo.is_active
                          ? 'bg-[#E7F3EB] text-[#175A36]'
                          : 'bg-[#FCECEB] text-[#9A2D22]'
                      }`}
                    >
                      {photo.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0 || isBusy || disabled}
                      onClick={() => void handleMovePhoto(index, -1)}
                      aria-label={`Move photo ${index + 1} earlier`}
                      className="min-w-[34px] min-h-[34px] rounded-lg border border-[#D4C5A3] bg-white hover:bg-[#F3EBDD] text-[#123D2B] flex items-center justify-center cursor-pointer disabled:opacity-35"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={index === photos.length - 1 || isBusy || disabled}
                      onClick={() => void handleMovePhoto(index, 1)}
                      aria-label={`Move photo ${index + 1} later`}
                      className="min-w-[34px] min-h-[34px] rounded-lg border border-[#D4C5A3] bg-white hover:bg-[#F3EBDD] text-[#123D2B] flex items-center justify-center cursor-pointer disabled:opacity-35"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || disabled}
                      onClick={() => void handleToggleActive(photo)}
                      className="min-h-[34px] px-2.5 rounded-lg border border-[#D4C5A3] bg-white hover:bg-[#F3EBDD] text-xs font-medium text-[#123D2B] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {photo.is_active ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-[#856422]" aria-hidden="true" />
                          <span>Deactivate</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-[#175A36]" aria-hidden="true" />
                          <span>Activate</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-[104px_1fr] gap-3 items-start">
                  <div className="space-y-2">
                    <div className="w-[104px] aspect-[3/4] rounded-lg overflow-hidden border border-[#C5A45D]/55 bg-[#EFE8D8]">
                      {safeUrl && (
                        <img
                          src={safeUrl}
                          alt={photo.caption || `Album photo ${index + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>

                    <label className="min-h-[34px] px-2 rounded-lg border border-[#C5A45D] bg-white hover:bg-[#F3EBDD] text-[#123D2B] text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer w-full">
                      <Upload className="w-3 h-3 text-[#98752F]" aria-hidden="true" />
                      <span>Replace</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={isBusy || disabled}
                        onChange={(e) => {
                          const selectedFile = e.target.files?.[0] ?? null;
                          e.currentTarget.value = '';
                          void handleReplacePhoto(photo, selectedFile);
                        }}
                      />
                    </label>
                  </div>

                  <div className="space-y-2.5 min-w-0">
                    <div>
                      <label
                        htmlFor={`album-caption-${photo.id}`}
                        className="block text-[11px] font-semibold text-[#705C43] mb-1"
                      >
                        Optional Caption
                      </label>
                      <input
                        id={`album-caption-${photo.id}`}
                        type="text"
                        value={captionVal}
                        onChange={(e) =>
                          setCaptions((prev) => ({ ...prev, [photo.id]: e.target.value }))
                        }
                        placeholder="Add an optional caption..."
                        className="w-full min-h-[38px] px-2.5 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#40382F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={isBusy || disabled}
                        onClick={() => void handleSaveCaption(photo)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55 ${
                          captionDirty
                            ? 'bg-[#123D2B] text-[#FFF9EF]'
                            : 'border border-[#C5A45D] bg-white hover:bg-[#F3EBDD] text-[#123D2B]'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Save className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>Save Caption</span>
                      </button>

                      {confirmDeleteId === photo.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(photo)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-[#9A2D22] text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[34px] px-2.5 rounded-lg border border-[#D4C5A3] bg-white text-xs text-[#705C43] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy || disabled}
                          onClick={() => setConfirmDeleteId(photo.id)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#B9382C]/35 text-[#9A2D22] hover:bg-[#FDF3F2] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
