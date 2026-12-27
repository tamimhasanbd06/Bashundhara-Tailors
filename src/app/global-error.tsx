'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Home, LogIn, RotateCw } from 'lucide-react';
import { LuxuryLogoLoader } from '../components/ui/LuxuryLogoLoader';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [retrying, setRetrying] = useState(false);
  const refId = useMemo(
    () => error.digest || `BT-GLB-${Date.now().toString(36).toUpperCase()}`,
    [error.digest],
  );

  useEffect(() => {
    console.error('Global error boundary triggered. Ref:', refId);
  }, [refId]);

  return (
    <html lang="bn">
      <body className="min-h-screen bg-[#f5efe6] text-[#171614] flex items-center justify-center p-4 font-sans">
        {retrying ? (
          <LuxuryLogoLoader
            labelBn="পুনরায় চালু হচ্ছে…"
            labelEn="Restoring Atelier…"
          />
        ) : (
          <div className="w-full max-w-[680px] border border-[#c8b89a]/70 bg-[#faf6f0] rounded-[14px] p-8 md:p-10 text-center space-y-5 shadow-sm">
            <AlertTriangle className="w-10 h-10 text-[#9a3027] mx-auto" aria-hidden="true" />
            <p className="text-xs font-medium text-[#9a3027]">
              গ্লোবাল এরর রিকভারি · Global Error Recovery
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-[#171614]">
              অ্যাপ্লিকেশন লোড করতে সাময়িক সমস্যা হয়েছে
            </h1>
            <p className="text-sm text-[#57534e] leading-relaxed max-w-[52ch] mx-auto">
              একটি অপ্রত্যাশিত সার্ভার বা রেন্ডার ত্রুটি ঘটেছে। নিরাপদ পুনরুদ্ধারের জন্য নিচের বাটনে চাপ দিন। (An unexpected error occurred; please retry or return home.)
            </p>
            <p className="text-xs text-[#57534e] font-mono tabular-nums">
              Reference ID: {refId}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setRetrying(true);
                  reset();
                }}
                className="bg-[#0f3d2e] hover:bg-[#09291f] text-white border border-[#b8924a]/40 px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>আবার চেষ্টা / Retry</span>
              </button>
              <a
                href="/"
                className="border border-[#c8b89a] text-[#171614] bg-[#faf6f0] hover:bg-[#ede3d2] px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors"
              >
                <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>হোম / Home</span>
              </a>
              <a
                href="/login"
                className="border border-[#0f3d2e] text-[#0f3d2e] bg-[#faf6f0] hover:bg-[#0f3d2e] hover:text-white px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>লগইন / Login</span>
              </a>
            </div>
          </div>
        )}
      </body>
    </html>
  );
}
