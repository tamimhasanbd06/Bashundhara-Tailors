'use client';

import { useEffect, useMemo } from 'react';
import { GlobalErrorView } from '../components/errors/GlobalErrorView';

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const refId = useMemo(
    () => error.digest || `BT-ERR-${Date.now().toString(36).toUpperCase()}`,
    [error.digest],
  );

  useEffect(() => {
    // Log only the non-sensitive reference ID in browser console.
    console.error('Route error boundary triggered. Ref:', refId);
  }, [refId]);

  return <GlobalErrorView kind="500" digest={refId} onRetry={() => reset()} />;
}
