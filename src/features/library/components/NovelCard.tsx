import { Link } from 'react-router-dom';
import { Book, ChevronRight, Globe, Layers } from 'lucide-react';
import { staticUrl } from '@/api';
import { ROUTES } from '@/routes';
import type { Novel } from '@/types';
import type { LibraryViewMode } from '../library.types';

interface NovelCardProps {
  novel: Novel;
  viewMode: LibraryViewMode;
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

export function NovelCard({ novel, viewMode }: NovelCardProps) {
  const cover = novel.cover_available ? staticUrl(novel.cover_file) : null;
  const updatedLabel = formatRelativeUpdated(novel.updated_at);
  const href = ROUTES.novel(novel.id);

  if (viewMode === 'list') {
    return (
      <Link to={href} className="library-list-card">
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

        <ChevronRight size={16} className="library-list-chevron hide-mobile" aria-hidden="true" />
      </Link>
    );
  }

  return (
    <Link to={href} className="novel-card">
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
  );
}
