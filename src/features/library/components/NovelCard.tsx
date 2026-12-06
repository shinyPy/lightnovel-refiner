import { Book } from 'lucide-react';
import { staticUrl } from '@/api';
import type { Novel } from '@/types';

interface NovelCardProps {
  novel: Novel;
  onSelect: (novelId: string) => void;
}

export function NovelCard({ novel, onSelect }: NovelCardProps) {
  const cover = novel.cover_available ? staticUrl(novel.cover_file) : null;

  return (
    <div className="novel-card" onClick={() => onSelect(novel.id)}>
      {cover ? (
        <img
          className="novel-cover"
          src={cover}
          alt={novel.title}
          loading="lazy"
        />
      ) : (
        <div className="novel-cover">
          <Book size={36} />
        </div>
      )}
      <div className="novel-card-body">
        <div className="novel-card-title">{novel.title}</div>
        {novel.authors && (
          <div className="muted" style={{ fontSize: 12.5 }}>
            {novel.authors}
          </div>
        )}
        <div className="row-between" style={{ marginTop: 6 }}>
          <span className="pill">{novel.domain}</span>
          <span className="muted" style={{ fontSize: 12 }}>
            {novel.chapter_count} ch
          </span>
        </div>
      </div>
    </div>
  );
}
