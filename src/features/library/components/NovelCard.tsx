import { Link } from 'react-router-dom';
import { Book, ChevronRight, Globe, Layers, Play } from 'lucide-react';
import { staticUrl } from '@/api';
import { ROUTES } from '@/routes';
import type { Novel, ReadingProgress } from '@/types';
import type { LibraryViewMode } from '../library.types';

interface NovelCardProps {
  novel: Novel;
  viewMode: LibraryViewMode;
  progress?: ReadingProgress;
}

function formatRelativeUpdated(updatedAt?: number | null): string | null {
  if (!updatedAt || !Number.isFinite(updatedAt)) return null;
  const ms = updatedAt > 1e12 ? updatedAt : updatedAt * 1000;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 30) return `${Math.floor(diffSec / 86400)}d ago`;
  if (diffSec < 86400 * 365) return `${Math.floor(diffSec / (86400 * 30))}mo ago`;
  return `${Math.floor(diffSec / (86400 * 365))}y ago`;
}

function formatContinueLabel(progress: ReadingProgress): string {
  const pct = Math.round(
    Math.min(100, Math.max(0, progress.scroll_percent * 100)),
  );
  const ch =
    progress.chapter_serial != null
      ? progress.is_merged
        ? `M#${progress.chapter_serial}`
        : `Ch. ${progress.chapter_serial}`
      : progress.is_merged
        ? 'Merged'
        : 'Continue';
  return pct > 0 ? `${ch} · ${pct}%` : ch;
}

export function NovelCard({ novel, viewMode, progress }: NovelCardProps) {
  const cover = novel.cover_available ? staticUrl(novel.cover_file) : null;
  const updatedLabel = formatRelativeUpdated(novel.updated_at);
  const href = ROUTES.novel(novel.id);
  const continueHref = progress
    ? progress.is_merged
      ? ROUTES.mergedChapter(progress.chapter_id)
      : ROUTES.chapter(progress.chapter_id)
    : null;
  const continuePct = progress
    ? Math.round(Math.min(100, Math.max(0, progress.scroll_percent * 100)))
    : 0;

  if (viewMode === 'list') {
    return (
      <div className="library-list-card">
        <Link to={href} className="library-list-main">
          <div className="library-list-thumb-wrap">
            {cover ? (
              <img
                className="library-list-thumb"
                src={cover}
                alt={novel.title}
                loading="lazy"
              />
            ) : (
              <div className="library-list-thumb novel-cover-placeholder">
                <Book size={20} />
              </div>
            )}
          </div>

          <div className="library-list-body">
            <div className="library-list-title">{novel.title}</div>
            {novel.authors && (
              <div className="novel-card-author muted">{novel.authors}</div>
            )}
            {novel.synopsis && (
              <p className="library-list-synopsis muted">{novel.synopsis.trim()}</p>
            )}
            <div className="library-list-meta">
              <span className="pill novel-domain-pill">
                <Globe size={11} />
                <span className="novel-domain-text">{novel.domain}</span>
              </span>
              <span className="pill">
                <Layers size={11} />
                {novel.chapter_count.toLocaleString()} ch
              </span>
              {novel.language && (
                <span className="pill">{novel.language.toUpperCase()}</span>
              )}
              {updatedLabel && (
                <span className="muted novel-updated-label">{updatedLabel}</span>
              )}
            </div>
          </div>
        </Link>

        {progress && continueHref ? (
          <Link
            to={continueHref}
            className="btn btn-primary btn-xs library-list-continue-btn"
            title={`Continue reading ${novel.title}`}
          >
            <Play size={11} />
            <span>{formatContinueLabel(progress)}</span>
          </Link>
        ) : (
          <ChevronRight
            size={16}
            className="library-list-chevron hide-mobile"
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  return (
    <div className="novel-card">
      <Link to={href} className="novel-card-main">
        <div className="novel-cover-wrap">
          {cover ? (
            <img
              className="novel-cover"
              src={cover}
              alt={novel.title}
              loading="lazy"
            />
          ) : (
            <div className="novel-cover novel-cover-placeholder">
              <Book size={32} />
            </div>
          )}
          {novel.language && (
            <span className="novel-cover-badge novel-cover-badge-lang">
              {novel.language.toUpperCase()}
            </span>
          )}
          <span className="novel-cover-badge novel-cover-badge-ch">
            {novel.chapter_count.toLocaleString()} ch
          </span>
          {progress && (
            <div className="novel-cover-progress-track" aria-hidden="true">
              <div
                className="novel-cover-progress-fill"
                style={{ width: `${Math.max(5, continuePct)}%` }}
              />
            </div>
          )}
        </div>

        <div className="novel-card-body">
          <div className="novel-card-title">{novel.title}</div>
          {novel.authors && (
            <div className="novel-card-author muted">{novel.authors}</div>
          )}
          <div className="novel-card-footer">
            <span className="pill novel-domain-pill" title={novel.domain}>
              <span className="novel-domain-text">{novel.domain}</span>
            </span>
            {updatedLabel && (
              <span className="muted novel-updated-label">{updatedLabel}</span>
            )}
          </div>
        </div>
      </Link>

      {progress && continueHref && (
        <div className="novel-card-continue-bar">
          <Link
            to={continueHref}
            className="btn btn-primary btn-xs novel-card-continue-btn"
            title={`Continue reading ${novel.title}`}
          >
            <Play size={11} />
            <span>Continue · {formatContinueLabel(progress)}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
