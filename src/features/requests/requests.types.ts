export type RequestScope = 'all' | 'active' | 'mine';

export const JOB_STATUS = {
  PENDING: 0,
  RUNNING: 1,
  SUCCESS: 2,
  FAILED: 3,
  CANCELED: 4,
  PAUSED: 5,
} as const;

export const JOB_STATUS_LABELS: Record<number, string> = {
  0: 'Pending',
  1: 'Running',
  2: 'Completed',
  3: 'Failed',
  4: 'Canceled',
  5: 'Paused',
};

export const JOB_TYPE_LABELS: Record<number, string> = {
  0: 'Fetch Novel',
  1: 'Fetch Novels',
  2: 'Translate Novel',
  3: 'Translate Novels',
  5: 'Full Novel',
  6: 'Full Novels',
  7: 'Translate Full Novel',
  8: 'Translate Full Novels',
  10: 'Fetch Chapter',
  11: 'Fetch Chapters',
  12: 'Translate Chapter',
  13: 'Translate Chapters',
  14: 'Paraphrase Chapter',
  15: 'Paraphrase Chapters',
  20: 'Fetch Volume',
  21: 'Fetch Volumes',
  22: 'Translate Volume',
  23: 'Translate Volumes',
  30: 'Fetch Image',
  31: 'Fetch Images',
  40: 'Export Artifact',
  41: 'Export Artifacts',
  50: 'Search Source',
  51: 'Search All Sources',
  60: 'Fetch Missing',
  61: 'Fetch Latest',
};

export function normalizeStatusCode(status: number | string): number {
  if (typeof status === 'number') return status;
  const parsed = Number(status);
  if (!Number.isNaN(parsed)) return parsed;
  const lower = status.toLowerCase();
  if (lower === 'pending') return JOB_STATUS.PENDING;
  if (lower === 'running') return JOB_STATUS.RUNNING;
  if (lower === 'success' || lower === 'completed') return JOB_STATUS.SUCCESS;
  if (lower === 'failed') return JOB_STATUS.FAILED;
  if (lower === 'canceled' || lower === 'cancelled') return JOB_STATUS.CANCELED;
  if (lower === 'paused') return JOB_STATUS.PAUSED;
  return -1;
}

export function getJobTypeLabel(type: number | string): string {
  const code = typeof type === 'number' ? type : Number(type);
  if (!Number.isNaN(code) && JOB_TYPE_LABELS[code]) {
    return JOB_TYPE_LABELS[code];
  }
  return String(type);
}

export function getJobStatusLabel(status: number | string): string {
  const code = normalizeStatusCode(status);
  return JOB_STATUS_LABELS[code] || String(status);
}

export function getJobStatusTone(
  status: number | string,
): 'running' | 'pending' | 'success' | 'failed' | 'muted' {
  const code = normalizeStatusCode(status);
  if (code === JOB_STATUS.RUNNING) return 'running';
  if (code === JOB_STATUS.PENDING || code === JOB_STATUS.PAUSED) return 'pending';
  if (code === JOB_STATUS.SUCCESS) return 'success';
  if (code === JOB_STATUS.FAILED) return 'failed';
  return 'muted';
}
