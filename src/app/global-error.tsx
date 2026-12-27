'use client';

import { useEffect, useMemo } from 'react';
import { AlertTriangle, Home, LogIn, RotateCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const refId = useMemo(
    () => error.digest || `BT-GLB-${Date.now().toString(36).toUpperCase()}`,
    [error.digest],
  );

  useEffect(() => {
    console.error('Global error boundary triggered. Ref:', refId);
  }, [refId]);

  return (
    <html lang="bn">
      <body className="min-h-screen bg-[#f7f9f5] text-[#111111] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-[680px] border border-[#d8dfd8] bg-white rounded-[14px] p-8 md:p-10 text-center space-y-5">
          <AlertTriangle className="w-10 h-10 text-[#b42318] mx-auto" aria-hidden="true" />
          <p className="text-xs font-medium text-[#b42318]">
            গ্লোবাল এরর রিকভারি · Global Error Recovery
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-[#111111]">
            অ্যাপ্লিকেশন লোড করতে সাময়িক সমস্যা হয়েছে
          </h1>
          <p className="text-sm text-[#526057] leading-relaxed max-w-[52ch] mx-auto">
            একটি অপ্রত্যাশিত সার্ভার বা রেন্ডার ত্রুটি ঘটেছে। নিরাপদ পুনরুদ্ধারের জন্য নিচের বাটনে চাপ দিন। (An unexpected error occurred; please retry or return home.)
          </p>
          <p className="text-xs text-[#526057] font-mono tabular-nums">
            Reference ID: {refId}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="bg-[#184936] hover:bg-[#123829] text-white px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>আবার চেষ্টা / Retry</span>
            </button>
            <a
              href="/"
              className="border border-[#c7d1c7] text-[#111111] bg-white hover:bg-[#e7efe6] px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>হোম / Home</span>
            </a>
            <a
              href="/login"
              className="border border-[#184936] text-[#184936] bg-white hover:bg-[#e7efe6] px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>লগইন / Login</span>
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
