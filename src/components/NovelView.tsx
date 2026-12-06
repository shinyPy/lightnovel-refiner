import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Book,
  BookOpen,
  CheckCircle2,
  Download,
  Languages,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { api, staticUrl } from '../api';
import type { Artifact, Chapter, Job, Novel } from '../types';
import { GlossaryDrawer } from './GlossaryDrawer';

interface Props {
  novelId: string;
  onBack: () => void;
  onOpenChapter: (chapterId: string) => void;
  onNotify: (msg: string) => void;
}

const PAGE_SIZE = 50;

export function NovelView({ novelId, onBack, onOpenChapter, onNotify }: Props) {
  const [novel, setNovel] = useState<Novel | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [chapterTotal, setChapterTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [formats, setFormats] = useState<string[]>([]);
  const [selectedFormat, setSelectedFormat] = useState('epub');
  const [useParaphrased, setUseParaphrased] = useState(true);
  const [exportJob, setExportJob] = useState<Job | null>(null);
  const [fetchFrom, setFetchFrom] = useState(1);
  const [fetchTo, setFetchTo] = useState(10);
  const [fetchChaptersJob, setFetchChaptersJob] = useState<Job | null>(null);
  const [startingBatchFetch, setStartingBatchFetch] = useState(false);
  const [glossary, setGlossary] = useState<Record<string, string>>({});
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [savingGlossary, setSavingGlossary] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const glossaryLang = novel?.language || 'en';

  async function loadAll(nextOffset = offset) {
    setLoading(true);
    setError(null);
    try {
      const [n, ch, art, fmts, gl] = await Promise.all([
        api.getNovel(novelId),
        api.getNovelChapters(novelId, nextOffset, PAGE_SIZE),
        api.getNovelArtifacts(novelId),
        api.getEnabledFormats(),
        api.getNovelGlossaries(novelId),
      ]);
      setNovel(n);
      setChapters(ch.items);
      setChapterTotal(ch.total);
      setArtifacts(art);
      setFormats(fmts);
      if (fmts.length > 0 && !fmts.includes(selectedFormat)) {
        setSelectedFormat(fmts[0]);
      }
      const langKey = n.language || 'en';
      setGlossary(gl[langKey] || Object.values(gl)[0] || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load novel');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll(offset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novelId, offset]);

  useEffect(() => {
    if (!exportJob || exportJob.is_done) return;
    const interval = setInterval(async () => {
      try {
        const updated = await api.getJob(exportJob.id);
        setExportJob(updated);
        if (updated.is_done) {
          if (updated.error) {
            onNotify(`Export failed: ${updated.error}`);
          } else {
            onNotify('Export ready to download!');
            const art = await api.getNovelArtifacts(novelId);
            setArtifacts(art);
          }
        }
      } catch {
        clearInterval(interval);
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [exportJob, novelId, onNotify]);

  useEffect(() => {
    if (!fetchChaptersJob || fetchChaptersJob.is_done) return;
    const interval = setInterval(async () => {
      try {
        const updated = await api.getJob(fetchChaptersJob.id);
        setFetchChaptersJob(updated);
        if (updated.is_done) {
          clearInterval(interval);
          if (updated.error) {
            onNotify(`Chapter fetch finished with error: ${updated.error}`);
          } else {
            onNotify(`Fetched ${updated.done} chapter${updated.done === 1 ? '' : 's'}!`);
          }
          void loadAll(offset);
        }
      } catch {
        clearInterval(interval);
      }
    }, 1500);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchChaptersJob?.id, fetchChaptersJob?.is_done, offset]);

  async function handleFetchRange() {
    if (startingBatchFetch || (fetchChaptersJob && !fetchChaptersJob.is_done)) return;
    const fromCh = Math.max(1, fetchFrom);
    const toCh = Math.max(fromCh, fetchTo);
    const count = Math.min(200, toCh - fromCh + 1);
    const startIdx = fromCh - 1;
    setStartingBatchFetch(true);
    try {
      const page = await api.getNovelChapters(novelId, startIdx, count);
      const ids = page.items.map((c) => c.id);
      if (ids.length === 0) {
        onNotify('No chapters found in that range');
        return;
      }
      const job = await api.createFetchChaptersJob(ids);
      setFetchChaptersJob(job);
      onNotify(
        `Fetching ${ids.length} chapter${ids.length === 1 ? '' : 's'} (#${fromCh}–#${fromCh + ids.length - 1})...`,
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to start chapter fetch');
    } finally {
      setStartingBatchFetch(false);
    }
  }

  async function handleExport() {
    try {
      const job = await api.createMakeArtifactsJob(novelId, [selectedFormat], useParaphrased);
      setExportJob(job);
      onNotify(
        `Building ${selectedFormat.toUpperCase()} (${useParaphrased ? 'preferring paraphrased chapters + ' : ''}glossary terms)...`,
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to start export');
    }
  }

  async function handleSaveGlossary(updated: Record<string, string>) {
    setSavingGlossary(true);
    try {
      const saved = await api.updateNovelGlossary(novelId, glossaryLang, updated);
      setGlossary(saved);
      setGlossaryOpen(false);
      onNotify('Glossary saved — reader & future exports updated');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save glossary');
    } finally {
      setSavingGlossary(false);
    }
  }

  if (loading && !novel) {
    return (
      <div className="container muted" style={{ padding: 48, textAlign: 'center' }}>
        Loading novel...
      </div>
    );
  }

  if (error || !novel) {
    return (
      <div className="container stack">
        <button className="btn btn-sm" style={{ width: 'fit-content' }} onClick={onBack}>
          <ArrowLeft size={14} /> Back to Library
        </button>
        <div style={{ color: 'var(--danger)' }}>{error || 'Novel not found'}</div>
      </div>
    );
  }

  const cover = novel.cover_available ? staticUrl(novel.cover_file) : null;
  const termCount = Object.keys(glossary).length;

  return (
    <div className="container stack" style={{ gap: 20 }}>
      <div className="row-between">
        <button className="btn btn-sm" onClick={onBack}>
          <ArrowLeft size={14} /> Library
        </button>
        <div className="row">
          <button className="btn btn-sm" onClick={() => setGlossaryOpen(true)}>
            <Languages size={14} />
            Glossary ({termCount})
          </button>
          <button className="btn btn-sm" onClick={() => void loadAll(offset)}>
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* Novel Header */}
      <div className="card novel-header-card">
        {cover ? (
          <img
            src={cover}
            alt={novel.title}
            className="novel-header-cover"
          />
        ) : (
          <div className="novel-header-cover novel-header-cover-placeholder">
            <Book size={36} className="muted" />
          </div>
        )}

        <div className="stack" style={{ flex: 1, minWidth: 0, gap: 10 }}>
          <h1 style={{ margin: 0, fontSize: 22, lineHeight: 1.25 }}>{novel.title}</h1>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            {novel.authors && <span className="pill">{novel.authors}</span>}
            <span className="pill">{novel.domain}</span>
            <span className="pill">{novel.chapter_count} chapters</span>
            {novel.language && <span className="pill">{novel.language.toUpperCase()}</span>}
          </div>
          {novel.synopsis && (
            <p className="muted" style={{ margin: 0, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
              {novel.synopsis}
            </p>
          )}
          <div className="row" style={{ marginTop: 4 }}>
            {chapters[0] && (
              <button
                className="btn btn-primary"
                onClick={() => onOpenChapter(chapters[0].id)}
              >
                <BookOpen size={15} />
                Read Chapter {chapters[0].serial}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Export Card */}
      <div className="card stack">
        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>Export E-Book</div>
            <div className="muted">
              Exports automatically resolve glossary spans using your saved terms.
            </div>
            <label
              className="row"
              style={{ marginTop: 8, gap: 6, fontSize: 13, cursor: 'pointer', width: 'fit-content' }}
            >
              <input
                type="checkbox"
                checked={useParaphrased}
                onChange={(e) => setUseParaphrased(e.target.checked)}
              />
              <span>Use AI-paraphrased chapters when available</span>
            </label>
          </div>

          <div className="export-controls">
            <select
              className="input"
              style={{ width: 'auto', minWidth: 110 }}
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
            >
              {formats.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt.toUpperCase()}
                </option>
              ))}
            </select>
            <button
              className="btn btn-primary"
              onClick={() => void handleExport()}
              disabled={Boolean(exportJob && !exportJob.is_done)}
            >
              {exportJob && !exportJob.is_done ? (
                <Loader2 size={14} />
              ) : (
                <Download size={14} />
              )}
              {exportJob && !exportJob.is_done ? 'Exporting...' : 'Build Export'}
            </button>
          </div>
        </div>

        {artifacts.length > 0 && (
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            {artifacts.map((art) => {
              const dl = staticUrl(art.output_file);
              if (!dl || !art.is_available) return null;
              return (
                <a
                  key={art.id}
                  href={dl}
                  download={art.file_name}
                  className="btn btn-sm"
                >
                  <Download size={13} />
                  {art.format.toUpperCase()} ({art.file_name})
                </a>
              );
            })}
          </div>
        )}
      </div>

      {/* Chapters List */}
      <div className="card stack">
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>
            Chapters ({chapterTotal})
          </div>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <label className="row muted" style={{ gap: 4, fontSize: 12.5 }}>
              <span>From #</span>
              <input
                className="input"
                type="number"
                min={1}
                max={Math.max(1, chapterTotal)}
                value={fetchFrom}
                onChange={(e) => {
                  const next = Math.max(1, Number(e.target.value) || 1);
                  setFetchFrom(next);
                  if (fetchTo < next) setFetchTo(next);
                }}
                style={{ width: 68, padding: '4px 7px', fontSize: 12.5 }}
              />
            </label>
            <label className="row muted" style={{ gap: 4, fontSize: 12.5 }}>
              <span>To #</span>
              <input
                className="input"
                type="number"
                min={fetchFrom}
                max={Math.max(fetchFrom, chapterTotal)}
                value={fetchTo}
                onChange={(e) =>
                  setFetchTo(Math.max(1, Number(e.target.value) || 1))
                }
                style={{ width: 68, padding: '4px 7px', fontSize: 12.5 }}
              />
            </label>
            <span className="muted" style={{ fontSize: 12 }}>
              ({Math.max(1, fetchTo - fetchFrom + 1)} ch)
            </span>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => void handleFetchRange()}
              disabled={
                startingBatchFetch || Boolean(fetchChaptersJob && !fetchChaptersJob.is_done)
              }
            >
              {startingBatchFetch || (fetchChaptersJob && !fetchChaptersJob.is_done) ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <Download size={13} />
              )}
              {fetchChaptersJob && !fetchChaptersJob.is_done
                ? `Fetching (${fetchChaptersJob.done}/${fetchChaptersJob.total || '?'})`
                : 'Fetch Range'}
            </button>
          </div>
        </div>

        <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
          <span className="muted" style={{ fontSize: 12.5 }}>
            Showing {chapterTotal === 0 ? 0 : offset + 1}–
            {Math.min(offset + PAGE_SIZE, chapterTotal)} of {chapterTotal}
          </span>
          <div className="row">
            <button
              className="btn btn-sm"
              disabled={offset === 0}
              onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
            >
              Previous
            </button>
            <button
              className="btn btn-sm"
              disabled={offset + PAGE_SIZE >= chapterTotal}
              onClick={() => setOffset((o) => o + PAGE_SIZE)}
            >
              Next
            </button>
          </div>
        </div>

        <div className="stack" style={{ gap: 2 }}>
          {chapters.map((ch) => (
            <div
              key={ch.id}
              className="chapter-row"
              onClick={() => onOpenChapter(ch.id)}
            >
              <div className="row" style={{ minWidth: 0 }}>
                <span className="muted" style={{ minWidth: 44, fontSize: 12.5 }}>
                  #{ch.serial}
                </span>
                <span
                  style={{
                    fontWeight: 500,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {ch.title}
                </span>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {ch.has_paraphrased && (
                  <span className="pill" style={{ color: 'var(--accent)' }}>
                    <Sparkles size={11} /> Paraphrased
                  </span>
                )}
                {ch.is_available ? (
                  <span className="pill" style={{ color: 'var(--success)' }}>
                    <CheckCircle2 size={12} /> Ready
                  </span>
                ) : (
                  <span className="pill">Auto-fetch on read</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {glossaryOpen && (
        <GlossaryDrawer
          language={glossaryLang}
          terms={glossary}
          saving={savingGlossary}
          onSave={handleSaveGlossary}
          onClose={() => setGlossaryOpen(false)}
        />
      )}
    </div>
  );
}
