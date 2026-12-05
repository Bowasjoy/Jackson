import { MEMORIES, type MemoryItem, type MemorySpread } from '../data/memories';
import type { WeddingMediaRecord } from '../types/database';
import { sanitizeSafeMediaUrl } from './mediaCompression';

export interface ManagedMemoryCard {
  /** Built-in key ('memory-01'..'memory-10') or custom key ('custom-<uuid>') */
  key: string;
  /** Database record ID if persisted in wedding_media */
  dbId: string | null;
  isBuiltIn: boolean;
  isActive: boolean;
  displayOrder: number;
  title: string;
  caption: string;
  imageUrl: string;
  defaultImageUrl: string;
  hasCustomImage: boolean;
  storagePath: string | null;
  alt: string;
  frameStyle: MemoryItem['frameStyle'];
  wallSize: MemoryItem['wallSize'];
  tiltDeg: number;
  entrance: MemoryItem['entrance'];
}

const FRAME_STYLES: MemoryItem['frameStyle'][] = ['polaroid', 'gold-frame'];
const WALL_SIZES: MemoryItem['wallSize'][] = ['md', 'lg', 'sm'];
const ENTRANCES: MemoryItem['entrance'][] = ['left', 'right', 'top'];
const TILTS = [-3.2, 2.6, -2.4, 3.4, -3.8, 2.2, -2.6, 3.1, -3.0, 2.8];

function getDefaultMetaForIndex(idx: number) {
  return {
    frameStyle: FRAME_STYLES[idx % FRAME_STYLES.length],
    wallSize: WALL_SIZES[idx % WALL_SIZES.length],
    tiltDeg: TILTS[idx % TILTS.length],
    entrance: ENTRANCES[idx % ENTRANCES.length],
  };
}

/**
 * Builds the full editable list of Memory Cards for the Admin Dashboard by merging
 * the 10 built-in memories from `src/data/memories.ts` with any overrides or custom
 * cards stored in `public.wedding_media` (`media_type = 'memory_card'`).
 */
export function buildManagedMemoryCards(records: WeddingMediaRecord[]): ManagedMemoryCard[] {
  const byLegacyKey = new Map<string, WeddingMediaRecord>();
  const customRecords: WeddingMediaRecord[] = [];

  for (const rec of records) {
    if (rec.media_type.toLowerCase() !== 'memory_card') continue;
    if (rec.legacy_key && MEMORIES.some((m) => m.id === rec.legacy_key)) {
      byLegacyKey.set(rec.legacy_key, rec);
    } else {
      customRecords.push(rec);
    }
  }

  const merged: ManagedMemoryCard[] = MEMORIES.map((mem, idx) => {
    const override = byLegacyKey.get(mem.id);
    const safeOverrideUrl = sanitizeSafeMediaUrl(override?.file_url);
    const hasCustomImage = Boolean(safeOverrideUrl && safeOverrideUrl !== mem.image);

    return {
      key: mem.id,
      dbId: override?.id ?? null,
      isBuiltIn: true,
      isActive: override ? override.is_active : true,
      displayOrder: override?.display_order ?? idx + 1,
      title: override?.title?.trim() || mem.title,
      caption: override?.caption ?? mem.caption,
      imageUrl: safeOverrideUrl || mem.image,
      defaultImageUrl: mem.image,
      hasCustomImage,
      storagePath: override?.storage_path ?? null,
      alt: mem.alt,
      frameStyle: mem.frameStyle,
      wallSize: mem.wallSize,
      tiltDeg: mem.tiltDeg,
      entrance: mem.entrance,
    };
  });

  customRecords.forEach((rec, idx) => {
    const safeUrl = sanitizeSafeMediaUrl(rec.file_url);
    if (!safeUrl) return;
    const visualIdx = MEMORIES.length + idx;
    const meta = getDefaultMetaForIndex(visualIdx);
    const title = rec.title?.trim() || `Memory ${visualIdx + 1}`;
    merged.push({
      key: rec.legacy_key || rec.id,
      dbId: rec.id,
      isBuiltIn: false,
      isActive: rec.is_active,
      displayOrder: rec.display_order || visualIdx + 1,
      title,
      caption: rec.caption ?? '',
      imageUrl: safeUrl,
      defaultImageUrl: safeUrl,
      hasCustomImage: true,
      storagePath: rec.storage_path ?? null,
      alt: `${title} — Jackson & Ancy wedding memory`,
      frameStyle: meta.frameStyle,
      wallSize: meta.wallSize,
      tiltDeg: meta.tiltDeg,
      entrance: meta.entrance,
    });
  });

  return merged.sort((a, b) => a.displayOrder - b.displayOrder);
}

