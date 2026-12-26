'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_SLIDER_ITEMS } from './homeHelpers';

const AUTO_SLIDE_MS = 5000;

/**
 * left static text, 5s image slider — প্রিমিয়াম আইভরি-স্যান্ড (#ECE1CB) ইউনিফাইড হিরো ব্যানার।
 * - বাম পাশের কন্টেন্ট (children) সম্পূর্ণ স্থির থাকে; স্লাইড বদলালে নড়ে না বা ফ্লিকার করে না।
 * - প্রতি ৫ সেকেন্ডে (`5000ms`) অটো-স্লাইড (`clearInterval` ক্লিনআপসহ), hover ও focus-এ পজ হয়।
 * - ডানে/বামে ট্রান্সলুসেন্ট অ্যারো (হোভারে স্পষ্ট দৃশ্যমান) ও নিচে স্লিম ডট ইন্ডিকেটর।
 * - `prefers-reduced-motion: reduce`-এ অটো-স্লাইড ও ট্রানজিশন বন্ধ থাকে।
 */
export const HeroProductSlider = memo(function HeroProductSlider({
  children,
}: {
  children: React.ReactNode;
}) {
  const slides = HERO_SLIDER_ITEMS;
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (paused || reducedMotion || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    }
  };

  const currentSlide = slides[activeIndex] ?? slides[0];

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="হোমপেজ ব্যানার স্লাইডার (প্রতি ৫ সেকেন্ডে পরিবর্তনশীল)"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="group relative w-full bg-[#ECE1CB] border-b border-line overflow-x-clip focus-visible:outline-3 focus-visible:outline-offset-[-3px]"
    >
      {/* ডেস্কটপ ও ট্যাবলেট (md+): পূর্ণ-প্রস্থ আইভরি-স্যান্ড ক্যানভাসে স্থির বাম টেক্সট + ডান স্লাইডার */}
      <div className="hidden md:block relative w-full min-h-[440px] lg:min-h-[520px] xl:min-h-[560px] overflow-hidden">
        {/* স্লাইড লেয়ারসমূহ */}
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          const failed = failedSlides[slide.id];
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 ${
                reducedMotion ? '' : 'transition-opacity duration-700 ease-out'
              } ${isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}
            >
              {failed ? (
                <div className="w-full h-full bg-[#ECE1CB]" />
              ) : slide.isFullBanner ? (
                <div className="relative w-full h-full flex justify-center bg-[#EADFCA]">
                  <div className="relative w-full max-w-[1600px] h-full">
                    <img
                      src={slide.imageSrc}
                      alt={slide.altBn}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                      }
                      className={`w-full h-full object-cover select-none ${
                        slide.objectPositionClass ?? 'object-right'
                      }`}
                    />
                    {/* বাম পাশের লেখার পরিষ্কার কনট্রাস্টের জন্য মৃদু স্যান্ড ওয়াশ (মডেল/ম্যানিকুইন অপরিবর্তিত থাকে) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-[44%] lg:w-[40%] bg-gradient-to-r from-[#ECE1CB]/90 via-[#ECE1CB]/60 to-transparent"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#ECE1CB]/55 to-transparent"
                    />
                  </div>
                </div>
              ) : (
                <div className="relative w-full h-full flex justify-end bg-[#ECE1CB]">
                  <div className="relative w-[50%] lg:w-[48%] h-full max-w-[820px]">
                    <img
                      src={slide.imageSrc}
                      alt={slide.altBn}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                      }
                      className={`w-full h-full object-cover select-none ${
                        slide.objectPositionClass ?? 'object-center'
                      }`}
                    />
                    {/* বাম দিকের #ECE1CB নেগেটিভ স্পেসের সাথে স্মুথ গ্র্যাডিয়েন্ট ব্লেন্ড */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-44 bg-gradient-to-r from-[#ECE1CB] via-[#ECE1CB]/70 to-transparent"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#ECE1CB]/50 to-transparent"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* বাম পাশের স্থির কন্টেন্ট (৫২:৪৮ / ৫০:৫০ ব্যালেন্সড গ্রিড স্প্লিট) */}
        <div className="relative z-20 max-w-[1280px] mx-auto px-6 lg:px-10 min-h-[440px] lg:min-h-[520px] xl:min-h-[560px] grid grid-cols-12 items-center pointer-events-none">
          <div className="col-span-6 lg:col-span-5 pointer-events-auto">{children}</div>
        </div>

        {/* হালকা ট্রান্সলুসেন্ট নেভিগেশন অ্যারো — হোভার ও ফোকাসে স্পষ্ট দৃশ্যমান */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="পূর্ববর্তী ব্যানার দেখুন"
          className="inline-flex absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-white/45 group-hover:bg-white/90 focus-visible:bg-white text-ink border border-line/60 items-center justify-center cursor-pointer opacity-70 group-hover:opacity-100 transition-all"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="পরবর্তী ব্যানার দেখুন"
          className="inline-flex absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-white/45 group-hover:bg-white/90 focus-visible:bg-white text-ink border border-line/60 items-center justify-center cursor-pointer opacity-70 group-hover:opacity-100 transition-all"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* নিচে স্লিম ডট ইন্ডিকেটর (স্লাইড ট্র্যাকিং) */}
        <div
          role="tablist"
          aria-label="ব্যানার স্লাইড নির্বাচন করুন"
          className="absolute inset-x-0 bottom-4 z-30 flex items-center justify-center gap-2"
        >
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`dot-d-${slide.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${slide.titleBn} দেখুন`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full cursor-pointer transition-all ${
                  reducedMotion ? '' : 'duration-200'
                } ${isActive ? 'w-7 bg-emerald-800' : 'w-2 bg-ink/30 hover:bg-ink/55'}`}
              />
            );
          })}
        </div>
      </div>

      {/* মোবাইল (360px / < md): পরিষ্কার কলাম স্ট্যাক (উপরে স্থির লেখা, নিচে স্লাইডার ইমেজ) */}
      <div className="md:hidden bg-[#ECE1CB]">
        <div className="px-4 pt-7 pb-5">{children}</div>
        <div className="relative w-full aspect-[16/10] bg-[#EADFCA] overflow-hidden">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            const failed = failedSlides[slide.id];
            return (
              <div
                key={`m-${slide.id}`}
                aria-hidden={!isActive}
                className={`absolute inset-0 ${
                  reducedMotion ? '' : 'transition-opacity duration-500 ease-out'
                } ${isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}
              >
                {failed ? (
                  <div className="w-full h-full bg-[#EADFCA]" />
                ) : (
                  <img
                    src={slide.imageSrc}
                    alt={slide.altBn}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                    }
                    className={`w-full h-full object-cover select-none ${
                      slide.isFullBanner
                        ? 'object-[82%_20%]'
                        : slide.objectPositionClass ?? 'object-center'
                    }`}
                  />
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={goPrev}
            aria-label="পূর্ববর্তী ব্যানার দেখুন"
            className="inline-flex absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/75 text-ink items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="পরবর্তী ব্যানার দেখুন"
            className="inline-flex absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/75 text-ink items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <div
            role="tablist"
            aria-label="মোবাইল ব্যানার স্লাইড"
            className="absolute inset-x-0 bottom-2.5 z-20 flex items-center justify-center gap-2"
          >
            {slides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={`dot-m-${slide.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${slide.titleBn} দেখুন`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full cursor-pointer transition-all ${
                    reducedMotion ? '' : 'duration-200'
                  } ${isActive ? 'w-5 bg-white' : 'w-2 bg-white/55'}`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* স্ক্রিন-রিডারের জন্য বর্তমান স্লাইড ঘোষণা */}
      <span className="sr-only" aria-live="polite">
        {currentSlide.titleBn}
      </span>
    </div>
  );
});
