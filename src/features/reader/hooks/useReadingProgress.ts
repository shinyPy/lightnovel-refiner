import { useEffect, useRef, type RefObject } from 'react';
import { api } from '@/api';
import type {
  ChapterVersion,
  ReadChapterResponse,
  ReadingProgress,
  ReadingProgressUpdate,
} from '@/types';
import {
  getLocalReadingProgressByChapter,
  setLocalReadingProgress,
} from '@/utils/storage';

interface UseReadingProgressOptions {
  chapterId: string;
  isMerged: boolean;
  data: ReadChapterResponse | null;
  activeVersion: ChapterVersion;
  activeLanguage: string | null;
  proseRef: RefObject<HTMLDivElement | null>;
  onRestoreVersion: (version: ChapterVersion) => Promise<void>;
  onSyncScrollUi?: () => void;
}

interface AnchorPosition {
  blockIndex: number;
  blockOffsetRatio: number;
  scrollPercent: number;
}

const LOCAL_SAVE_DEBOUNCE_MS = 350;
const SERVER_SYNC_DEBOUNCE_MS = 1600;
const FONT_READY_TIMEOUT_MS = 250;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function getHeaderOffset(): number {
  const bar = document.querySelector<HTMLElement>('.reader-header-bar');
  if (bar) {
    const rect = bar.getBoundingClientRect();
    if (rect.height > 0) {
      return Math.round(rect.bottom + 12);
    }
  }
  return 72;
}

function captureAnchor(proseEl: HTMLDivElement | null): AnchorPosition {
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  const y = window.scrollY;
  const scrollPercent = maxScroll > 0 ? clamp01(y / maxScroll) : 0;

  if (y <= 8 || !proseEl) {
    return { blockIndex: 0, blockOffsetRatio: 0, scrollPercent: 0 };
  }

  const headerOffset = getHeaderOffset();
  const blocks = proseEl.children;
  let blockIndex = 0;
  let blockOffsetRatio = 0;

  for (let i = 0; i < blocks.length; i += 1) {
    const rect = blocks[i].getBoundingClientRect();
    if (rect.bottom > headerOffset) {
      blockIndex = i;
      if (rect.top < headerOffset && rect.height > 0) {
        blockOffsetRatio = clamp01((headerOffset - rect.top) / rect.height);
      } else {
        blockOffsetRatio = 0;
      }
      break;
    }
    blockIndex = i;
  }

  return { blockIndex, blockOffsetRatio, scrollPercent };
}

function applyAnchor(
  proseEl: HTMLDivElement | null,
  saved: Pick<
    ReadingProgress,
    'block_index' | 'block_offset_ratio' | 'scroll_percent'
  >,
): void {
  if (
    saved.scroll_percent <= 0.005 &&
    saved.block_index === 0 &&
    saved.block_offset_ratio <= 0.01
  ) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  const headerOffset = getHeaderOffset();
  const blocks = proseEl?.children;
  if (blocks && saved.block_index >= 0 && saved.block_index < blocks.length) {
    const el = blocks[saved.block_index] as HTMLElement;
    const rect = el.getBoundingClientRect();
    const targetY = Math.max(
      0,
      window.scrollY +
        rect.top -
        headerOffset +
        rect.height * clamp01(saved.block_offset_ratio),
    );
    window.scrollTo({ top: Math.round(targetY), behavior: 'instant' });
    return;
  }

  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  window.scrollTo({
    top: Math.round(maxScroll * clamp01(saved.scroll_percent)),
    behavior: 'instant',
  });
}

async function waitForLayoutSettled(): Promise<void> {
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise<void>((resolve) =>
        window.setTimeout(resolve, FONT_READY_TIMEOUT_MS),
      ),
    ]);
  }
  await new Promise<void>((resolve) =>
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => resolve()),
    ),
  );
}

