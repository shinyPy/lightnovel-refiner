import { Link } from 'react-router-dom';
import { ArrowLeft, BookX } from 'lucide-react';
import { ROUTES } from '@/routes';

export default function NotFoundPage() {
  return (
    <div className="container" style={{ paddingTop: 64 }}>
      <div
        className="card stack"
        style={{ maxWidth: 460, margin: '0 auto', alignItems: 'center', textAlign: 'center', padding: 32 }}
      >
        <div className="brand-badge" style={{ width: 44, height: 44, borderRadius: 12 }}>
          <BookX size={22} />
        </div>
        <h1 style={{ margin: 0, fontSize: 22 }}>Page Not Found</h1>
        <p className="muted" style={{ margin: 0 }}>
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link to={ROUTES.library()} className="btn btn-primary" style={{ marginTop: 8 }}>
          <ArrowLeft size={15} />
          Back to Library
        </Link>
      </div>
    </div>
  );
}
