'use client';

interface DesignOptionIllustrationProps {
  groupKey: string;
  code: string;
  swatchHex?: string;
  active?: boolean;
}

/**
 * Tailoring miniature SVG line illustrations for Step 4 design option cards.
 * Uses clean architectural stroke geometry matching the forest/ivory/gold palette.
 */
export function DesignOptionIllustration({
  groupKey,
  code,
  swatchHex,
  active,
}: DesignOptionIllustrationProps) {
  const stroke = active ? '#0F3D2E' : '#3E4C46';
  const accent = '#B8924A';
  const fill = active ? '#EFE7D8' : '#FAF7F2';
  const buttonFill = swatchHex || (code.includes('brass') || code.includes('crest') ? '#B8924A' : code.includes('pearl') ? '#F5F2EB' : '#374151');

  const key = `${groupKey}:${code}`;

  const renderShape = () => {
    switch (key) {
      /* ---------------- COLLARS ---------------- */
      case 'collar:band_classic':
      case 'collar:mandarin':
      case 'collar:nehru':
      case 'collar:curved_band':
        return (
          <>
            <path d="M22 46 L28 24 L40 16 L52 24 L58 46" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M30 22 Q40 28 50 22 L50 15 Q40 20 30 15 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <line x1="40" y1="25" x2="40" y2="46" stroke={stroke} strokeWidth="1.4" />
            <circle cx="40" cy="31" r="1.4" fill={stroke} />
          </>
        );
      case 'collar:band_piping':
        return (
          <>
            <path d="M22 46 L28 24 L40 16 L52 24 L58 46" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M30 22 Q40 28 50 22 L50 15 Q40 20 30 15 Z" fill="#FFFFFF" stroke={accent} strokeWidth="2.1" strokeLinejoin="round" />
            <line x1="40" y1="25" x2="40" y2="46" stroke={accent} strokeWidth="1.8" />
          </>
        );
      case 'collar:royal_band':
        return (
          <>
            <path d="M20 46 L26 24 L40 14 L54 24 L60 46" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M29 22 Q40 28 51 22 L51 11 Q40 16 29 11 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.6" />
            <path d="M31 15 Q40 19 49 15" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="2 1.5" />
            <line x1="40" y1="25" x2="40" y2="46" stroke={stroke} strokeWidth="1.4" />
            <circle cx="40" cy="30" r="1.6" fill={accent} />
            <circle cx="40" cy="39" r="1.6" fill={accent} />
          </>
        );
      case 'collar:chinese_split':
        return (
          <>
            <path d="M22 46 L28 24 L40 16 L52 24 L58 46" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M30 15 L38 24 L40 31 L42 24 L50 15" fill="#FFFFFF" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <line x1="40" y1="31" x2="40" y2="46" stroke={stroke} strokeWidth="1.4" />
          </>
        );
      case 'collar:round_soft':
      case 'collar:u_cut':
        return (
          <>
            <path d="M20 46 L26 22 L33 17 Q40 34 47 17 L54 22 L60 46" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <line x1="40" y1="29" x2="40" y2="46" stroke={stroke} strokeWidth="1.3" strokeDasharray="2.5 2" />
          </>
        );
      case 'collar:semi_spread':
        return (
          <>
            <path d="M18 46 L24 22 L40 16 L56 22 L62 46" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M31 15 L40 25 L26 30 L28 19 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M49 15 L40 25 L54 30 L52 19 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="40" y1="25" x2="40" y2="46" stroke={stroke} strokeWidth="1.3" />
          </>
        );
      case 'collar:cutaway':
        return (
          <>
            <path d="M18 46 L24 22 L40 16 L56 22 L62 46" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M31 15 L40 24 L21 26 L26 17 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M49 15 L40 24 L59 26 L54 17 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="40" y1="24" x2="40" y2="46" stroke={stroke} strokeWidth="1.3" />
          </>
        );
      case 'collar:button_down':
        return (
          <>
            <path d="M18 46 L24 22 L40 16 L56 22 L62 46" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M31 15 L40 25 L27 32 L28 19 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M49 15 L40 25 L53 32 L52 19 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="29" cy="29" r="1.4" fill={accent} />
            <circle cx="51" cy="29" r="1.4" fill={accent} />
            <line x1="40" y1="25" x2="40" y2="46" stroke={stroke} strokeWidth="1.3" />
          </>
        );

      /* ---------------- LAPELS ---------------- */
      case 'lapel:notch':
        return (
          <>
            <path d="M18 48 L22 14 L34 10 L40 34 L46 10 L58 14 L62 48 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M34 10 L27 21 L32 23 L29 29 L40 38" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M46 10 L53 21 L48 23 L51 29 L40 38" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="40" cy="42" r="1.8" fill={stroke} />
          </>
        );
      case 'lapel:peak':
        return (
          <>
            <path d="M18 48 L22 14 L34 10 L40 34 L46 10 L58 14 L62 48 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M34 10 L23 19 L30 22 L28 29 L40 38" fill="#FFFFFF" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M46 10 L57 19 L50 22 L52 29 L40 38" fill="#FFFFFF" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx="40" cy="42" r="1.8" fill={accent} />
          </>
        );
      case 'lapel:shawl':
        return (
          <>
            <path d="M18 48 L22 14 L34 10 L40 34 L46 10 L58 14 L62 48 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M34 10 Q24 22 40 39 Q56 22 46 10" fill="none" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M34 10 Q24 22 40 39 Q56 22 46 10" fill="none" stroke={stroke} strokeWidth="1.2" />
            <circle cx="40" cy="43" r="1.8" fill={stroke} />
          </>
        );

      /* ---------------- SLEEVES & CUFFS ---------------- */
      case 'sleeve:straight':
      case 'cuff:open_wide':
        return (
          <>
            <path d="M26 10 L50 10 L54 44 L24 44 Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <line x1="25" y1="39" x2="53" y2="39" stroke={stroke} strokeWidth="1.2" strokeDasharray="2.5 2" />
          </>
        );
      case 'sleeve:cuff_button':
      case 'cuff:tailored_cuff':
      case 'cuff:single_round':
        return (
          <>
            <path d="M26 10 L50 10 L53 34 L25 34 Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M25 34 L53 34 L53 41 Q53 44 50 44 L28 44 Q25 44 25 41 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.6" />
            <circle cx="46" cy="39" r="1.9" fill={accent} />
          </>
        );
      case 'cuff:french_cuff':
        return (
          <>
            <path d="M25 10 L51 10 L54 30 L24 30 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <rect x="23" y="30" width="32" height="14" rx="1.5" fill="#FFFFFF" stroke={stroke} strokeWidth="1.6" />
            <line x1="23" y1="37" x2="55" y2="37" stroke={accent} strokeWidth="1.2" strokeDasharray="2.5 2" />
            <rect x="44" y="35.2" width="5" height="3.6" rx="1" fill={accent} />
          </>
        );

      /* ---------------- PLACKETS ---------------- */
      case 'placket:standard':
        return (
          <>
            <rect x="22" y="10" width="36" height="38" rx="2" fill={fill} stroke={stroke} strokeWidth="1.3" />
            <rect x="36" y="10" width="8" height="32" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" />
            <circle cx="40" cy="17" r="1.5" fill={stroke} />
            <circle cx="40" cy="24" r="1.5" fill={stroke} />
            <circle cx="40" cy="31" r="1.5" fill={stroke} />
            <circle cx="40" cy="38" r="1.5" fill={stroke} />
          </>
        );
      case 'placket:concealed':
        return (
          <>
            <rect x="22" y="10" width="36" height="38" rx="2" fill={fill} stroke={stroke} strokeWidth="1.3" />
            <rect x="36" y="10" width="8" height="32" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" />
            <line x1="40" y1="14" x2="40" y2="38" stroke={accent} strokeWidth="1.1" strokeDasharray="2 2.5" />
          </>
        );
      case 'placket:zipper_hidden':
        return (
          <>
            <rect x="22" y="10" width="36" height="38" rx="2" fill={fill} stroke={stroke} strokeWidth="1.3" />
            <line x1="40" y1="10" x2="40" y2="42" stroke={stroke} strokeWidth="2.1" />
            <rect x="38.5" y="13" width="3" height="5" rx="0.8" fill={accent} />
          </>
        );
      case 'placket:snap_hidden':
        return (
          <>
            <rect x="22" y="10" width="36" height="38" rx="2" fill={fill} stroke={stroke} strokeWidth="1.3" />
            <line x1="40" y1="10" x2="40" y2="42" stroke={stroke} strokeWidth="1.6" />
            <circle cx="40" cy="18" r="1.8" fill="none" stroke={stroke} strokeWidth="1.2" strokeDasharray="1.5 1.5" />
            <circle cx="40" cy="29" r="1.8" fill="none" stroke={stroke} strokeWidth="1.2" strokeDasharray="1.5 1.5" />
          </>
        );

      /* ---------------- BUTTONS ---------------- */
      case 'button:single_2':
        return (
          <>
            <path d="M22 10 L40 24 L58 10 L58 46 L22 46 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <line x1="40" y1="24" x2="40" y2="46" stroke={stroke} strokeWidth="1.3" />
            <circle cx="40" cy="31" r="2.3" fill={buttonFill} stroke={stroke} strokeWidth="1" />
            <circle cx="40" cy="40" r="2.3" fill={buttonFill} stroke={stroke} strokeWidth="1" />
          </>
        );
      case 'button:double_6':
        return (
          <>
            <path d="M20 10 L40 24 L60 10 L60 46 L20 46 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <line x1="44" y1="21" x2="44" y2="46" stroke={stroke} strokeWidth="1.2" />
            {[27, 34, 41].map((y) => (
              <g key={y}>
                <circle cx="33" cy={y} r="2.1" fill={buttonFill} stroke={stroke} strokeWidth="1" />
                <circle cx="47" cy={y} r="2.1" fill={buttonFill} stroke={stroke} strokeWidth="1" />
              </g>
            ))}
          </>
        );
      case 'button:side_adjuster':
        return (
          <>
            <rect x="16" y="18" width="48" height="14" rx="2" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <rect x="20" y="22.5" width="12" height="5" rx="1" fill="#FFFFFF" stroke={stroke} strokeWidth="1.2" />
            <rect x="27" y="22" width="4" height="6" rx="0.8" fill={accent} />
            <rect x="48" y="22.5" width="12" height="5" rx="1" fill="#FFFFFF" stroke={stroke} strokeWidth="1.2" />
            <rect x="49" y="22" width="4" height="6" rx="0.8" fill={accent} />
          </>
        );
      case 'button:hook_bar':
        return (
          <>
            <rect x="16" y="18" width="48" height="14" rx="2" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <rect x="33" y="21" width="18" height="8" rx="1" fill="#FFFFFF" stroke={stroke} strokeWidth="1.4" />
            <line x1="40" y1="25" x2="47" y2="25" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </>
        );

      /* ---------------- POCKETS ---------------- */
      case 'pocket:none':
        return (
          <>
            <rect x="20" y="12" width="40" height="34" rx="3" fill={fill} stroke={stroke} strokeWidth="1.4" strokeDasharray="3 2.5" />
            <line x1="28" y1="29" x2="52" y2="29" stroke={stroke} strokeWidth="1.2" opacity="0.45" />
          </>
        );
      case 'pocket:angled':
      case 'pocket:chest_plus_side':
        return (
          <>
            <rect x="20" y="10" width="40" height="38" rx="2" fill={fill} stroke={stroke} strokeWidth="1.2" />
            <path d="M29 22 L51 22 L51 35 Q51 38 48 39 L40 42 L32 39 Q29 38 29 35 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" />
            <line x1="29" y1="25.5" x2="51" y2="25.5" stroke={accent} strokeWidth="1.2" />
          </>
        );
      case 'pocket:dual_side':
        return (
          <>
            <path d="M20 12 L60 12 L60 44 L20 44 Z" fill={fill} stroke={stroke} strokeWidth="1.3" />
            <line x1="26" y1="20" x2="26" y2="38" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <line x1="54" y1="20" x2="54" y2="38" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'pocket:flat_front':
        return (
          <>
            <path d="M22 12 L58 12 L54 44 L42 44 L40 28 L38 44 L26 44 Z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="31" y1="16" x2="31" y2="43" stroke={stroke} strokeWidth="1" opacity="0.45" />
            <line x1="49" y1="16" x2="49" y2="43" stroke={stroke} strokeWidth="1" opacity="0.45" />
          </>
        );
      case 'pocket:single_pleat':
        return (
          <>
            <path d="M22 12 L58 12 L54 44 L42 44 L40 28 L38 44 L26 44 Z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="31" y1="12" x2="31" y2="28" stroke={accent} strokeWidth="1.8" />
            <line x1="49" y1="12" x2="49" y2="28" stroke={accent} strokeWidth="1.8" />
          </>
        );

      /* ---------------- EMBROIDERY ---------------- */
      case 'embroidery:none':
      case 'embroidery:clean_piping':
        return (
          <>
            <rect x="20" y="12" width="40" height="34" rx="2" fill={fill} stroke={stroke} strokeWidth="1.4" />
            {code === 'clean_piping' && (
              <rect x="24" y="16" width="32" height="26" rx="1" fill="none" stroke={accent} strokeWidth="1.4" />
            )}
          </>
        );
      case 'embroidery:collar_subtle':
      case 'embroidery:collar_cuff_work':
        return (
          <>
            <path d="M22 46 L28 20 L40 13 L52 20 L58 46" fill={fill} stroke={stroke} strokeWidth="1.5" />
            <path d="M30 16 Q40 24 50 16" fill="none" stroke={accent} strokeWidth="2.4" strokeDasharray="2.5 1.8" />
            <path d="M37 22 L43 22 L40 37 Z" fill="none" stroke={accent} strokeWidth="1.6" />
            <circle cx="40" cy="27" r="1.4" fill={accent} />
            <circle cx="40" cy="32" r="1.2" fill={accent} />
          </>
        );

      /* ---------------- FIT ---------------- */
      case 'fit:slim':
        return (
          <>
            <path d="M26 12 L54 12 L48 29 L52 46 L28 46 L32 29 Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <line x1="33" y1="29" x2="47" y2="29" stroke={accent} strokeWidth="1.3" strokeDasharray="2 2" />
          </>
        );
      case 'fit:modern':
      case 'fit:tailored':
      case 'fit:tapered':
        return (
          <>
            <path d="M24 12 L56 12 L51 29 L54 46 L26 46 L29 29 Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <line x1="30" y1="29" x2="50" y2="29" stroke={accent} strokeWidth="1.2" strokeDasharray="2 2" />
          </>
        );
      case 'fit:regular':
      case 'fit:classic':
      case 'fit:straight':
        return (
          <>
            <path d="M22 12 L58 12 L56 46 L24 46 Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <line x1="25" y1="29" x2="55" y2="29" stroke={stroke} strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.55" />
          </>
        );

      /* ---------------- LENGTH ---------------- */
      case 'length:short_kurta':
      case 'length:short':
      case 'length:above_ankle':
        return (
          <>
            <path d="M26 10 L54 10 L56 34 L24 34 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <line x1="18" y1="34" x2="62" y2="34" stroke={accent} strokeWidth="1.6" strokeDasharray="3 2" />
          </>
        );
      case 'length:classic_mid':
      case 'length:regular':
        return (
          <>
            <path d="M26 10 L54 10 L56 41 L24 41 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <line x1="18" y1="41" x2="62" y2="41" stroke={accent} strokeWidth="1.6" strokeDasharray="3 2" />
          </>
        );
      case 'length:long_regal':
      case 'length:long':
      case 'length:full_classic':
        return (
          <>
            <path d="M26 10 L54 10 L56 47 L24 47 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <line x1="18" y1="47" x2="62" y2="47" stroke={accent} strokeWidth="1.6" strokeDasharray="3 2" />
          </>
        );

      /* ---------------- LINING ---------------- */
      case 'lining:standard':
      case 'lining:full_lining':
      case 'lining:satin_ivory':
        return (
          <>
            <rect x="20" y="10" width="40" height="38" rx="3" fill={swatchHex || fill} stroke={stroke} strokeWidth="1.5" />
            <path d="M24 14 L56 44 M24 26 L44 44 M36 14 L56 32" stroke={stroke} strokeWidth="1" opacity="0.22" />
          </>
        );
      case 'lining:half_lining':
        return (
          <>
            <rect x="20" y="10" width="40" height="38" rx="3" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" />
            <rect x="20" y="10" width="40" height="20" rx="2" fill={fill} stroke={stroke} strokeWidth="1.3" />
            <line x1="20" y1="30" x2="60" y2="30" stroke={accent} strokeWidth="1.3" strokeDasharray="3 2" />
          </>
        );
      case 'lining:gold_jacquard':
      case 'lining:quilted_shoulder':
        return (
          <>
            <rect x="20" y="10" width="40" height="38" rx="3" fill={swatchHex || '#EFE3C6'} stroke={accent} strokeWidth="1.6" />
            <path d="M40 16 L47 29 L40 42 L33 29 Z" fill="none" stroke={accent} strokeWidth="1.4" />
            <path d="M27 22 L32 29 L27 36 M53 22 L48 29 L53 36" fill="none" stroke={accent} strokeWidth="1.2" opacity="0.7" />
          </>
        );

      default:
        /* Generic button swatch or fallback badge */
        if (groupKey === 'button') {
          return (
            <>
              <circle cx="40" cy="29" r="14" fill={buttonFill} stroke={stroke} strokeWidth="1.6" />
              <circle cx="40" cy="29" r="10.5" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.45" />
              <circle cx="36.5" cy="26" r="1.4" fill="#FFFFFF" opacity="0.85" />
              <circle cx="43.5" cy="26" r="1.4" fill="#FFFFFF" opacity="0.85" />
              <circle cx="36.5" cy="32" r="1.4" fill="#FFFFFF" opacity="0.85" />
              <circle cx="43.5" cy="32" r="1.4" fill="#FFFFFF" opacity="0.85" />
            </>
          );
        }
        return (
          <>
            <rect x="22" y="14" width="36" height="30" rx="4" fill={fill} stroke={stroke} strokeWidth="1.4" />
            <path d="M30 29 L50 29 M40 20 L40 38" stroke={accent} strokeWidth="1.4" />
          </>
        );
    }
  };

  return (
    <div
      className={`w-full h-16 rounded-[10px] flex items-center justify-center border transition-colors ${
        active
          ? 'bg-ivory border-gold-border/80'
          : 'bg-ivory-surface/80 border-line/70'
      }`}
    >
      <svg
        viewBox="0 0 80 56"
        className="w-20 h-14"
        fill="none"
        aria-hidden="true"
      >
        {renderShape()}
      </svg>
    </div>
  );
}