/**
 * Resolves the active, ordered `MemoryItem[]` shown on the public 3D Memory Book,
 * Keepsake Memory Wall, and Photo Lightbox, seamlessly falling back to `MEMORIES`.
 */
export function resolvePublicMemoryItems(
  activeMemoryRecords: WeddingMediaRecord[],
  hiddenLegacyKeys: string[] = []
): MemoryItem[] {
  const hiddenSet = new Set(hiddenLegacyKeys);
  const byLegacyKey = new Map<string, WeddingMediaRecord>();
  const customRecords: WeddingMediaRecord[] = [];

  for (const rec of activeMemoryRecords) {
    if (rec.media_type.toLowerCase() !== 'memory_card' || !rec.is_active) continue;
    if (rec.legacy_key && MEMORIES.some((m) => m.id === rec.legacy_key)) {
      byLegacyKey.set(rec.legacy_key, rec);
    } else {
      customRecords.push(rec);
    }
  }

  const combined: Array<{ order: number; item: MemoryItem }> = [];

  MEMORIES.forEach((mem, idx) => {
    if (hiddenSet.has(mem.id)) return;
    const override = byLegacyKey.get(mem.id);
    if (override && !override.is_active) return;

    const safeOverrideUrl = sanitizeSafeMediaUrl(override?.file_url);
    const title = override?.title?.trim() || mem.title;
    const caption = override?.caption !== undefined && override?.caption !== null
      ? override.caption
      : mem.caption;

    combined.push({
      order: override?.display_order ?? idx + 1,
      item: {
        ...mem,
        image: safeOverrideUrl || mem.image,
        title,
        caption,
        alt: override?.title ? `${title} — ${mem.alt}` : mem.alt,
      },
    });
  });

  customRecords.forEach((rec, idx) => {
    const safeUrl = sanitizeSafeMediaUrl(rec.file_url);
    if (!safeUrl) return;
    const visualIdx = MEMORIES.length + idx;
    const meta = getDefaultMetaForIndex(visualIdx);
    const title = rec.title?.trim() || 'Precious Memory';
    combined.push({
      order: rec.display_order || visualIdx + 1,
      item: {
        id: rec.id,
        number: String(visualIdx + 1).padStart(2, '0'),
        image: safeUrl,
        title,
        caption: rec.caption ?? '',
        alt: `${title} — Jackson & Ancy wedding memory`,
        frameStyle: meta.frameStyle,
        wallSize: meta.wallSize,
        tiltDeg: meta.tiltDeg,
        entrance: meta.entrance,
      },
    });
  });

  combined.sort((a, b) => a.order - b.order);

  return combined.map((entry, idx) => ({
    ...entry.item,
    number: String(idx + 1).padStart(2, '0'),
  }));
}

export interface FlexibleMemorySpread {
  spreadIndex: number;
  left: MemoryItem;
  right: MemoryItem | null;
}

export function buildMemorySpreads(items: MemoryItem[]): FlexibleMemorySpread[] {
  if (items.length === 0) return [];
  const total = Math.ceil(items.length / 2);
  return Array.from({ length: total }, (_, index) => ({
    spreadIndex: index,
    left: items[index * 2],
    right: items[index * 2 + 1] ?? null,
  }));
}
