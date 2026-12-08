import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  RefreshCw,
  RotateCcw,
  StopCircle,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ROUTES } from '@/routes';
import type { Job, User } from '@/types';
import { useRequests } from '../hooks/useRequests';
import {
  getJobStatusLabel,
  getJobStatusTone,
  getJobTypeLabel,
  JOB_STATUS,
  JOB_STATUS_LABELS,
  JOB_TYPE_LABELS,
  normalizeStatusCode,
  type RequestScope,
} from '../requests.types';

interface RequestsViewProps {
  user: User;
  onNotify: (msg: string) => void;
}

const SCOPES: { id: RequestScope; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'mine', label: 'My Requests' },
];

const STATUS_OPTIONS: Array<{ value: number | 'all'; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: JOB_STATUS.RUNNING, label: JOB_STATUS_LABELS[JOB_STATUS.RUNNING] },
  { value: JOB_STATUS.PENDING, label: JOB_STATUS_LABELS[JOB_STATUS.PENDING] },
  { value: JOB_STATUS.SUCCESS, label: JOB_STATUS_LABELS[JOB_STATUS.SUCCESS] },
  { value: JOB_STATUS.FAILED, label: JOB_STATUS_LABELS[JOB_STATUS.FAILED] },
  { value: JOB_STATUS.CANCELED, label: JOB_STATUS_LABELS[JOB_STATUS.CANCELED] },
];

function formatRelativeTime(ts?: number | null): string {
  if (!ts) return '';
  const ms = ts > 1e12 ? ts : ts * 1000;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString();
}

function StatusIcon({ status }: { status: number | string }) {
  const code = normalizeStatusCode(status);
  if (code === JOB_STATUS.RUNNING) return <Loader2 size={13} className="spin" />;
  if (code === JOB_STATUS.PENDING || code === JOB_STATUS.PAUSED) return <Clock size={13} />;
  if (code === JOB_STATUS.SUCCESS) return <CheckCircle2 size={13} />;
  if (code === JOB_STATUS.FAILED) return <AlertCircle size={13} />;
  return <XCircle size={13} />;
}

