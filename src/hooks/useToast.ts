import { useCallback, useState } from 'react';

export function useToast(durationMs = 3200) {
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback(
    (msg: string) => {
      setToast(msg);
      setTimeout(() => {
        setToast((prev) => (prev === msg ? null : prev));
      }, durationMs);
    },
    [durationMs],
  );

  return { toast, notify };
}
