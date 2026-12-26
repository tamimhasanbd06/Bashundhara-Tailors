'use client';

import { useEffect } from 'react';
import { GlobalErrorView } from '../components/errors/GlobalErrorView';

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Route error boundary:', error);
  }, [error]);

  return <GlobalErrorView kind="500" digest={error.digest} onRetry={() => reset()} />;
}
