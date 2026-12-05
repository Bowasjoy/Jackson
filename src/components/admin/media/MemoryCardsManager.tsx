import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { validateImageFile } from '../../../lib/mediaCompression';
import {
  createCustomMemoryCard,
  deleteCustomMemoryCard,
  reorderMediaRecords,
  saveBuiltInMemoryCard,
  saveCustomMemoryCard,
  type UploadProgressInfo,
} from '../../../lib/mediaService';
import type { ManagedMemoryCard } from '../../../lib/memoryMerger';

interface MemoryCardsManagerProps {
  cards: ManagedMemoryCard[];
  disabled?: boolean;
  onRefresh: () => Promise<void>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

interface CardDraft {
  title: string;
  caption: string;
  displayOrder: number;
  isActive: boolean;
  pendingFile: File | null;
  previewUrl: string | null;
  resetToDefaultImage: boolean;
}

function buildInitialDrafts(cards: ManagedMemoryCard[]): Record<string, CardDraft> {
  const map: Record<string, CardDraft> = {};
  for (const card of cards) {
    map[card.key] = {
      title: card.title,
      caption: card.caption,
      displayOrder: card.displayOrder,
      isActive: card.isActive,
      pendingFile: null,
      previewUrl: null,
      resetToDefaultImage: false,
    };
  }
  return map;
}

export function MemoryCardsManager({
  cards,
  disabled = false,
  onRefresh,
  onSuccess,
  onError,
}: MemoryCardsManagerProps) {
  const [drafts, setDrafts] = useState<Record<string, CardDraft>>(() => buildInitialDrafts(cards));
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressInfo | null>(null);

  // New Memory Card form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCaption, setNewCaption] = useState('');
  const [newOrder, setNewOrder] = useState<number>(() => cards.length + 1);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [newPreviewUrl, setNewPreviewUrl] = useState<string | null>(null);
  const [addingCard, setAddingCard] = useState(false);
  const addFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDrafts((prev) => {
      const next: Record<string, CardDraft> = {};
      for (const card of cards) {
        const existing = prev[card.key];
        if (existing?.pendingFile) {
          next[card.key] = existing;
        } else {
          if (existing?.previewUrl) URL.revokeObjectURL(existing.previewUrl);
          next[card.key] = {
            title: card.title,
            caption: card.caption,
            displayOrder: card.displayOrder,
            isActive: card.isActive,
            pendingFile: null,
            previewUrl: null,
            resetToDefaultImage: false,
          };
        }
      }
      return next;
    });
    setNewOrder(cards.length + 1);
  }, [cards]);

  useEffect(() => {
    return () => {
      if (newPreviewUrl) URL.revokeObjectURL(newPreviewUrl);
    };
  }, [newPreviewUrl]);

  const updateDraft = (key: string, patch: Partial<CardDraft>) => {
    setDrafts((prev) => {
      const cur = prev[key];
      if (!cur) return prev;
      return { ...prev, [key]: { ...cur, ...patch } };
    });
  };

  const handleSelectReplacementFile = (card: ManagedMemoryCard, file: File | null) => {
    if (!file) return;
    try {
      validateImageFile(file);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Invalid image file.');
      return;
    }

    const cur = drafts[card.key];
    if (cur?.previewUrl) URL.revokeObjectURL(cur.previewUrl);

    updateDraft(card.key, {
      pendingFile: file,
      previewUrl: URL.createObjectURL(file),
      resetToDefaultImage: false,
    });
  };

  const handleSaveCard = async (card: ManagedMemoryCard) => {
    const draft = drafts[card.key];
    if (!draft) return;

    const cleanTitle = draft.title.trim();
    if (!cleanTitle) {
      onError('Please enter a memory card title before saving.');
      return;
    }

    setSavingKey(card.key);
    setUploadProgress(null);

    try {
      if (card.isBuiltIn) {
        await saveBuiltInMemoryCard({
          legacyKey: card.key,
          existingDbId: card.dbId,
          existingStoragePath: card.storagePath,
          existingFileUrl: card.hasCustomImage ? card.imageUrl : null,
          defaultImageUrl: card.defaultImageUrl,
          title: cleanTitle,
          caption: draft.caption,
          displayOrder: draft.displayOrder,
          isActive: draft.isActive,
          newFile: draft.pendingFile,
          resetToDefaultImage: draft.resetToDefaultImage,
          onProgress: draft.pendingFile ? setUploadProgress : undefined,
        });
      } else if (card.dbId) {
        await saveCustomMemoryCard({
          id: card.dbId,
          existingStoragePath: card.storagePath,
          existingFileUrl: card.imageUrl,
          title: cleanTitle,
          caption: draft.caption,
          displayOrder: draft.displayOrder,
          isActive: draft.isActive,
          newFile: draft.pendingFile,
          onProgress: draft.pendingFile ? setUploadProgress : undefined,
        });
      }

      if (draft.previewUrl) URL.revokeObjectURL(draft.previewUrl);
      updateDraft(card.key, {
        pendingFile: null,
        previewUrl: null,
        resetToDefaultImage: false,
      });

      await onRefresh();
      onSuccess(`Saved "${cleanTitle}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save memory card.');
    } finally {
      setSavingKey(null);
      setUploadProgress(null);
    }
  };

  const handleToggleVisible = async (card: ManagedMemoryCard) => {
    const draft = drafts[card.key];
    if (!draft) return;
    const nextActive = !card.isActive;
    updateDraft(card.key, { isActive: nextActive });
    setSavingKey(card.key);

    try {
      if (card.isBuiltIn) {
        await saveBuiltInMemoryCard({
          legacyKey: card.key,
          existingDbId: card.dbId,
          existingStoragePath: card.storagePath,
          existingFileUrl: card.hasCustomImage ? card.imageUrl : null,
          defaultImageUrl: card.defaultImageUrl,
          title: draft.title.trim() || card.title,
          caption: draft.caption,
          displayOrder: draft.displayOrder,
          isActive: nextActive,
        });
      } else if (card.dbId) {
        await saveCustomMemoryCard({
          id: card.dbId,
          existingStoragePath: card.storagePath,
          existingFileUrl: card.imageUrl,
          title: draft.title.trim() || card.title,
          caption: draft.caption,
          displayOrder: draft.displayOrder,
          isActive: nextActive,
        });
      }
      await onRefresh();
      onSuccess(
        nextActive
          ? `"${card.title}" is now visible on the wedding invitation.`
          : `"${card.title}" is now hidden from the public invitation.`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update visibility.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleMoveCard = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= cards.length) return;

    const current = cards[index];
    const swapTarget = cards[targetIdx];
    setSavingKey(current.key);

    try {
      // Persist both cards cleanly if either is still an unpersisted built-in default
      const ensureDbId = async (c: ManagedMemoryCard, order: number): Promise<string> => {
        if (c.dbId) return c.dbId;
        const saved = await saveBuiltInMemoryCard({
          legacyKey: c.key,
          existingDbId: null,
          existingStoragePath: null,
          existingFileUrl: null,
          defaultImageUrl: c.defaultImageUrl,
          title: c.title,
          caption: c.caption,
          displayOrder: order,
          isActive: c.isActive,
        });
        return saved.id;
      };

      const reordered = [...cards];
      reordered[index] = swapTarget;
      reordered[targetIdx] = current;

      const updates: Array<{ id: string; displayOrder: number }> = [];
      for (let i = 0; i < reordered.length; i += 1) {
        const item = reordered[i];
        const desiredOrder = i + 1;
        if (item.key === current.key || item.key === swapTarget.key || !item.dbId) {
          const id = await ensureDbId(item, desiredOrder);
          updates.push({ id, displayOrder: desiredOrder });
        } else if (item.displayOrder !== desiredOrder) {
          updates.push({ id: item.dbId, displayOrder: desiredOrder });
        }
      }

      if (updates.length > 0) {
        await reorderMediaRecords(updates);
      }

      await onRefresh();
      onSuccess(`Moved "${current.title}" ${delta === -1 ? 'earlier' : 'later'}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to reorder memory cards.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleDeleteCustomCard = async (card: ManagedMemoryCard) => {
    if (!card.dbId) return;
    setSavingKey(card.key);
    try {
      await deleteCustomMemoryCard({
        id: card.dbId,
        storage_path: card.storagePath,
        file_url: card.imageUrl,
      });
      setConfirmDeleteKey(null);
      await onRefresh();
      onSuccess(`Removed "${card.title}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to remove memory card.');
    } finally {
      setSavingKey(null);
    }
  };

  const handlePickNewCardFile = (file: File | null) => {
    if (!file) return;
    try {
      validateImageFile(file);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Invalid image file.');
      return;
    }
    if (newPreviewUrl) URL.revokeObjectURL(newPreviewUrl);
    setNewFile(file);
    setNewPreviewUrl(URL.createObjectURL(file));
  };

  const handleCreateCustomCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFile) {
      onError('Please choose a photograph for the new memory card.');
      return;
    }
    if (!newTitle.trim()) {
      onError('Please enter a title for the new memory card.');
      return;
    }

    setAddingCard(true);
    setUploadProgress(null);

    try {
      await createCustomMemoryCard({
        file: newFile,
        title: newTitle.trim(),
        caption: newCaption.trim(),
        displayOrder: newOrder,
        onProgress: setUploadProgress,
      });

      if (newPreviewUrl) URL.revokeObjectURL(newPreviewUrl);
      setNewFile(null);
      setNewPreviewUrl(null);
      setNewTitle('');
      setNewCaption('');
      setShowAddForm(false);
      if (addFileInputRef.current) addFileInputRef.current.value = '';

      await onRefresh();
      onSuccess('New memory card added to Our Journey of Love.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to add new memory card.');
    } finally {
      setAddingCard(false);
      setUploadProgress(null);
    }
  };

  const activeCount = cards.filter((c) => c.isActive).length;

  return (
    <section className="rounded-2xl bg-[#FFFDF9] border border-[#DFD2B8] p-4 sm:p-6 space-y-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE7D6]">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#123D2B] text-[#E6CE8C] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#123D2B]">
              Memory Cards — Our Journey of Love
            </h2>
            <p className="text-xs sm:text-sm text-[#705C43]">
              Customize photographs, titles, captions, visibility, and order for the 3D Memory Book
              and Keepsake Memory Wall ({activeCount} of {cards.length} visible).
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowAddForm((prev) => !prev)}
          className="min-h-[42px] px-4 rounded-xl bg-[#123D2B] hover:bg-[#194F38] border border-[#C5A45D]/60 text-[#FFF9EF] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
        >
          <Plus className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
          <span>{showAddForm ? 'Close New Card Form' : 'Add Memory Card'}</span>
        </button>
      </div>

      {/* Add New Memory Card Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateCustomCard}
          className="rounded-xl border border-[#C5A45D]/65 bg-[#FAF6EC] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif text-xl font-semibold text-[#123D2B]">
              Add New Memory Card
            </h3>
            <span className="text-[11px] font-medium text-[#856422]">JPG, PNG or WebP</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-4 items-start">
            <div className="space-y-2">
              <div className="w-full aspect-[3/4] max-w-[150px] rounded-lg border-2 border-dashed border-[#C5A45D]/70 bg-white overflow-hidden flex items-center justify-center">
                {newPreviewUrl ? (
                  <img
                    src={newPreviewUrl}
                    alt="New memory preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="px-3 text-center text-xs text-[#705C43]">Photo Preview</span>
                )}
              </div>
              <label className="min-h-[38px] px-3 rounded-lg border border-[#C5A45D] bg-white hover:bg-[#F3EBDD] text-[#123D2B] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer w-full max-w-[150px]">
                <Upload className="w-3.5 h-3.5 text-[#98752F]" aria-hidden="true" />
                <span>{newFile ? 'Change Photo' : 'Choose Photo'}</span>
                <input
                  ref={addFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => handlePickNewCardFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-3">
                <div>
                  <label
                    htmlFor="new-memory-title"
                    className="block text-xs font-semibold text-[#123D2B] mb-1"
                  >
                    Memory Title
                  </label>
                  <input
                    id="new-memory-title"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Engagement Evening"
                    className="w-full min-h-[42px] px-3 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#40382F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-memory-order"
                    className="block text-xs font-semibold text-[#123D2B] mb-1"
                  >
                    Order
                  </label>
                  <input
                    id="new-memory-order"
                    type="number"
                    min={1}
                    max={99}
                    value={newOrder}
                    onChange={(e) => setNewOrder(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#40382F] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-memory-caption"
                  className="block text-xs font-semibold text-[#123D2B] mb-1"
                >
                  Poetic Caption (optional)
                </label>
                <input
                  id="new-memory-caption"
                  type="text"
                  value={newCaption}
                  onChange={(e) => setNewCaption(e.target.value)}
                  placeholder="e.g. Surrounded by family blessings and candlelight."
                  className="w-full min-h-[42px] px-3 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#40382F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
                />
              </div>

              {addingCard && uploadProgress && (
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

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={addingCard || disabled}
                  className="min-h-[42px] px-5 rounded-xl bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-55"
                >
                  {addingCard ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#E6CE8C]" aria-hidden="true" />
                  ) : (
                    <Check className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
                  )}
                  <span>{addingCard ? 'Uploading & Saving...' : 'Save New Memory Card'}</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Existing + Custom Memory Cards List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {cards.map((card, index) => {
          const draft = drafts[card.key];
          if (!draft) return null;
          const isSaving = savingKey === card.key;
          const previewSrc = draft.resetToDefaultImage
            ? card.defaultImageUrl
            : draft.previewUrl || card.imageUrl;

          const hasUnsavedChanges =
            draft.title.trim() !== card.title.trim() ||
            draft.caption !== card.caption ||
            Number(draft.displayOrder) !== card.displayOrder ||
            Boolean(draft.pendingFile) ||
            draft.resetToDefaultImage;

          return (
            <div
              key={card.key}
              className={`rounded-xl border p-4 space-y-3.5 transition-colors ${
                card.isActive
                  ? 'border-[#DFD2B8] bg-[#FAF6EC]/65'
                  : 'border-[#E7DEC8] bg-[#F4EFE4]/75 opacity-80'
              }`}
            >
              {/* Top Header Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded bg-[#123D2B] text-[#E6CE8C] font-ornament text-[10px] tracking-[0.14em]">
                    #{String(index + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      card.isActive
                        ? 'bg-[#E7F3EB] text-[#175A36]'
                        : 'bg-[#FCECEB] text-[#9A2D22]'
                    }`}
                  >
                    {card.isActive ? 'Visible' : 'Hidden'}
                  </span>
                  {!card.isBuiltIn && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FFF5DF] border border-[#C5A45D]/40 text-[10px] font-medium text-[#856422]">
                      Added
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0 || isSaving || disabled}
                    onClick={() => void handleMoveCard(index, -1)}
                    aria-label={`Move ${card.title} earlier`}
                    className="min-w-[34px] min-h-[34px] rounded-lg border border-[#D4C5A3] bg-white hover:bg-[#F3EBDD] text-[#123D2B] flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={index === cards.length - 1 || isSaving || disabled}
                    onClick={() => void handleMoveCard(index, 1)}
                    aria-label={`Move ${card.title} later`}
                    className="min-w-[34px] min-h-[34px] rounded-lg border border-[#D4C5A3] bg-white hover:bg-[#F3EBDD] text-[#123D2B] flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={isSaving || disabled}
                    onClick={() => void handleToggleVisible(card)}
                    aria-label={card.isActive ? `Hide ${card.title}` : `Show ${card.title}`}
                    className="min-h-[34px] px-2.5 rounded-lg border border-[#D4C5A3] bg-white hover:bg-[#F3EBDD] text-xs font-medium text-[#123D2B] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {card.isActive ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-[#856422]" aria-hidden="true" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-[#175A36]" aria-hidden="true" />
                        <span>Show</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Body: Photo + Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-3.5 items-start">
                <div className="space-y-2">
                  <div className="w-full max-w-[120px] aspect-[3/4] rounded-lg overflow-hidden border border-[#C5A45D]/60 bg-[#EFE8D8]">
                    <img
                      src={previewSrc}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="min-h-[36px] px-2.5 rounded-lg border border-[#C5A45D] bg-white hover:bg-[#F3EBDD] text-[#123D2B] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer w-full max-w-[120px]">
                    <Upload className="w-3.5 h-3.5 text-[#98752F]" aria-hidden="true" />
                    <span>Replace</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={isSaving || disabled}
                      onChange={(e) => {
                        const selectedFile = e.target.files?.[0] ?? null;
                        e.currentTarget.value = '';
                        handleSelectReplacementFile(card, selectedFile);
                      }}
                    />
                  </label>
                  {card.isBuiltIn && (card.hasCustomImage || draft.pendingFile) && !draft.resetToDefaultImage && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(card.key, {
                          pendingFile: null,
                          previewUrl: null,
                          resetToDefaultImage: true,
                        })
                      }
                      className="text-[11px] text-[#856422] hover:text-[#123D2B] underline underline-offset-2 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Use Original Photo</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2.5 min-w-0">
                  <div className="grid grid-cols-[1fr_76px] gap-2">
                    <div>
                      <label
                        htmlFor={`mem-title-${card.key}`}
                        className="block text-[11px] font-semibold text-[#705C43] mb-0.5"
                      >
                        Title
                      </label>
                      <input
                        id={`mem-title-${card.key}`}
                        type="text"
                        value={draft.title}
                        onChange={(e) => updateDraft(card.key, { title: e.target.value })}
                        className="w-full min-h-[38px] px-2.5 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#40382F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`mem-order-${card.key}`}
                        className="block text-[11px] font-semibold text-[#705C43] mb-0.5"
                      >
                        Order
                      </label>
                      <input
                        id={`mem-order-${card.key}`}
                        type="number"
                        min={1}
                        max={99}
                        value={draft.displayOrder}
                        onChange={(e) =>
                          updateDraft(card.key, {
                            displayOrder: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full min-h-[38px] px-2 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#40382F] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`mem-caption-${card.key}`}
                      className="block text-[11px] font-semibold text-[#705C43] mb-0.5"
                    >
                      Caption
                    </label>
                    <input
                      id={`mem-caption-${card.key}`}
                      type="text"
                      value={draft.caption}
                      onChange={(e) => updateDraft(card.key, { caption: e.target.value })}
                      className="w-full min-h-[38px] px-2.5 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#40382F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
                    />
                  </div>

                  {isSaving && uploadProgress && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#123D2B]">
                        <span>{uploadProgress.label}</span>
                        <span className="font-mono">{uploadProgress.percent}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#E5D7BA] overflow-hidden">
                        <div
                          className="h-full bg-[#175A36] transition-all duration-300"
                          style={{ width: `${uploadProgress.percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isSaving || disabled}
                      onClick={() => void handleSaveCard(card)}
                      className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55 transition-colors ${
                        hasUnsavedChanges
                          ? 'bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF]'
                          : 'border border-[#C5A45D] bg-white hover:bg-[#F3EBDD] text-[#123D2B]'
                      }`}
                    >
                      {isSaving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                    </button>

                    {!card.isBuiltIn && (
                      confirmDeleteKey === card.key ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => void handleDeleteCustomCard(card)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-[#9A2D22] text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="min-h-[34px] px-2.5 rounded-lg border border-[#D4C5A3] bg-white text-xs text-[#705C43] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isSaving || disabled}
                          onClick={() => setConfirmDeleteKey(card.key)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#B9382C]/35 text-[#9A2D22] hover:bg-[#FDF3F2] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
