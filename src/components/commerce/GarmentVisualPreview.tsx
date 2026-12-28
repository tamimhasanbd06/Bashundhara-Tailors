'use client';

import { useMemo } from 'react';
import { t, type AppLocale } from '../../services/i18n';

interface SelectedOptCode {
  group_key: string;
  code: string;
  swatchHex?: string;
}

interface GarmentVisualPreviewProps {
  garmentSlug?: string;
  garmentName?: string;
  fabricHex?: string;
  fabricName?: string;
  fabricCode?: string;
  selectedOptions: SelectedOptCode[];
  locale: AppLocale;
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.48;
}

/**
 * Interactive vector flat-sketch preview reflecting the customer's selected
 * garment type, fabric shade, weave hint, and design option codes immediately.
 * Explicitly labeled as an illustrative preview (never a photorealistic render).
 */
export function GarmentVisualPreview({
  garmentSlug,
  garmentName,
  fabricHex = '#0F3D2E',
  fabricName,
  fabricCode = '',
  selectedOptions,
  locale,
}: GarmentVisualPreviewProps) {
  const optMap = useMemo(() => {
    const m = new Map<string, SelectedOptCode>();
    for (const o of selectedOptions) {
      m.set(o.group_key, o);
    }
    return m;
  }, [selectedOptions]);

  const dark = isDarkHex(fabricHex);
  const line = dark ? '#EAE3D6' : '#1E2C27';
  const seam = dark ? 'rgba(234,227,214,0.38)' : 'rgba(30,44,39,0.32)';
  const accent = '#C8A357';
  const collarCode = optMap.get('collar')?.code ?? '';
  const lapelCode = optMap.get('lapel')?.code ?? '';
  const placketCode = optMap.get('placket')?.code ?? '';
  const cuffCode = optMap.get('cuff')?.code ?? optMap.get('sleeve')?.code ?? '';
  const pocketCode = optMap.get('pocket')?.code ?? '';
  const buttonOpt = optMap.get('button');
  const buttonCode = buttonOpt?.code ?? '';
  const embroideryCode = optMap.get('embroidery')?.code ?? '';
  const fitCode = optMap.get('fit')?.code ?? '';
  const lengthCode = optMap.get('length')?.code ?? '';

  const buttonColor =
    buttonOpt?.swatchHex ??
    (buttonCode.includes('brass') || buttonCode.includes('crest')
      ? '#C8A357'
      : buttonCode.includes('pearl')
        ? '#F4F1E8'
        : dark
          ? '#D6CEBF'
          : '#2C3733');

  const isSlim = fitCode === 'slim';
  const isLong = lengthCode === 'long_regal' || lengthCode === 'long' || lengthCode === 'full_classic';
  const isShort = lengthCode === 'short_kurta' || lengthCode === 'short';
  const yHemDelta = isLong ? 18 : isShort ? -18 : 0;
  const xWaist = isSlim ? 7 : 2;

  const patternId = useMemo(() => {
    const c = fabricCode.toUpperCase();
    if (c.includes('JMD') || c.includes('BRC')) return 'bt-weave-jacquard';
    if (c.includes('W120') || c.includes('TWL') || c.includes('OXF')) return 'bt-weave-twill';
    return 'bt-weave-subtle';
  }, [fabricCode]);

  const renderGarment = () => {
    const slug = (garmentSlug || 'panjabi').toLowerCase();

    /* ---------------- PANT ---------------- */
    if (slug === 'pant') {
      const hasPleat = pocketCode === 'single_pleat';
      const hasSideAdj = buttonCode === 'side_adjuster';
      return (
        <g>
          {/* Waistband */}
          <path d="M68 42 L172 42 L174 60 L66 60 Z" fill={fabricHex} stroke={line} strokeWidth="2" />
          <path d="M68 42 L172 42 L174 60 L66 60 Z" fill={`url(#${patternId})`} />
          {hasSideAdj ? (
            <>
              <rect x="68" y="48" width="16" height="6" rx="1" fill={accent} stroke={line} strokeWidth="0.9" />
              <rect x="156" y="48" width="16" height="6" rx="1" fill={accent} stroke={line} strokeWidth="0.9" />
            </>
          ) : (
            <rect x="112" y="46" width="22" height="9" rx="1.2" fill="none" stroke={accent} strokeWidth="1.4" />
          )}
          {/* Legs */}
          <path
            d={`M66 60 L174 60 L${170 - xWaist} 246 L130 246 L120 124 L110 246 L${70 + xWaist} 246 Z`}
            fill={fabricHex}
            stroke={line}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d={`M66 60 L174 60 L${170 - xWaist} 246 L130 246 L120 124 L110 246 L${70 + xWaist} 246 Z`}
            fill={`url(#${patternId})`}
          />
          {/* Fly & crease */}
          <path d="M120 60 L120 112 Q120 120 113 122" fill="none" stroke={seam} strokeWidth="1.4" />
          <line x1="93" y1="68" x2="91" y2="244" stroke={seam} strokeWidth="1.2" />
          <line x1="147" y1="68" x2="149" y2="244" stroke={seam} strokeWidth="1.2" />
          {/* Side pockets */}
          <path d="M68 62 Q82 78 75 104" fill="none" stroke={line} strokeWidth="1.3" />
          <path d="M172 62 Q158 78 165 104" fill="none" stroke={line} strokeWidth="1.3" />
          {/* Pleats */}
          {hasPleat && (
            <>
              <line x1="100" y1="60" x2="99" y2="96" stroke={accent} strokeWidth="1.8" />
              <line x1="140" y1="60" x2="141" y2="96" stroke={accent} strokeWidth="1.8" />
            </>
          )}
        </g>
      );
    }

    /* ---------------- KOTI ---------------- */
    if (slug === 'koti') {
      const isUCut = collarCode === 'u_cut';
      const hemY = 216 + Math.round(yHemDelta * 0.4);
      return (
        <g>
          <path
            d={`M80 46 Q120 34 160 46 L176 58 L168 106 Q162 128 164 150 L${168 - xWaist} ${hemY} L124 ${hemY + 4} L120 ${hemY - 10} L116 ${hemY + 4} L${72 + xWaist} ${hemY} L76 150 Q78 128 72 106 L64 58 Z`}
            fill={fabricHex}
            stroke={line}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d={`M80 46 Q120 34 160 46 L176 58 L168 106 Q162 128 164 150 L${168 - xWaist} ${hemY} L124 ${hemY + 4} L120 ${hemY - 10} L116 ${hemY + 4} L${72 + xWaist} ${hemY} L76 150 Q78 128 72 106 L64 58 Z`}
            fill={`url(#${patternId})`}
          />
          {isUCut ? (
            <path d="M96 42 Q120 112 144 42" fill="#F5EFE6" stroke={line} strokeWidth="2" />
          ) : (
            <path d="M96 44 Q120 62 144 44 L144 30 Q120 42 96 30 Z" fill={fabricHex} stroke={line} strokeWidth="2" />
          )}
          <line x1="120" y1={isUCut ? 90 : 54} x2="120" y2={hemY - 10} stroke={line} strokeWidth="1.5" />
          {[isUCut ? 105 : 74, 98, 122, 146, 170].filter((y) => y < hemY - 22 && (!isUCut || y >= 104)).map((y) => (
            <circle key={y} cx="120" cy={y} r="3.2" fill={buttonColor} stroke={line} strokeWidth="0.9" />
          ))}
          {/* Welt pockets */}
          <line x1="88" y1={hemY - 46} x2="108" y2={hemY - 46} stroke={accent} strokeWidth="2" />
          <line x1="132" y1={hemY - 46} x2="152" y2={hemY - 46} stroke={accent} strokeWidth="2" />
          <line x1="134" y1="88" x2="152" y2="86" stroke={accent} strokeWidth="1.8" />
        </g>
      );
    }

    /* ---------------- SUIT ---------------- */
    if (slug === 'suit') {
      const isDB = buttonCode === 'double_6';
      const hemY = 224 + yHemDelta;
      return (
        <g>
          {/* Jacket body + sleeves */}
          <path
            d={`M76 48 L42 66 L26 202 L50 206 L64 114 L${72 + xWaist} ${hemY} L118 ${hemY} L120 ${hemY - 12} L122 ${hemY} L${168 - xWaist} ${hemY} L176 114 L190 206 L214 202 L198 66 L164 48 L142 36 L120 112 L98 36 Z`}
            fill={fabricHex}
            stroke={line}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d={`M76 48 L42 66 L26 202 L50 206 L64 114 L${72 + xWaist} ${hemY} L118 ${hemY} L120 ${hemY - 12} L122 ${hemY} L${168 - xWaist} ${hemY} L176 114 L190 206 L214 202 L198 66 L164 48 L142 36 L120 112 L98 36 Z`}
            fill={`url(#${patternId})`}
          />
          {/* Inner shirt V */}
          <path d="M98 36 L120 112 L142 36 Q120 46 98 36 Z" fill="#FAF6F0" stroke={line} strokeWidth="1.4" />
          {/* Lapels */}
          {lapelCode === 'peak' ? (
            <>
              <path d="M98 36 L76 66 L93 74 L86 98 L120 132" fill={fabricHex} stroke={accent} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M142 36 L164 66 L147 74 L154 98 L120 132" fill={fabricHex} stroke={accent} strokeWidth="1.8" strokeLinejoin="round" />
            </>
          ) : lapelCode === 'shawl' ? (
            <path d="M98 36 Q78 86 120 134 Q162 86 142 36" fill="none" stroke={accent} strokeWidth="5.2" strokeLinecap="round" />
          ) : (
            <>
              <path d="M98 36 L82 68 L94 72 L88 94 L120 130" fill={fabricHex} stroke={line} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M142 36 L158 68 L146 72 L152 94 L120 130" fill={fabricHex} stroke={line} strokeWidth="1.8" strokeLinejoin="round" />
            </>
          )}
          {/* Center front & buttons */}
          <line x1="120" y1="130" x2="120" y2={hemY - 12} stroke={line} strokeWidth="1.5" />
          {isDB ? (
            [132, 156, 180].map((y) => (
              <g key={y}>
                <circle cx="106" cy={y} r="3.2" fill={buttonColor} stroke={line} strokeWidth="0.9" />
                <circle cx="134" cy={y} r="3.2" fill={buttonColor} stroke={line} strokeWidth="0.9" />
              </g>
            ))
          ) : (
            <>
              <circle cx="120" cy="144" r="3.4" fill={buttonColor} stroke={line} strokeWidth="0.9" />
              <circle cx="120" cy="170" r="3.4" fill={buttonColor} stroke={line} strokeWidth="0.9" />
            </>
          )}
          {/* Welt & flap pockets */}
          <line x1="138" y1="98" x2="160" y2="95" stroke={line} strokeWidth="1.8" />
          <rect x="78" y={hemY - 58} width="28" height="7" rx="1" fill="none" stroke={line} strokeWidth="1.3" />
          <rect x="134" y={hemY - 58} width="28" height="7" rx="1" fill="none" stroke={line} strokeWidth="1.3" />
          {/* Sleeve cuff buttons */}
          {[190, 196].map((y) => (
            <circle key={y} cx="42" cy={y} r="1.4" fill={accent} />
          ))}
        </g>
      );
    }

    /* ---------------- PANJABI / JUBBA / SHIRT / SHERWANI ---------------- */
    const isJubba = slug === 'jubba';
    const isShirt = slug === 'shirt';
    const isSherwani = slug === 'sherwani';
    const hemY = isShirt ? 198 : isJubba ? 248 + Math.round(yHemDelta * 0.6) : isSherwani ? 236 : 228 + yHemDelta;
    const hasEmbroidery = embroideryCode && embroideryCode !== 'none' && embroideryCode !== 'clean_piping';
    const isConcealed = placketCode === 'concealed' || placketCode === 'snap_hidden';
    const isZipper = placketCode === 'zipper_hidden';
    const hasCuff = cuffCode.includes('cuff') || cuffCode === 'french_cuff' || cuffCode === 'single_round';

    return (
      <g>
        {/* Main torso + sleeves */}
        <path
          d={`M82 44 L44 64 L26 196 L52 200 L68 108 L${70 + xWaist} ${hemY} L${170 - xWaist} ${hemY} L172 108 L188 200 L214 196 L196 64 L158 44 Q120 34 82 44 Z`}
          fill={fabricHex}
          stroke={line}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d={`M82 44 L44 64 L26 196 L52 200 L68 108 L${70 + xWaist} ${hemY} L${170 - xWaist} ${hemY} L172 108 L188 200 L214 196 L196 64 L158 44 Q120 34 82 44 Z`}
          fill={`url(#${patternId})`}
        />

        {/* Collar */}
        {isShirt ? (
          <>
            <path d="M98 38 L120 56 L88 64 L92 42 Z" fill={fabricHex} stroke={line} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M142 38 L120 56 L152 64 L148 42 Z" fill={fabricHex} stroke={line} strokeWidth="1.8" strokeLinejoin="round" />
            {collarCode === 'button_down' && (
              <>
                <circle cx="94" cy="59" r="1.8" fill={accent} />
                <circle cx="146" cy="59" r="1.8" fill={accent} />
              </>
            )}
          </>
        ) : collarCode === 'round_soft' ? (
          <path d="M96 42 Q120 62 144 42" fill="none" stroke={line} strokeWidth="2" />
        ) : (
          <path
            d={`M96 44 Q120 60 144 44 L144 ${isSherwani ? 24 : 30} Q120 ${isSherwani ? 36 : 42} 96 ${isSherwani ? 24 : 30} Z`}
            fill={fabricHex}
            stroke={collarCode === 'band_piping' || isSherwani ? accent : line}
            strokeWidth={collarCode === 'band_piping' || isSherwani ? '2.4' : '1.9'}
          />
        )}

        {/* Placket / Front opening */}
        {isZipper ? (
          <>
            <line x1="120" y1="52" x2="120" y2="146" stroke={line} strokeWidth="2.4" />
            <rect x="117.5" y="58" width="5" height="8" rx="1" fill={accent} />
          </>
        ) : (
          <>
            <rect
              x="113"
              y="52"
              width="14"
              height={isShirt || isSherwani ? hemY - 56 : 86}
              fill={isConcealed ? 'transparent' : seam}
              stroke={collarCode === 'band_piping' || isSherwani ? accent : line}
              strokeWidth="1.4"
            />
            {!isConcealed &&
              (isSherwani
                ? [66, 86, 106, 126, 146, 166]
                : isShirt
                  ? [70, 96, 122, 148, 174]
                  : [68, 86, 104, 122]
              ).map((y) => (
                <circle key={y} cx="120" cy={y} r={isSherwani ? 3.4 : 2.3} fill={buttonColor} stroke={line} strokeWidth="0.8" />
              ))}
          </>
        )}

        {/* Embroidery trim */}
        {hasEmbroidery && (
          <g stroke={accent} fill="none">
            <path d="M98 48 Q120 64 142 48" strokeWidth="2.6" strokeDasharray="3 2" />
            <path d="M108 58 L108 134 M132 58 L132 134" strokeWidth="1.6" strokeDasharray="3 2.5" />
            <path d="M108 134 L120 148 L132 134" strokeWidth="1.8" />
            <line x1="27" y1="186" x2="53" y2="190" strokeWidth="2.4" strokeDasharray="2.5 2" />
            <line x1="187" y1="190" x2="213" y2="186" strokeWidth="2.4" strokeDasharray="2.5 2" />
          </g>
        )}

        {/* Chest pocket */}
        {(pocketCode === 'angled' || pocketCode === 'chest_plus_side') && (
          <path d="M136 88 L158 88 L158 108 L147 113 L136 108 Z" fill="none" stroke={line} strokeWidth="1.5" />
        )}

        {/* Side slits for panjabi/jubba */}
        {!isShirt && !isSherwani && (
          <>
            <line x1={70 + xWaist} y1={hemY - 38} x2={70 + xWaist} y2={hemY} stroke={accent} strokeWidth="1.6" />
            <line x1={170 - xWaist} y1={hemY - 38} x2={170 - xWaist} y2={hemY} stroke={accent} strokeWidth="1.6" />
          </>
        )}

        {/* Cuff line */}
        {hasCuff && (
          <>
            <line x1="27" y1="182" x2="53" y2="186" stroke={line} strokeWidth="1.6" />
            <line x1="187" y1="186" x2="213" y2="182" stroke={line} strokeWidth="1.6" />
            <circle cx="42" cy="191" r="2" fill={cuffCode === 'french_cuff' ? accent : buttonColor} />
            <circle cx="198" cy="191" r="2" fill={cuffCode === 'french_cuff' ? accent : buttonColor} />
          </>
        )}
      </g>
    );
  };

  return (
    <div className="rounded-[14px] border border-gold-border/50 bg-ivory overflow-hidden">
      <div className="px-4 py-2.5 border-b border-line/70 flex items-center justify-between gap-2 text-[11px] text-ink-muted">
        <span className="font-semibold text-forest">
          {t(locale, 'চিত্রিত প্রাক্‌দর্শন', 'Illustrative Preview')}
        </span>
        <span className="inline-flex items-center gap-1.5 truncate">
          <span
            className="w-2.5 h-2.5 rounded-full border border-ink/25 shrink-0"
            style={{ backgroundColor: fabricHex }}
          />
          <span className="truncate">{fabricName || garmentName || t(locale, 'কাপড় বাছুন', 'Select fabric')}</span>
        </span>
      </div>

      <div className="relative flex items-center justify-center py-4 px-3 bg-gradient-to-b from-[#FAF7F0] to-[#F1EAE0]">
        <svg
          viewBox="0 0 240 270"
          className="w-full max-w-[210px] h-auto drop-shadow-sm"
          role="img"
          aria-label={t(
            locale,
            `${garmentName ?? 'পোশাক'} এর চিত্রিত নকশা প্রাক্‌দর্শন`,
            `Illustrative sketch preview of ${garmentName ?? 'garment'}`,
          )}
        >
          <defs>
            <pattern id="bt-weave-subtle" width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M0 3 L6 3 M3 0 L3 6" stroke={dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.045)'} strokeWidth="0.6" />
            </pattern>
            <pattern id="bt-weave-twill" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <line x1="0" y1="0" x2="0" y2="8" stroke={dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)'} strokeWidth="1" />
            </pattern>
            <pattern id="bt-weave-jacquard" width="14" height="14" patternUnits="userSpaceOnUse">
              <path d="M7 1 L13 7 L7 13 L1 7 Z" fill="none" stroke="rgba(200,163,87,0.28)" strokeWidth="0.8" />
              <circle cx="7" cy="7" r="1" fill="rgba(200,163,87,0.26)" />
            </pattern>
          </defs>
          {renderGarment()}
        </svg>
      </div>

      <p className="px-3.5 py-2 border-t border-line/70 text-[10px] text-ink-muted text-center leading-snug">
        {t(
          locale,
          'নকশার ধারণা বোঝাতে চিত্রিত স্কেচ — এটি বাস্তব আলোকচিত্র নয়।',
          'Vector configuration sketch for illustration only — not a photorealistic render.',
        )}
      </p>
    </div>
  );
}
