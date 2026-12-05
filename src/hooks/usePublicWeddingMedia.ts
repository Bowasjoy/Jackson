import { useEffect, useMemo, useState } from 'react';
import { MEMORIES, type MemoryItem } from '../data/memories';
import { buildMediaBundleFromRecords, fetchPublicWeddingMedia } from '../lib/mediaService';
import { resolvePublicMemoryItems } from '../lib/memoryMerger';
import type { PublicWeddingMediaBundle } from '../types/database';

export interface PublicWeddingMediaState {
  isLoaded: boolean;
  bundle: PublicWeddingMediaBundle;
  memories: MemoryItem[];
}

const DEFAULT_BUNDLE = buildMediaBundleFromRecords([]);

export function usePublicWeddingMedia(enabled = true): PublicWeddingMediaState {
  const [isLoaded, setIsLoaded] = useState(!enabled);
  const [bundle, setBundle] = useState<PublicWeddingMediaBundle>(DEFAULT_BUNDLE);
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);

  useEffect(() => {
    if (!enabled) {
      setIsLoaded(true);
      return;
    }

    let active = true;
    setIsLoaded(false);
    void fetchPublicWeddingMedia()
      .then((res) => {
        if (!active) return;
        setBundle(res.bundle);
        setHiddenKeys(res.hiddenMemoryKeys);
      })
      .catch(() => {
        // Silently preserve static assets & MEMORIES fallback
      })
      .finally(() => {
        if (active) setIsLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [enabled]);

  const memories = useMemo(() => {
    if (!isLoaded) return MEMORIES;
    return resolvePublicMemoryItems(bundle.memoryRecords, hiddenKeys);
  }, [bundle.memoryRecords, hiddenKeys, isLoaded]);

  return {
    isLoaded,
    bundle,
    memories,
  };
}
