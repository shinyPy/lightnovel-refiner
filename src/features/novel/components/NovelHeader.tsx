import { Book, BookOpen } from 'lucide-react';
import { staticUrl } from '@/api';
import type { Chapter, Novel } from '@/types';

interface NovelHeaderProps {
  novel: Novel;
  firstChapter?: Chapter;
  onOpenChapter: (chapterId: string) => void;
}

export function NovelHeader({
  novel,
  firstChapter,
  onOpenChapter,
}: NovelHeaderProps) {
  const cover = novel.cover_available ? staticUrl(novel.cover_file) : null;

  return (
    <div className="card novel-header-card">
      {cover ? (
        <img src={cover} alt={novel.title} className="novel-header-cover" />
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
          {firstChapter && (
            <button
              className="btn btn-primary"
              onClick={() => onOpenChapter(firstChapter.id)}
            >
              <BookOpen size={15} />
              Read Chapter {firstChapter.serial}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
