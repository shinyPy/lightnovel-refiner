import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/api';
import { useJobPoller } from '@/hooks/useJobPoller';
import type { Job, NextChapterPrefetchStatus } from '@/types';

const SCROLL_TRIGGER_PERCENT = 25;
const SHORT_CHAPTER_DWELL_MS = 5000;
const SHORT_CHAPTER_MAX_SCROLL_PX = 80;
const POLL_INTERVAL_MS = 2500;

interface UseNextChapterPrefetchOptions {
  enabled: boolean;
  isMerged?: boolean;
  language?: string | null;
  currentChapterId: string;
  nextChapterId?: string | null;
  hasContent: boolean;
  progress: number;
}

export function useNextChapterPrefetch({
  enabled,
  isMerged = false,
  language = null,
  currentChapterId,
  nextChapterId,
  hasContent,
  progress,
}: UseNextChapterPrefetchOptions) {
  const [status, setStatus] = useState<NextChapterPrefetchStatus>('idle');
  const [fetchJob, setFetchJob] = useState<Job | null>(null);
  const [translateJob, setTranslateJob] = useState<Job | null>(null);
  const [paraphraseJob, setParaphraseJob] = useState<Job | null>(null);
  const [paraphraseSkipped, setParaphraseSkipped] = useState(false);

  const activeKey = `${isMerged ? 'merged' : 'chapter'}:${language ?? ''}:${currentChapterId}:${nextChapterId ?? ''}`;
  const activeKeyRef = useRef(activeKey);
  activeKeyRef.current = activeKey;

  const triggeredForNextRef = useRef<string | null>(null);
  const translateJobRef = useRef<Job | null>(translateJob);
  translateJobRef.current = translateJob;
  const paraphraseJobRef = useRef<Job | null>(paraphraseJob);
  paraphraseJobRef.current = paraphraseJob;

  // Reset whenever chapter navigation, language, or toggle changes
  useEffect(() => {
    triggeredForNextRef.current = null;
    setStatus('idle');
    setFetchJob(null);
    setTranslateJob(null);
    setParaphraseJob(null);
    setParaphraseSkipped(false);
  }, [activeKey, enabled]);

  const triggerPrepare = useCallback(async () => {
    if (!enabled || !hasContent || !nextChapterId) return;
    const targetKey = `${isMerged ? 'merged' : 'chapter'}:${language ?? ''}:${nextChapterId}`;
    if (triggeredForNextRef.current === targetKey) return;
    triggeredForNextRef.current = targetKey;

    const requestKey = activeKeyRef.current;
    try {
      const res = isMerged
        ? await api.prepareMergedChapter(nextChapterId, true, language)
        : await api.prepareChapter(nextChapterId, true, language);

      if (activeKeyRef.current !== requestKey) return;

      const skipped = Boolean(res.paraphrase_skipped_reason);
      setParaphraseSkipped(skipped);

      const activeFetch =
        res.fetch_job && !res.fetch_job.is_done ? res.fetch_job : null;
      const activeTrans =
        res.translate_job && !res.translate_job.is_done
          ? res.translate_job
          : null;
      const activePara =
        res.paraphrase_job && !res.paraphrase_job.is_done
          ? res.paraphrase_job
          : null;

      setFetchJob(activeFetch);
      setTranslateJob(activeTrans);
      setParaphraseJob(activePara);

      if (activeFetch) {
        setStatus('fetching');
      } else if (activeTrans) {
        setStatus('translating');
      } else if (activePara) {
        setStatus('paraphrasing');
      } else if (
        res.has_paraphrased ||
        (language && res.has_translation && (res.is_localized || skipped)) ||
        (skipped && res.is_available)
      ) {
        setStatus('ready');
      } else {
        setStatus('idle');
      }
    } catch {
      if (activeKeyRef.current === requestKey) {
        setStatus('error');
      }
    }
  }, [enabled, hasContent, isMerged, language, nextChapterId]);

  // Trigger once user scrolls past 25% of the current chapter
  useEffect(() => {
    if (!enabled || !hasContent || !nextChapterId) return;
    if (progress >= SCROLL_TRIGGER_PERCENT) {
      void triggerPrepare();
    }
  }, [enabled, hasContent, nextChapterId, progress, triggerPrepare]);

  // Fallback for short chapters that fit on a single screen without scrolling
  useEffect(() => {
    if (!enabled || !hasContent || !nextChapterId) return;

    const timer = window.setTimeout(() => {
      const scrollablePx =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollablePx <= SHORT_CHAPTER_MAX_SCROLL_PX) {
        void triggerPrepare();
      }
    }, SHORT_CHAPTER_DWELL_MS);

    return () => window.clearTimeout(timer);
  }, [enabled, hasContent, nextChapterId, triggerPrepare]);

  // Poll fetch job first (if chapter was not yet downloaded)
  useJobPoller({
    job: fetchJob,
    enabled: Boolean(enabled && fetchJob && !fetchJob.is_done),
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: setFetchJob,
    onComplete: (updated) => {
      setFetchJob(null);
      if (updated.error) {
        setTranslateJob(null);
        setParaphraseJob(null);
        setStatus('error');
        return;
      }
      if (translateJobRef.current && !translateJobRef.current.is_done) {
        setStatus('translating');
      } else if (paraphraseJobRef.current && !paraphraseJobRef.current.is_done) {
        setStatus('paraphrasing');
      } else {
        setStatus('ready');
      }
    },
  });

  // Poll translation job after fetch (if a target language is active)
  useJobPoller({
    job: translateJob,
    enabled: Boolean(
      enabled && translateJob && !translateJob.is_done && !fetchJob,
    ),
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: setTranslateJob,
    onComplete: (updated) => {
      setTranslateJob(null);
      if (updated.error) {
        setParaphraseJob(null);
        setStatus('error');
        return;
      }
      if (paraphraseJobRef.current && !paraphraseJobRef.current.is_done) {
        setStatus('paraphrasing');
      } else {
        setStatus('ready');
      }
    },
  });

  // Poll paraphrase job once fetch & translation are complete (or weren't needed)
  useJobPoller({
    job: paraphraseJob,
    enabled: Boolean(
      enabled &&
        paraphraseJob &&
        !paraphraseJob.is_done &&
        !fetchJob &&
        !translateJob,
    ),
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: setParaphraseJob,
    onComplete: (updated) => {
      setParaphraseJob(null);
      if (updated.error) {
        setStatus('error');
      } else {
        setStatus('ready');
      }
    },
  });

  return {
    status,
    paraphraseSkipped,
  };
}
