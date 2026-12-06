interface ErrorBannerProps {
  message: string;
}

export function ErrorBanner({ message }: ErrorBannerProps) {
  return (
    <div
      style={{
        padding: '10px 12px',
        borderRadius: 8,
        background: 'rgba(220, 38, 38, 0.1)',
        color: 'var(--danger)',
        fontSize: 13,
      }}
    >
      {message}
    </div>
  );
}
