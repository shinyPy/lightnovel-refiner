import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  DownloadCloud,
  Loader2,
  Play,
  RefreshCw,
  RotateCw,
  Server,
  Square,
} from 'lucide-react';
import { api } from '@/api';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import type { ProxyItem } from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface AdminServerTabProps {
  onNotify: (msg: string) => void;
}

export function AdminServerTab({ onNotify }: AdminServerTabProps) {
  const [runnerRunning, setRunnerRunning] = useState<boolean | null>(null);
  const [proxies, setProxies] = useState<ProxyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [status, proxyList] = await Promise.all([
        api.getRunnerStatus(),
        api.listProxies().catch(() => [] as ProxyItem[]),
      ]);
      setRunnerRunning(status);
      setProxies(proxyList);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load server status'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  async function runAction(
    key: string,
    fn: () => Promise<unknown>,
    successMsg: (result: unknown) => string,
  ) {
    setBusyAction(key);
    setError(null);
    try {
      const result = await fn();
      onNotify(successMsg(result));
      await loadStatus();
    } catch (err) {
      setError(getErrorMessage(err, 'Action failed'));
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <section className="card stack" style={{ gap: 14 }}>
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div className="row" style={{ gap: 8 }}>
            <Server size={16} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontSize: 16 }}>Job Runner &amp; Maintenance</h2>
          </div>
          <div className="row" style={{ gap: 8 }}>
            {runnerRunning !== null && (
              <span
                className={`pill request-status-pill ${
                  runnerRunning ? 'is-success' : 'is-muted'
                }`}
              >
                <Activity size={11} />
                {runnerRunning ? 'Runner Active' : 'Runner Stopped'}
              </span>
            )}
            <button
              type="button"
              className="btn btn-sm"
              disabled={loading || busyAction !== null}
              onClick={() => void loadStatus()}
            >
              <RefreshCw size={13} className={loading ? 'spin' : undefined} />
              Refresh
            </button>
          </div>
        </div>

        {error && <ErrorBanner message={error} />}

        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {runnerRunning ? (
            <button
              type="button"
              className="btn btn-sm"
              disabled={busyAction !== null}
              onClick={() =>
                void runAction(
                  'stop',
                  () => api.stopRunner(),
                  () => 'Job runner stopped',
                )
              }
            >
              {busyAction === 'stop' ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <Square size={13} />
              )}
              Stop Runner
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busyAction !== null}
              onClick={() =>
                void runAction(
                  'start',
                  () => api.startRunner(),
                  () => 'Job runner started',
                )
              }
            >
              {busyAction === 'start' ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <Play size={13} />
              )}
              Start Runner
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm"
            disabled={busyAction !== null}
            onClick={() =>
              void runAction(
                'sources',
                () => api.updateCrawlerSources(),
                (count) => `Updated crawler sources (v${String(count)})`,
              )
            }
          >
            {busyAction === 'sources' ? (
              <Loader2 size={13} className="spin" />
            ) : (
              <DownloadCloud size={13} />
            )}
            Update Sources
          </button>

          <button
            type="button"
            className="btn btn-sm"
            style={{ color: 'var(--danger)' }}
            disabled={busyAction !== null}
            onClick={() => {
              if (!window.confirm('Soft-restart the server context and scheduler?')) {
                return;
              }
              void runAction(
                'restart',
                () => api.softRestartServer(),
                () => 'Server context reloaded',
              );
            }}
          >
            {busyAction === 'restart' ? (
              <Loader2 size={13} className="spin" />
            ) : (
              <RotateCw size={13} />
            )}
            Soft Restart
          </button>
        </div>
      </section>

      <section className="card stack" style={{ gap: 12 }}>
        <div className="row-between">
          <h2 style={{ margin: 0, fontSize: 16 }}>Configured Proxies</h2>
          <span className="pill">{proxies.length}</span>
        </div>

        {loading ? (
          <div className="row muted" style={{ fontSize: 13 }}>
            <Loader2 size={14} className="spin" />
            <span>Loading proxies...</span>
          </div>
        ) : proxies.length === 0 ? (
          <div className="muted" style={{ fontSize: 13 }}>
            No proxies configured on this server.
          </div>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {proxies.map((proxy) => (
              <div key={proxy.id} className="settings-toggle-row">
                <div className="stack" style={{ gap: 2, minWidth: 0 }}>
                  <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 13.5 }}>
                      {proxy.label || proxy.url}
                    </strong>
                    <span className="pill" style={{ fontSize: 11 }}>
                      {proxy.kind}
                    </span>
                    <span
                      className={`pill request-status-pill ${
                        !proxy.enabled
                          ? 'is-muted'
                          : proxy.retired
                            ? 'is-failed'
                            : 'is-success'
                      }`}
                      style={{ fontSize: 11 }}
                    >
                      {!proxy.enabled
                        ? 'Disabled'
                        : proxy.retired
                          ? `Resting (${Math.ceil(proxy.returns_in)}s)`
                          : 'Healthy'}
                    </span>
                  </div>
                  <span className="muted" style={{ fontSize: 12, overflowWrap: 'anywhere' }}>
                    {proxy.url} · {proxy.origins} active origin{proxy.origins === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