export function useReadingProgress({
  chapterId,
  isMerged,
  data,
  activeVersion,
  activeLanguage,
  proseRef,
  onRestoreVersion,
  onSyncScrollUi,
}: UseReadingProgressOptions) {
  const chapterKey = `${isMerged ? 'merged' : 'chapter'}:${chapterId}`;

  const isRestoringRef = useRef(true);
  const restoredKeyRef = useRef<string | null>(null);
  const pendingRestoreRef = useRef<ReadingProgress | null>(null);
  const lastSyncedSignatureRef = useRef<string>('');

  const dataRef = useRef(data);
  dataRef.current = data;
  const activeVersionRef = useRef(activeVersion);
  activeVersionRef.current = activeVersion;
  const activeLanguageRef = useRef(activeLanguage);
  activeLanguageRef.current = activeLanguage;
  const onRestoreVersionRef = useRef(onRestoreVersion);
  onRestoreVersionRef.current = onRestoreVersion;
  const onSyncScrollUiRef = useRef(onSyncScrollUi);
  onSyncScrollUiRef.current = onSyncScrollUi;

  function buildProgressSnapshot(): ReadingProgress | null {
    const currentData = dataRef.current;
    if (!currentData?.novel.id || !currentData.content) return null;
    const anchor = captureAnchor(proseRef.current);
    return {
      novel_id: currentData.novel.id,
      chapter_id: chapterId,
      is_merged: isMerged,
      chapter_serial: currentData.chapter.serial,
      chapter_title: currentData.chapter.title,
      version: activeVersionRef.current,
      language: activeLanguageRef.current,
      block_index: anchor.blockIndex,
      block_offset_ratio: Number(anchor.blockOffsetRatio.toFixed(4)),
      scroll_percent: Number(anchor.scrollPercent.toFixed(4)),
      updated_at: Date.now(),
    };
  }

  function snapshotSignature(p: ReadingProgress): string {
    return [
      p.chapter_id,
      p.is_merged ? '1' : '0',
      p.version,
      p.language ?? '',
      p.block_index,
      Math.round(p.block_offset_ratio * 100),
      Math.round(p.scroll_percent * 1000),
    ].join('|');
  }

  function flushToServer(progress: ReadingProgress, keepalive = false): void {
    const sig = snapshotSignature(progress);
    if (sig === lastSyncedSignatureRef.current) return;
    lastSyncedSignatureRef.current = sig;

    const payload: ReadingProgressUpdate = {
      chapter_id: progress.chapter_id,
      is_merged: progress.is_merged,
      chapter_serial: progress.chapter_serial,
      chapter_title: progress.chapter_title,
      version: progress.version,
      language: progress.language ?? null,
      block_index: progress.block_index,
      block_offset_ratio: progress.block_offset_ratio,
      scroll_percent: progress.scroll_percent,
      updated_at: progress.updated_at,
    };

    void api
      .saveReadingProgress(progress.novel_id, payload, keepalive)
      .catch(() => {
        // Silent failure: local cache still retains progress
        if (!keepalive) {
          lastSyncedSignatureRef.current = '';
        }
      });
  }

  // Reset restoration gate whenever navigating to a different chapter
  useEffect(() => {
    isRestoringRef.current = true;
    restoredKeyRef.current = null;
    pendingRestoreRef.current = null;
    lastSyncedSignatureRef.current = '';
  }, [chapterKey]);

  // Step 1: Reconcile local + server progress once chapter content arrives
  useEffect(() => {
    if (!data?.novel.id || !data.content) return;
    if (restoredKeyRef.current === chapterKey) return;

    let cancelled = false;
    isRestoringRef.current = true;

    async function resolveAndRestore() {
      const novelId = data!.novel.id;
      const local = getLocalReadingProgressByChapter(chapterId, isMerged);

      let remote: ReadingProgress | null = null;
      try {
        remote = await api.getReadingProgress(novelId);
      } catch {
        remote = null;
      }
      if (cancelled) return;

      const matchingRemote =
        remote && remote.chapter_id === chapterId && remote.is_merged === isMerged
          ? remote
          : null;

      let winner: ReadingProgress | null = null;
      if (matchingRemote && local) {
        winner =
          matchingRemote.updated_at >= local.updated_at ? matchingRemote : local;
      } else {
        winner = matchingRemote ?? local;
      }

      if (winner) {
        setLocalReadingProgress(winner);

        const canSwitchVersion =
          winner.version !== activeVersionRef.current &&
          (winner.version === 'original' || Boolean(data!.has_paraphrased));

        if (canSwitchVersion) {
          pendingRestoreRef.current = winner;
          await onRestoreVersionRef.current(winner.version);
          return;
        }

        await waitForLayoutSettled();
        if (cancelled) return;

        applyAnchor(proseRef.current, winner);
        lastSyncedSignatureRef.current = snapshotSignature(winner);
        restoredKeyRef.current = chapterKey;
        isRestoringRef.current = false;
        onSyncScrollUiRef.current?.();

        // If local was newer than remote (e.g. just refreshed), ensure server catches up
        if (
          local &&
          (!matchingRemote || local.updated_at > matchingRemote.updated_at)
        ) {
          lastSyncedSignatureRef.current = '';
          flushToServer(local, false);
        }
      } else {
        // Brand-new chapter (or moved on from another chapter): start at top and record it
        window.scrollTo({ top: 0, behavior: 'instant' });
        restoredKeyRef.current = chapterKey;
        isRestoringRef.current = false;
        onSyncScrollUiRef.current?.();

        const initial = buildProgressSnapshot();
        if (initial) {
          setLocalReadingProgress(initial);
          flushToServer(initial, false);
        }
      }
    }

    void resolveAndRestore();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterKey, data?.novel.id, data?.content]);

  // Step 2: Finish applying anchor after a version switch triggered by restore
  useEffect(() => {
    const pending = pendingRestoreRef.current;
    if (!pending || !data?.content) return;
    if (activeVersion !== pending.version) return;

    let cancelled = false;
    async function finishPendingRestore() {
      await waitForLayoutSettled();
      if (cancelled) return;
      applyAnchor(proseRef.current, pending!);
      pendingRestoreRef.current = null;
      lastSyncedSignatureRef.current = snapshotSignature(pending!);
      restoredKeyRef.current = chapterKey;
      isRestoringRef.current = false;
      onSyncScrollUiRef.current?.();
    }

    void finishPendingRestore();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVersion, data?.content, chapterKey]);

  // Persist when user manually switches version after restore is complete
  useEffect(() => {
    if (isRestoringRef.current || restoredKeyRef.current !== chapterKey) return;
    const snap = buildProgressSnapshot();
    if (!snap) return;
    setLocalReadingProgress(snap);
    flushToServer(snap, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVersion]);

  // Track scroll + flush on hide/unload/unmount
  useEffect(() => {
    if (!data?.novel.id || !data.content) return;

    let localTimer: number | null = null;
    let serverTimer: number | null = null;

    function clearTimers() {
      if (localTimer !== null) {
        window.clearTimeout(localTimer);
        localTimer = null;
      }
      if (serverTimer !== null) {
        window.clearTimeout(serverTimer);
        serverTimer = null;
      }
    }

    function flushNow(keepalive: boolean) {
      clearTimers();
      if (isRestoringRef.current || restoredKeyRef.current !== chapterKey) {
        return;
      }
      const snap = buildProgressSnapshot();
      if (!snap) return;
      setLocalReadingProgress(snap);
      flushToServer(snap, keepalive);
    }

    function onScroll() {
      if (isRestoringRef.current || restoredKeyRef.current !== chapterKey) {
        return;
      }

      if (localTimer !== null) window.clearTimeout(localTimer);
      localTimer = window.setTimeout(() => {
        localTimer = null;
        if (isRestoringRef.current) return;
        const snap = buildProgressSnapshot();
        if (snap) setLocalReadingProgress(snap);
      }, LOCAL_SAVE_DEBOUNCE_MS);

      if (serverTimer !== null) window.clearTimeout(serverTimer);
      serverTimer = window.setTimeout(() => {
        serverTimer = null;
        if (isRestoringRef.current) return;
        const snap = buildProgressSnapshot();
        if (snap) {
          setLocalReadingProgress(snap);
          flushToServer(snap, false);
        }
      }, SERVER_SYNC_DEBOUNCE_MS);
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        flushNow(true);
      }
    }

    function onPageHide() {
      flushNow(true);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      flushNow(true);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterKey, data?.novel.id, data?.content]);
}
