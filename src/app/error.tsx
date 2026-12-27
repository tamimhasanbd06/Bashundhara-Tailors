'use client';

import { useEffect, useMemo, useState } from 'react';
import { GlobalErrorView } from '../components/errors/GlobalErrorView';
import { LuxuryLogoLoader } from '../components/ui/LuxuryLogoLoader';

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [retrying, setRetrying] = useState(false);
  const refId = useMemo(
    () => error.digest || `BT-ERR-${Date.now().toString(36).toUpperCase()}`,
    [error.digest],
  );

  useEffect(() => {
    // Log only the non-sensitive reference ID in browser console.
    console.error('Route error boundary triggered. Ref:', refId);
  }, [refId]);

  if (retrying) {
    return (
      <LuxuryLogoLoader
        fullScreen
        labelBn="পুনরায় লোড হচ্ছে…"
        labelEn="Reconnecting Atelier…"
      />
    );
  }

  return (
    <GlobalErrorView
      kind="500"
      digest={refId}
      onRetry={() => {
        setRetrying(true);
        reset();
      }}
    />
  );
}
