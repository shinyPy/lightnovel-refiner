import { useState } from 'react';
import {
  Book,
  BookOpen,
  ChevronDown,
  ChevronUp,
  GitMerge,
  Globe,
  Layers,
  Play,
  Tag,
} from 'lucide-react';
import { staticUrl } from '@/api';
import type { Chapter, MergedChapter, Novel, ReadingProgress } from '@/types';

interface NovelHeaderProps {
  novel: Novel;
  readingProgress?: ReadingProgress | null;
  firstChapter?: Chapter;
  firstMergedChapter?: MergedChapter;
  onOpenChapter: (chapterId: string) => void;
  onOpenMergedChapter?: (mergedId: string) => void;
}

function formatSynopsisText(raw?: string | null): string {
  const trimmed = raw?.trim() || '';
  if (!trimmed) return '';
  if (!/<[a-z][\s\S]*>/i.test(trimmed)) return trimmed;
  const normalized = trimmed
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<\/?(?:p|div|li|h[1-6])[^>]*>/gi, '\n');
  if (typeof document !== 'undefined') {
    const el = document.createElement('div');
    el.innerHTML = normalized;
    return (el.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  }
  return normalized.replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

export function NovelHeader({
  novel,
  readingProgress,
  firstChapter,
  firstMergedChapter,
  onOpenChapter,
  onOpenMergedChapter,
}: NovelHeaderProps) {
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const cover = novel.cover_available ? staticUrl(novel.cover_file) : null;
  const synopsis = formatSynopsisText(novel.synopsis);
  const tags = (novel.tags || []).map((t) => t.trim()).filter(Boolean);
  const isLongSynopsis =
    synopsis.length > 200 || (synopsis.match(/\n/g)?.length ?? 0) >= 2;

  return (
    <section className="card novel-header-card" aria-label="Novel overview">
      <div className="novel-header-cover-wrap">
        {cover ? (
          <img src={cover} alt={novel.title} className="novel-header-cover" />
        ) : (
          <div className="novel-header-cover novel-header-cover-placeholder">
            <Book size={32} className="muted" />
          </div>
        )}
      </div>

      <div className="novel-header-meta">
        <h1 className="novel-header-title">{novel.title}</h1>
        {novel.authors && (
          <div className="novel-header-author muted">{novel.authors}</div>
        )}
        <div className="novel-header-pills">
          <span className="pill">
            <Globe size={11} />
            {novel.domain}
          </span>
          <span className="pill">
            <Layers size={11} />
            {novel.chapter_count.toLocaleString()} ch
          </span>
          {novel.language && (
            <span className="pill">{novel.language.toUpperCase()}</span>
          )}
        </div>
      </div>

      {tags.length > 0 && (
        <div className="novel-header-tags" aria-label="Novel tags">
          {tags.map((tag) => (
            <span key={tag} className="novel-tag-chip">
              <Tag size={10} />
              {tag}
            </span>
          ))}
        </div>
      )}

      {synopsis && (
        <div className="novel-header-synopsis">
          <p
            className={`novel-synopsis-text muted${
              !synopsisExpanded && isLongSynopsis ? ' is-clamped' : ''
            }`}
          >
            {synopsis}
          </p>
          {isLongSynopsis && (
            <button
              type="button"
              className="novel-synopsis-toggle"
              onClick={() => setSynopsisExpanded((v) => !v)}
              aria-expanded={synopsisExpanded}
            >
              {synopsisExpanded ? (
                <>
                  Show less <ChevronUp size={13} />
                </>
              ) : (
                <>
                  Show more <ChevronDown size={13} />
                </>
              )}
            </button>
          )}
        </div>
      )}

      {(readingProgress || firstChapter || firstMergedChapter) && (
        <div className="novel-header-actions">
          {readingProgress && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (readingProgress.is_merged && onOpenMergedChapter) {
                  onOpenMergedChapter(readingProgress.chapter_id);
                } else {
                  onOpenChapter(readingProgress.chapter_id);
                }
              }}
            >
              <Play size={15} />
              <span>
                Continue{' '}
                {readingProgress.chapter_serial != null
                  ? readingProgress.is_merged
                    ? `Merged #${readingProgress.chapter_serial}`
                    : `Chapter ${readingProgress.chapter_serial}`
                  : 'Reading'}
                {readingProgress.scroll_percent > 0.01
                  ? ` (${Math.round(readingProgress.scroll_percent * 100)}%)`
                  : ''}
              </span>
            </button>
          )}
          {firstChapter && (
            <button
              type="button"
              className={`btn${readingProgress ? '' : ' btn-primary'}`}
              onClick={() => onOpenChapter(firstChapter.id)}
            >
              <BookOpen size={15} />
              Read Chapter {firstChapter.serial}
            </button>
          )}
          {firstMergedChapter && onOpenMergedChapter && (
            <button
              type="button"
              className="btn"
              onClick={() => onOpenMergedChapter(firstMergedChapter.id)}
            >
              <GitMerge size={15} />
              Read Merged #{firstMergedChapter.serial}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
