import { GarmentCategory } from '../domain/types';

/**
 * অ্যাসেট আসার আগে পর্যন্ত পরিষ্কার CSS/SVG ভিজ্যুয়াল প্যানেল।
 * ব্যবহারকারী পরবর্তী ধাপে প্রচ্ছদ.png, পণ্যের-ছবি.png ও অনুমোদিত লোগো দিলে এখানে যুক্ত হবে।
 */
export function GarmentArt({
  category,
  tone = '#184936',
  accent = '#bca270',
  label,
  className = '',
}: {
  category: GarmentCategory | 'fabric';
  tone?: string;
  accent?: string;
  label?: string;
  className?: string;
}) {
  const isLight =
    tone.toLowerCase().startsWith('#e') ||
    tone.toLowerCase().startsWith('#f') ||
    tone.toLowerCase().startsWith('#d');
  const strokeColor = isLight ? '#184936' : '#ecd69f';
  const subStroke = isLight ? 'rgba(24,73,54,0.28)' : 'rgba(236,214,159,0.28)';

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{ backgroundColor: tone }}
      role="img"
      aria-label={label ?? category}
    >
      {/* সূক্ষ্ম বুনন টেক্সচার */}
      <svg
        className="absolute inset-0 w-full h-full opacity-20"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`weave-${category}-${tone.replace('#', '')}`} width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M0 8h16M8 0v16" stroke={subStroke} strokeWidth="0.7" fill="none" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#weave-${category}-${tone.replace('#', '')})`} />
      </svg>

      {/* পোশাকের সূক্ষ্ম লাইন সিলুয়েট */}
      {category === 'panjabi' && (
        <svg viewBox="0 0 180 200" className="relative w-36 h-40" fill="none" aria-hidden="true">
          <path
            d="M72 28 L108 28 L112 38 L152 54 L164 114 L140 120 L130 82 L126 176 L54 176 L50 82 L40 120 L16 114 L28 54 L68 38 Z"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M72 28 Q90 42 108 28" stroke={strokeColor} strokeWidth="2.2" />
          <line x1="90" y1="36" x2="90" y2="96" stroke={accent} strokeWidth="2" />
          <circle cx="90" cy="50" r="2.2" fill={accent} />
          <circle cx="90" cy="64" r="2.2" fill={accent} />
          <circle cx="90" cy="78" r="2.2" fill={accent} />
          <line x1="54" y1="156" x2="126" y2="156" stroke={subStroke} strokeWidth="1.2" strokeDasharray="4 4" />
        </svg>
      )}

      {category === 'jubba' && (
        <svg viewBox="0 0 180 200" className="relative w-36 h-40" fill="none" aria-hidden="true">
          <path
            d="M70 22 L110 22 L115 34 L154 50 L166 108 L142 114 L132 76 L136 184 L44 184 L48 76 L38 114 L14 108 L26 50 L65 34 Z"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M70 22 Q90 34 110 22" stroke={strokeColor} strokeWidth="2.2" />
          <line x1="90" y1="30" x2="90" y2="184" stroke={subStroke} strokeWidth="1.6" />
          <rect x="86" y="34" width="8" height="58" rx="1" stroke={accent} strokeWidth="1.6" />
        </svg>
      )}

      {category === 'pajama' && (
        <svg viewBox="0 0 180 200" className="relative w-36 h-40" fill="none" aria-hidden="true">
          <path
            d="M46 28 L134 28 L128 176 L98 176 L90 88 L82 176 L52 176 Z"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="46" y1="42" x2="134" y2="42" stroke={accent} strokeWidth="1.8" />
          <path d="M84 42 Q90 58 80 68 M96 42 Q90 58 100 68" stroke={accent} strokeWidth="1.4" />
        </svg>
      )}

      {category === 'fabric' && (
        <svg viewBox="0 0 180 200" className="relative w-40 h-40" fill="none" aria-hidden="true">
          <path
            d="M36 52 C65 38, 115 66, 144 50 L144 150 C115 166, 65 138, 36 152 Z"
            stroke={strokeColor}
            strokeWidth="2"
            fill="none"
          />
          <path d="M36 78 C65 64, 115 92, 144 76" stroke={accent} strokeWidth="1.2" opacity="0.8" />
          <path d="M36 104 C65 90, 115 118, 144 102" stroke={subStroke} strokeWidth="1.2" />
          <path d="M36 130 C65 116, 115 144, 144 128" stroke={accent} strokeWidth="1.2" opacity="0.8" />
        </svg>
      )}

      <span
        className={`absolute bottom-3 right-3 text-xs px-2 py-0.5 border ${
          isLight
            ? 'bg-ivory/90 text-ink-muted border-line'
            : 'bg-obsidian/70 text-gold-light border-gold/40'
        }`}
      >
        নমুনা
      </span>
    </div>
  );
}
