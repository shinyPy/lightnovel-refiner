import { useEffect, useRef } from 'react';
import { api } from '@/api';
import type { Job } from '@/types';

interface UseJobPollerOptions {
  job: Job | null | undefined;
  enabled?: boolean;
  intervalMs?: number;
  onUpdate?: (job: Job) => void;
  onComplete: (job: Job) => void | Promise<void>;
}

export function useJobPoller({
  job,
  enabled = true,
  intervalMs = 1500,
  onUpdate,
  onComplete,
}: UseJobPollerOptions): void {
  const onUpdateRef = useRef(onUpdate);
  const onCompleteRef = useRef(onComplete);

  onUpdateRef.current = onUpdate;
  onCompleteRef.current = onComplete;

  const jobId = job?.id;
  const isDone = job?.is_done ?? true;

  useEffect(() => {
    if (!enabled || !jobId || isDone) return;

    let cancelled = false;
    const interval = setInterval(async () => {
      try {
        const updated = await api.getJob(jobId);
        if (cancelled) return;
        onUpdateRef.current?.(updated);
        if (updated.is_done) {
          clearInterval(interval);
          await onCompleteRef.current(updated);
        }
      } catch {
        clearInterval(interval);
      }
    }, intervalMs);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [enabled, jobId, isDone, intervalMs]);
}
