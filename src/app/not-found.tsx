'use client';

import { useApp } from '../state/AppContext';

export default function NotFound() {
  const { navigate } = useApp();
  return (
    <div className="max-w-[720px] mx-auto px-4 md:px-6 py-20 text-center space-y-5">
      <p className="text-xs font-medium text-forest">৪০৪ · পাতা পাওয়া যায়নি</p>
      <h1 className="font-display text-3xl font-bold text-ink">এই পাতাটি খুঁজে পাওয়া যায়নি</h1>
      <p className="text-sm text-ink-muted">
        ঠিকানাটি ভুল হতে পারে অথবা পাতাটি সরানো হয়েছে। হোমপেইজ থেকে আবার শুরু করুন।
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="bg-forest hover:bg-forest-hover text-white px-6 min-h-[48px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          হোমপেইজে ফিরুন
        </button>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="border border-line-strong text-ink bg-ivory-surface hover:bg-forest-soft px-6 min-h-[48px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          সকল পোশাক দেখুন
        </button>
      </div>
    </div>
  );
}
