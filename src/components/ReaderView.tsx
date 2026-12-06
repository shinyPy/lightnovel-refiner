import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  Eye,
  EyeOff,
  Globe,
  Languages,
  Loader2,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings,
  SlidersHorizontal,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { ApiError, api } from '../api';
import type {
  ChapterVersion,
  GlossaryTermOptionsResponse,
  Job,
  ReadChapterResponse,
  ReaderTheme,
} from '../types';
import { GlossaryDrawer } from './GlossaryDrawer';

interface Props {
  chapterId: string;
  theme: ReaderTheme;
  onChangeTheme: (theme: ReaderTheme) => void;
  onBackToNovel: (novelId: string) => void;
  onNavigateChapter: (chapterId: string) => void;
  onOpenAiSettings: () => void;
  onNotify: (msg: string) => void;
}

interface ActiveTermPopover {
  rawTerm: string;
  currentValue: string;
  x: number;
  y: number;
  isNewCustom?: boolean;
}

export function ReaderView({
  chapterId,
  theme,
  onChangeTheme,
  onBackToNovel,
  onNavigateChapter,
  onOpenAiSettings,
  onNotify,
}: Props) {
  const [data, setData] = useState<ReadChapterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preferredVersion, setPreferredVersion] = useState<ChapterVersion>('paraphrased');
  const [paraphraseJob, setParaphraseJob] = useState<Job | null>(null);
  const [startingParaphrase, setStartingParaphrase] = useState(false);
  const [refetchJob, setRefetchJob] = useState<Job | null>(null);
  const [startingRefetch, setStartingRefetch] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [fontSize, setFontSize] = useState<number>(() => {
    const saved = Number(localStorage.getItem('lncrawl_ui_font_size'));
    return saved >= 14 && saved <= 28 ? saved : 19;
  });
  const [showHighlights, setShowHighlights] = useState(true);
  const [glossary, setGlossary] = useState<Record<string, string>>({});
  const [popover, setPopover] = useState<ActiveTermPopover | null>(null);
  const [draftTerm, setDraftTerm] = useState('');
  const [savingTerm, setSavingTerm] = useState(false);
  const [editingCustomTerm, setEditingCustomTerm] = useState(false);
  const [termOptions, setTermOptions] = useState<GlossaryTermOptionsResponse | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const optionsCacheRef = useRef<Record<string, GlossaryTermOptionsResponse>>({});
  const justSelectedRef = useRef(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const proseRef = useRef<HTMLDivElement>(null);

  const glossaryLang = data?.novel.language || 'en';
  const activeVersion: ChapterVersion = data?.is_paraphrased ? 'paraphrased' : 'original';
  const isParaphrasing = Boolean(
    startingParaphrase || (paraphraseJob && !paraphraseJob.is_done),
  );
  const isRefetching = Boolean(
    startingRefetch || (refetchJob && !refetchJob.is_done),
  );

  async function loadChapter(versionOverride?: ChapterVersion) {
    const requestedVersion = versionOverride ?? preferredVersion;
    setLoading(true);
    setError(null);
    setPopover(null);
    try {
      const res = await api.readChapter(chapterId, true, requestedVersion);
      setData(res);
      setParaphraseJob(res.paraphrase_job ?? null);
      if (res.novel.id) {
        const gl = await api.getNovelGlossaries(res.novel.id);
        const langKey = res.novel.language || 'en';
        setGlossary(gl[langKey] || Object.values(gl)[0] || {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load chapter');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setParaphraseJob(null);
    setRefetchJob(null);
    setMobileToolsOpen(false);
    void loadChapter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId]);

  // Poll active refetch background job
  useEffect(() => {
    if (!refetchJob || refetchJob.is_done) return;
    const jobId = refetchJob.id;
    const interval = setInterval(async () => {
      try {
        const updated = await api.getJob(jobId);
        setRefetchJob(updated);
        if (updated.is_done) {
          clearInterval(interval);
          if (updated.error) {
            onNotify(`Refetch failed: ${updated.error}`);
          } else {
            setPreferredVersion('original');
            const refreshed = await api.readChapter(chapterId, false, 'original');
            setData(refreshed);
            setRefetchJob(null);
            if (refreshed.novel.id) {
              const gl = await api.getNovelGlossaries(refreshed.novel.id);
              const langKey = refreshed.novel.language || 'en';
              setGlossary(gl[langKey] || Object.values(gl)[0] || {});
            }
            onNotify('Chapter refetched from source!');
          }
        }
      } catch {
        clearInterval(interval);
      }
    }, 1500);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refetchJob?.id, refetchJob?.is_done, chapterId]);

  // Poll active paraphrase background job
  useEffect(() => {
    if (!paraphraseJob || paraphraseJob.is_done) return;
    const jobId = paraphraseJob.id;
    const interval = setInterval(async () => {
      try {
        const updated = await api.getJob(jobId);
        setParaphraseJob(updated);
        if (updated.is_done) {
          clearInterval(interval);
          if (updated.error) {
            onNotify(`Paraphrase failed: ${updated.error}`);
          } else {
            setPreferredVersion('paraphrased');
            const refreshed = await api.readChapter(chapterId, false, 'paraphrased');
            setData(refreshed);
            setParaphraseJob(null);
            onNotify('Chapter paraphrased and glossary links preserved!');
          }
        }
      } catch {
        clearInterval(interval);
      }
    }, 1500);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paraphraseJob?.id, paraphraseJob?.is_done, chapterId]);

  async function handleSwitchVersion(nextVersion: ChapterVersion) {
    if (!data || nextVersion === activeVersion) return;
    if (nextVersion === 'paraphrased' && !data.has_paraphrased) return;
    setPreferredVersion(nextVersion);
    setPopover(null);
    try {
      const refreshed = await api.readChapter(chapterId, false, nextVersion);
      setData(refreshed);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to switch version');
    }
  }

  async function handleRefetch() {
    if (isRefetching) return;
    setStartingRefetch(true);
    setError(null);
    try {
      const job = await api.fetchChapter(chapterId, true);
      setRefetchJob(job);
      onNotify('Refetching chapter from source...');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to start refetch');
    } finally {
      setStartingRefetch(false);
    }
  }

  async function handleParaphrase(force: boolean) {
    if (!data?.content || isParaphrasing) return;
    setStartingParaphrase(true);
    try {
      const job = await api.paraphraseChapter(chapterId, force);
      setParaphraseJob(job);
      onNotify(
        force
          ? 'Regenerating paraphrased chapter in background...'
          : 'Paraphrasing chapter in background...',
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && /API key/i.test(err.message)) {
        onNotify('Configure your LLM API key in AI Editor Settings first');
        onOpenAiSettings();
      } else {
        onNotify(err instanceof Error ? err.message : 'Failed to start paraphrasing');
      }
    } finally {
      setStartingParaphrase(false);
    }
  }

  // Poll if the server kicked off an auto-fetch job for an uncached chapter
  useEffect(() => {
    if (!data?.job || data.job.is_done || data.content) return;
    const jobId = data.job.id;
    const interval = setInterval(async () => {
      try {
        const job = await api.getJob(jobId);
        if (job.is_done) {
          clearInterval(interval);
          if (job.error) {
            setError(`Fetch failed: ${job.error}`);
          } else {
            void loadChapter();
          }
        }
      } catch {
        clearInterval(interval);
      }
    }, 1500);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.job?.id, data?.content]);

  function updateFontSize(delta: number) {
    setFontSize((prev) => {
      const next = Math.min(28, Math.max(14, prev + delta));
      localStorage.setItem('lncrawl_ui_font_size', String(next));
      return next;
    });
  }

  function handleProseClick(e: MouseEvent<HTMLDivElement>) {
    // Ignore the trailing click event that fires right after a drag-selection mouseup
    if (justSelectedRef.current) {
      justSelectedRef.current = false;
      return;
    }
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 0) {
      return;
    }

    const target = e.target as HTMLElement | null;
    const span = target?.closest('span[data-glossary-term]') as HTMLElement | null;
    if (!span) {
      setPopover(null);
      return;
    }
    const rawTerm = span.getAttribute('data-glossary-term') || '';
    const currentValue = span.textContent || glossary[rawTerm] || '';
    const rect = span.getBoundingClientRect();
    const x = Math.min(window.innerWidth - 372, Math.max(12, rect.left));
    const y = Math.min(window.innerHeight - 250, rect.bottom + 8);
    setPopover({ rawTerm, currentValue, x, y, isNewCustom: false });
    setDraftTerm(glossary[rawTerm] || currentValue);
    setEditingCustomTerm(false);

    if (!data?.novel.id || !rawTerm) return;
    const cacheKey = `${data.novel.id}:${glossaryLang}:${rawTerm}`;
    const cached = optionsCacheRef.current[cacheKey];
    if (cached) {
      setTermOptions(cached);
      setLoadingOptions(false);
      if (cached.options.length === 0) {
        setEditingCustomTerm(true);
      }
      return;
    }

    setTermOptions(null);
    setLoadingOptions(true);
    api
      .getGlossaryTermOptions(data.novel.id, rawTerm, glossaryLang)
      .then((res) => {
        optionsCacheRef.current[cacheKey] = res;
        setTermOptions(res);
        if (res.options.length === 0) {
          setEditingCustomTerm(true);
        }
      })
      .catch(() => {
        setEditingCustomTerm(true);
      })
      .finally(() => setLoadingOptions(false));
  }

  function handleProseSelection() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const selected = sel.toString().trim();
    if (!selected || selected.length > 80 || /[\r\n]/.test(selected)) return;

    const range = sel.getRangeAt(0);
    if (!proseRef.current || !proseRef.current.contains(range.commonAncestorContainer)) {
      return;
    }

    // If selection is completely inside an existing glossary span, open that term instead
    const ancestorEl =
      range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? (range.commonAncestorContainer as HTMLElement)
        : range.commonAncestorContainer.parentElement;
    const existingSpan = ancestorEl?.closest('span[data-glossary-term]') as HTMLElement | null;
    if (existingSpan && existingSpan.textContent?.trim() === selected) {
      const rawTerm = existingSpan.getAttribute('data-glossary-term') || selected;
      const rect = existingSpan.getBoundingClientRect();
      const x = Math.min(window.innerWidth - 372, Math.max(12, rect.left));
      const y = Math.min(window.innerHeight - 250, rect.bottom + 8);
      setPopover({ rawTerm, currentValue: selected, x, y, isNewCustom: false });
      setDraftTerm(glossary[rawTerm] || selected);
      setEditingCustomTerm(true);
      return;
    }

    const rect = range.getBoundingClientRect();
    const x = Math.min(window.innerWidth - 372, Math.max(12, rect.left));
    const y = Math.min(window.innerHeight - 220, rect.bottom + 8);
    justSelectedRef.current = true;
    setTimeout(() => {
      justSelectedRef.current = false;
    }, 250);
    setTermOptions(null);
    setLoadingOptions(false);
    setPopover({
      rawTerm: selected,
      currentValue: selected,
      x,
      y,
      isNewCustom: true,
    });
    setDraftTerm(glossary[selected] || '');
    setEditingCustomTerm(true);
  }

  async function saveSingleTerm(valueOverride?: string) {
    if (!popover || !data) return;
    const nextValue = (valueOverride ?? draftTerm).trim();
    if (!nextValue) return;
    setSavingTerm(true);
    try {
      const updated = { ...glossary, [popover.rawTerm]: nextValue };
      const saved = await api.updateNovelGlossary(
        data.novel.id,
        glossaryLang,
        updated,
      );
      setGlossary(saved);
      setPopover(null);
      window.getSelection()?.removeAllRanges();
      // Re-read chapter so every occurrence on the page updates from the backend
      const refreshed = await api.readChapter(chapterId, false, activeVersion);
      setData(refreshed);
      onNotify(`Replaced "${popover.rawTerm}" → "${nextValue}" across novel`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save term');
    } finally {
      setSavingTerm(false);
    }
  }

  async function saveAllGlossary(updated: Record<string, string>) {
    if (!data) return;
    setSavingTerm(true);
    try {
      const saved = await api.updateNovelGlossary(
        data.novel.id,
        glossaryLang,
        updated,
      );
      setGlossary(saved);
      setDrawerOpen(false);
      const refreshed = await api.readChapter(chapterId, false, activeVersion);
      setData(refreshed);
      onNotify('Glossary saved and chapter refreshed');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save glossary');
    } finally {
      setSavingTerm(false);
    }
  }

  return (
    <div>
      {/* Reader Sub-toolbar */}
      <div className="reader-toolbar">
        <div className="reader-toolbar-main">
          <div className="row" style={{ minWidth: 0, flex: '0 1 auto' }}>
            {data && (
              <button
                className="btn btn-sm"
                onClick={() => onBackToNovel(data.novel.id)}
              >
                <ArrowLeft size={14} />
                <span className="reader-novel-title">{data.novel.title}</span>
              </button>
            )}
          </div>

          <div className="row reader-primary-actions">
            {/* Original / Paraphrased Toggle */}
            <div className="segmented" role="group" aria-label="Chapter version">
              <button
                type="button"
                className={activeVersion === 'original' ? 'active' : ''}
                onClick={() => void handleSwitchVersion('original')}
              >
                Original
              </button>
              <button
                type="button"
                className={activeVersion === 'paraphrased' ? 'active' : ''}
                disabled={!data?.has_paraphrased}
                onClick={() => void handleSwitchVersion('paraphrased')}
                title={
                  data?.has_paraphrased
                    ? 'View AI-paraphrased prose'
                    : 'Paraphrase this chapter first'
                }
              >
                Paraphrased
              </button>
            </div>

            <button
              className="btn btn-sm btn-primary"
              onClick={() => void handleParaphrase(Boolean(data?.has_paraphrased))}
              disabled={!data?.content || isParaphrasing || isRefetching}
              title={
                data?.has_paraphrased
                  ? 'Regenerate paraphrased prose with current AI settings & glossary'
                  : 'Paraphrase this chapter into smooth light novel prose'
              }
            >
              {isParaphrasing ? (
                <Loader2 size={13} className="spin" />
              ) : data?.has_paraphrased ? (
                <RefreshCw size={13} />
              ) : (
                <Sparkles size={13} />
              )}
              <span className="btn-label-sm">
                {isParaphrasing
                  ? 'Paraphrasing...'
                  : data?.has_paraphrased
                    ? 'Regenerate'
                    : 'Paraphrase'}
              </span>
            </button>

            <button
              className={`btn btn-sm reader-mobile-toggle ${mobileToolsOpen ? 'btn-primary' : ''}`}
              onClick={() => setMobileToolsOpen((open) => !open)}
              aria-label="Toggle reader tools"
              aria-expanded={mobileToolsOpen}
            >
              <SlidersHorizontal size={14} />
              <span>Tools</span>
            </button>
          </div>
        </div>

        <div className={`reader-toolbar-secondary ${mobileToolsOpen ? 'is-open' : ''}`}>
          <button
            className="btn btn-sm"
            onClick={() => void handleRefetch()}
            disabled={isRefetching}
            title="Re-download original chapter from source"
          >
            {isRefetching ? (
              <Loader2 size={13} className="spin" />
            ) : (
              <DownloadCloud size={13} />
            )}
            {isRefetching ? 'Refetching...' : 'Refetch'}
          </button>

          <button
            className="btn btn-sm"
            onClick={onOpenAiSettings}
            title="AI Editor Settings"
          >
            <Settings size={13} />
            <span className="show-mobile-inline">AI Settings</span>
          </button>

          <button
            className="btn btn-sm"
            onClick={() => setShowHighlights((s) => !s)}
            title="Toggle glossary term highlights"
          >
            {showHighlights ? <Eye size={13} /> : <EyeOff size={13} />}
            Terms
          </button>

          <button
            className="btn btn-sm"
            onClick={() => setDrawerOpen(true)}
            title="Open full glossary"
          >
            <Languages size={13} />
            Glossary ({Object.keys(glossary).length})
          </button>

          <div className="row" style={{ gap: 2 }}>
            <button
              className="btn btn-sm"
              onClick={() => updateFontSize(-1)}
              aria-label="Decrease font size"
            >
              <Minus size={13} />
            </button>
            <span className="muted" style={{ fontSize: 12, padding: '0 4px' }}>
              {fontSize}px
            </span>
            <button
              className="btn btn-sm"
              onClick={() => updateFontSize(1)}
              aria-label="Increase font size"
            >
              <Plus size={13} />
            </button>
          </div>

          <div className="row" style={{ gap: 4 }}>
            {(['light', 'sepia', 'dark'] as ReaderTheme[]).map((t) => (
              <button
                key={t}
                className={`btn btn-sm ${theme === t ? 'btn-primary' : ''}`}
                onClick={() => onChangeTheme(t)}
              >
                {t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <article className="reader-layout">
        {loading && !data ? (
          <div className="muted" style={{ padding: 60, textAlign: 'center' }}>
            Loading chapter...
          </div>
        ) : error ? (
          <div className="card stack" style={{ alignItems: 'flex-start' }}>
            <div style={{ color: 'var(--danger)' }}>{error}</div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => void handleRefetch()}
              disabled={isRefetching}
            >
              {isRefetching ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <DownloadCloud size={13} />
              )}
              {isRefetching ? 'Refetching...' : 'Refetch Chapter'}
            </button>
          </div>
        ) : data ? (
          <>
            <header className="reader-header">
              <div className="muted" style={{ marginBottom: 6 }}>
                Chapter {data.chapter.serial}
                {data.word_count ? ` · ${data.word_count.toLocaleString()} words` : ''}
                {data.is_paraphrased ? ' · AI Paraphrased' : ''}
              </div>
              <h1 className="reader-title">{data.chapter.title}</h1>
            </header>

            {!data.content ? (
              <div className="card stack" style={{ padding: 28, alignItems: 'center' }}>
                <div className="row">
                  <Loader2 size={18} className="spin" />
                  <span>
                    {isRefetching
                      ? 'Refetching chapter from source...'
                      : 'Fetching chapter from source...'}
                  </span>
                </div>
                {!isRefetching && (
                  <button
                    className="btn btn-sm"
                    onClick={() => void handleRefetch()}
                  >
                    <DownloadCloud size={13} />
                    Force Refetch
                  </button>
                )}
              </div>
            ) : (
              <div
                ref={proseRef}
                className={`reader-prose ${showHighlights ? '' : 'hide-highlights'}`}
                style={{ fontSize }}
                onClick={handleProseClick}
                onMouseUp={handleProseSelection}
                onTouchEnd={() => setTimeout(handleProseSelection, 80)}
                dangerouslySetInnerHTML={{ __html: data.content }}
              />
            )}

            <nav className="reader-nav">
              <button
                className="btn"
                disabled={!data.previous_id}
                onClick={() => data.previous_id && onNavigateChapter(data.previous_id)}
              >
                <ChevronLeft size={15} />
                Previous
              </button>
              <button
                className="btn btn-primary"
                disabled={!data.next_id}
                onClick={() => data.next_id && onNavigateChapter(data.next_id)}
              >
                Next
                <ChevronRight size={15} />
              </button>
            </nav>
          </>
        ) : null}
      </article>

      {/* Inline Click-to-Edit Term Popover (WTR-Lab style vote picker + custom edit) */}
      {popover && (
        <div
          className="term-popover stack"
          style={{ left: popover.x, top: popover.y, gap: 10 }}
        >
          <div className="row-between">
            <div className="row" style={{ gap: 6, minWidth: 0 }}>
              <span className="muted" style={{ fontSize: 12.5 }}>
                {popover.isNewCustom ? 'Replace all' : 'From'}
              </span>
              <span style={{ fontWeight: 700, fontSize: 14.5 }}>{popover.rawTerm}</span>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setPopover(null)}
              aria-label="Close"
            >
              <X size={14} />
            </button>
          </div>

          {!popover.isNewCustom && (loadingOptions ? (
            <div className="row muted" style={{ fontSize: 12.5, padding: '6px 0' }}>
              <Loader2 size={13} className="spin" />
              <span>Loading community votes...</span>
            </div>
          ) : (
            (() => {
              const activeVal = glossary[popover.rawTerm] || popover.currentValue;
              const voted = termOptions?.options || [];
              const defaultVal = termOptions?.default_term || null;
              const showDefaultPill =
                defaultVal && !voted.some((opt) => opt.to === defaultVal);

              if (voted.length === 0 && !showDefaultPill) return null;

              return (
                <div className="stack" style={{ gap: 6 }}>
                  <div className="muted" style={{ fontSize: 12 }}>
                    To (click to apply):
                  </div>
                  <div className="term-options-list">
                    {voted.map((opt) => {
                      const isSelected = activeVal === opt.to;
                      return (
                        <button
                          key={opt.to}
                          type="button"
                          className={`term-vote-pill ${isSelected ? 'active' : ''}`}
                          disabled={savingTerm}
                          onClick={() => void saveSingleTerm(opt.to)}
                          title={`${opt.userCount} reader vote(s)`}
                        >
                          <span className="term-vote-count">
                            <UserIcon size={11} />
                            {opt.userCount}
                          </span>
                          <span className="term-vote-label">{opt.to}</span>
                        </button>
                      );
                    })}

                    {showDefaultPill && (
                      <button
                        type="button"
                        className={`term-vote-pill ${activeVal === defaultVal ? 'active' : ''}`}
                        disabled={savingTerm}
                        onClick={() => void saveSingleTerm(defaultVal)}
                        title="Original default translation"
                      >
                        <span className="term-vote-count">
                          <Globe size={11} />
                        </span>
                        <span className="term-vote-label">{defaultVal}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()
          ))}

          {editingCustomTerm ? (
            <>
              <input
                className="input"
                value={draftTerm}
                onChange={(e) => setDraftTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void saveSingleTerm();
                  if (e.key === 'Escape') setPopover(null);
                }}
                placeholder={
                  popover.isNewCustom
                    ? `Replace "${popover.rawTerm}" with...`
                    : 'Enter custom translation...'
                }
                autoFocus
              />

              <div className="row-between">
                <span className="muted" style={{ fontSize: 11.5 }}>
                  Updates all chapters & exports
                </span>
                <button
                  className="btn btn-primary btn-sm"
                  disabled={savingTerm || !draftTerm.trim()}
                  onClick={() => void saveSingleTerm()}
                >
                  <Save size={13} />
                  {savingTerm ? 'Saving...' : popover.isNewCustom ? 'Replace All' : 'Apply'}
                </button>
              </div>
            </>
          ) : (
            <div className="row-between" style={{ paddingTop: 2 }}>
              <span className="muted" style={{ fontSize: 11.5 }}>
                Updates reader & exports
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setEditingCustomTerm(true)}
              >
                <Pencil size={12} />
                Edit
              </button>
            </div>
          )}
        </div>
      )}

      {drawerOpen && data && (
        <GlossaryDrawer
          language={glossaryLang}
          terms={glossary}
          saving={savingTerm}
          onSave={saveAllGlossary}
          onClose={() => setDrawerOpen(false)}
        />
      )}
    </div>
  );
}