function getNovelIdFromJob(job: Job): string | null {
  const raw = job.extra?.novel_id;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

export function RequestsView({ user, onNotify }: RequestsViewProps) {
  const req = useRequests(user, onNotify);

  return (
    <div className="container stack page-shell" style={{ gap: 16 }}>
      <div className="library-header">
        <div className="library-header-title-group">
          <h1 className="library-title">Requests</h1>
          <span className="pill library-count-pill">
            {req.total.toLocaleString()} {req.total === 1 ? 'job' : 'jobs'}
          </span>
          {req.hasActiveJobs && (
            <span className="pill request-status-pill is-running">
              <Loader2 size={11} className="spin" />
              Live
            </span>
          )}
        </div>

        <div className="library-header-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void req.loadJobs(false)}
            disabled={req.loading}
          >
            <RefreshCw size={14} className={req.loading ? 'spin' : undefined} />
            <span className="hide-mobile">Refresh</span>
          </button>
        </div>
      </div>

      <div className="page-toolbar">
        <div className="segmented-tabs" role="tablist" aria-label="Request scope">
          {SCOPES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={req.scope === s.id}
              className={`segmented-tab ${req.scope === s.id ? 'active' : ''}`}
              onClick={() => {
                req.setScope(s.id);
                if (s.id === 'active') {
                  req.setStatusFilter('all');
                }
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginLeft: 'auto' }}>
          {req.scope !== 'active' && (
            <select
              className="input"
              style={{ width: 'auto', fontSize: 13 }}
              aria-label="Filter by status"
              value={req.statusFilter === 'all' ? 'all' : String(req.statusFilter)}
              onChange={(e) =>
                req.setStatusFilter(
                  e.target.value === 'all' ? 'all' : Number(e.target.value),
                )
              }
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={String(opt.value)} value={String(opt.value)}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}

          <select
            className="input"
            style={{ width: 'auto', fontSize: 13 }}
            aria-label="Filter by job type"
            value={req.typeFilter === 'all' ? 'all' : String(req.typeFilter)}
            onChange={(e) =>
              req.setTypeFilter(
                e.target.value === 'all' ? 'all' : Number(e.target.value),
              )
            }
          >
            <option value="all">All types</option>
            {Object.entries(JOB_TYPE_LABELS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {req.error && <ErrorBanner message={req.error} />}

      {req.loading ? (
        <div className="app-loading-state">
          <Loader2 size={18} className="spin" />
          <span>Loading requests...</span>
        </div>
      ) : req.jobs.length === 0 ? (
        <div className="card stack" style={{ alignItems: 'center', padding: 36, textAlign: 'center', gap: 8 }}>
          <Activity size={26} className="muted" />
          <div style={{ fontWeight: 600 }}>No requests found</div>
          <div className="muted" style={{ fontSize: 13 }}>
            {req.scope === 'active'
              ? 'No jobs are currently queued or running.'
              : 'Try adjusting your scope or filters.'}
          </div>
        </div>
      ) : (
        <>
          <div className="stack" style={{ gap: 10 }}>
            {req.jobs.map((job) => {
              const statusCode = normalizeStatusCode(job.status);
              const tone = getJobStatusTone(job.status);
              const novelId = getNovelIdFromJob(job);
              const totalItems = Math.max(1, job.total || 1);
              const pct =
                typeof job.progress === 'number'
                  ? Math.min(100, Math.max(0, job.progress))
                  : Math.min(100, Math.round(((job.done || 0) / totalItems) * 100));
              const isActive =
                !job.is_done &&
                (statusCode === JOB_STATUS.PENDING ||
                  statusCode === JOB_STATUS.RUNNING ||
                  statusCode === JOB_STATUS.PAUSED);
              const canManage =
                job.user_id === user.id || user.role === 'admin' || !job.user_id;
              const isBusy = req.busyJobId === job.id;
              const timestamp =
                job.finished_at || job.updated_at || job.started_at || job.created_at;

              return (
                <article key={job.id} className="card request-card stack" style={{ gap: 8 }}>
                  <div className="row-between" style={{ gap: 10, alignItems: 'flex-start' }}>
                    <div className="stack" style={{ gap: 4, minWidth: 0, flex: 1 }}>
                      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                        <span className={`pill request-status-pill is-${tone}`}>
                          <StatusIcon status={job.status} />
                          {getJobStatusLabel(job.status)}
                        </span>
                        <span className="pill">{getJobTypeLabel(job.type)}</span>
                        {job.domain && (
                          <span className="pill">
                            <Globe size={10} />
                            {job.domain}
                          </span>
                        )}
                        {timestamp && (
                          <span className="muted" style={{ fontSize: 12 }}>
                            {formatRelativeTime(timestamp)}
                          </span>
                        )}
                      </div>

                      <div className="request-title">
                        {novelId ? (
                          <Link to={ROUTES.novel(novelId)}>
                            {job.job_title || `Job ${job.id}`}
                          </Link>
                        ) : (
                          <span>{job.job_title || `Job ${job.id}`}</span>
                        )}
                      </div>
                    </div>

                    <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                      {isActive && canManage && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={isBusy}
                          title="Cancel request"
                          onClick={() => void req.cancelJob(job)}
                        >
                          <StopCircle size={13} />
                          <span className="hide-mobile">Cancel</span>
                        </button>
                      )}
                      {job.is_done && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={isBusy}
                          title="Replay request"
                          onClick={() => void req.replayJob(job)}
                        >
                          <RotateCcw size={13} />
                          <span className="hide-mobile">Replay</span>
                        </button>
                      )}
                      {canManage && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger)' }}
                          disabled={isBusy}
                          title="Delete request"
                          aria-label="Delete request"
                          onClick={() => void req.deleteJob(job)}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="request-progress-row">
                    <div className="request-progress-track">
                      <div
                        className={`request-progress-fill is-${tone}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                      {job.done}/{totalItems} ({pct}%)
                      {job.failed ? ` · ${job.failed} failed` : ''}
                    </span>
                  </div>

                  {job.error && (
                    <div className="request-error-box">{job.error}</div>
                  )}
                </article>
              );
            })}
          </div>

          {req.jobs.length < req.total && (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 4 }}>
              <button
                type="button"
                className="btn"
                disabled={req.loadingMore}
                onClick={() => void req.loadMore()}
              >
                {req.loadingMore ? (
                  <>
                    <Loader2 size={14} className="spin" />
                    Loading...
                  </>
                ) : (
                  `Load More (${req.jobs.length} / ${req.total})`
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
