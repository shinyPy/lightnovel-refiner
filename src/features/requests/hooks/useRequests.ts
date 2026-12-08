import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import type { Job, User } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import {
  JOB_STATUS,
  normalizeStatusCode,
  type RequestScope,
} from '../requests.types';

const PAGE_SIZE = 30;
const POLL_INTERVAL_MS = 4000;

export function useRequests(user: User, onNotify: (msg: string) => void) {
  const [scope, setScope] = useState<RequestScope>('all');
  const [statusFilter, setStatusFilter] = useState<number | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<number | 'all'>('all');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const buildParams = useCallback(
    (offset: number) => {
      const params: {
        offset: number;
        limit: number;
        user_id?: string;
        status?: number;
        type?: number;
        is_done?: boolean;
      } = {
        offset,
        limit: PAGE_SIZE,
      };
      if (scope === 'mine') {
        params.user_id = user.id;
      } else if (scope === 'active') {
        params.is_done = false;
      }
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      if (typeFilter !== 'all') {
        params.type = typeFilter;
      }
      return params;
    },
    [scope, statusFilter, typeFilter, user.id],
  );

  const loadJobs = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await api.listJobs(buildParams(0));
        setJobs(res.items);
        setTotal(res.total);
      } catch (err) {
        if (!silent) {
          setError(getErrorMessage(err, 'Failed to load requests'));
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [buildParams],
  );

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || jobs.length >= total) return;
    setLoadingMore(true);
    try {
      const res = await api.listJobs(buildParams(jobs.length));
      setJobs((prev) => {
        const seen = new Set(prev.map((j) => j.id));
        return [...prev, ...res.items.filter((j) => !seen.has(j.id))];
      });
      setTotal(res.total);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to load more requests'));
    } finally {
      setLoadingMore(false);
    }
  }, [loading, loadingMore, jobs.length, total, buildParams, onNotify]);

  useEffect(() => {
    void loadJobs(false);
  }, [loadJobs]);

  const hasActiveJobs = jobs.some((j) => {
    const code = normalizeStatusCode(j.status);
    return !j.is_done || code === JOB_STATUS.RUNNING || code === JOB_STATUS.PENDING;
  });

  useEffect(() => {
    if (!hasActiveJobs && scope !== 'active') return;
    const timer = window.setInterval(() => {
      void loadJobs(true);
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [hasActiveJobs, scope, loadJobs]);

  async function cancelJob(job: Job) {
    setBusyJobId(job.id);
    try {
      await api.cancelJob(job.id);
      onNotify('Request canceled');
      await loadJobs(true);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to cancel request'));
    } finally {
      setBusyJobId(null);
    }
  }

  async function replayJob(job: Job) {
    setBusyJobId(job.id);
    try {
      await api.replayJob(job.id);
      onNotify('Request queued for replay');
      await loadJobs(true);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to replay request'));
    } finally {
      setBusyJobId(null);
    }
  }

  async function deleteJob(job: Job) {
    setBusyJobId(job.id);
    try {
      await api.deleteJob(job.id);
      setJobs((prev) => prev.filter((j) => j.id !== job.id));
      setTotal((prev) => Math.max(0, prev - 1));
      onNotify('Request deleted');
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to delete request'));
    } finally {
      setBusyJobId(null);
    }
  }

  return {
    scope,
    setScope,
    statusFilter,
    setStatusFilter,
    typeFilter,
    setTypeFilter,
    jobs,
    total,
    loading,
    loadingMore,
    busyJobId,
    hasActiveJobs,
    error,
    loadJobs,
    loadMore,
    cancelJob,
    replayJob,
    deleteJob,
  };
}
