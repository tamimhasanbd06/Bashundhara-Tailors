'use client';

import { useState } from 'react';
import { CheckCircle2, Ruler, ShieldAlert } from 'lucide-react';
import {
  formatDateTimeDhaka,
  formatNumberBn,
  fromMm,
  pieceStatusLabelBn,
  toBnDigits,
} from '../../domain/format';
import { MeasurementRecord, MeasurementUnit, OrderRecord } from '../../domain/types';
import { CustomInput, sanitizeTextInput } from '../forms';
import { getPieceMeasurementModeNoteBn } from './deskHelpers';

export interface MeasurementVerifyPanelProps {
  orders: OrderRecord[];
  measurements: MeasurementRecord[];
  dimensionLabels: Record<string, string>;
  canVerify: boolean;
  roleLabelBn: string;
  onVerifyPiece: (orderId: string, pieceId: string, note: string) => Promise<void>;
}

/**
 * মাস্টারের আলাদা মাপ যাচাই প্যানেল।
 * L05-মুক্ত অনুমোদিত মাপ পদ্ধতি ও ইঞ্চি/সেমি টগলসহ।
 */
export function MeasurementVerifyPanel({
  orders,
  measurements,
  dimensionLabels,
  canVerify,
  roleLabelBn,
  onVerifyPiece,
}: MeasurementVerifyPanelProps) {
  const [unit, setUnit] = useState<MeasurementUnit>('in');
  const [notesByPiece, setNotesByPiece] = useState<Record<string, string>>({});
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);

  const allPieces = orders.flatMap((ord) =>
    ord.pieces.map((piece) => ({ order: ord, piece })),
  );
  const pendingPieces = allPieces.filter((row) => !row.piece.measurementVerified);
  const verifiedPieces = allPieces.filter((row) => row.piece.measurementVerified);

  const handleVerify = async (orderId: string, pieceId: string) => {
    if (!canVerify || verifyingId) return;
    setVerifyingId(pieceId);
    setPanelError(null);
    try {
      const cleaned = sanitizeTextInput(notesByPiece[pieceId] ?? '', { maxLength: 180 });
      await onVerifyPiece(orderId, pieceId, cleaned);
      setNotesByPiece((prev) => ({ ...prev, [pieceId]: '' }));
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'মাপ যাচাই সম্পন্ন করা যায়নি');
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink flex items-center gap-2">
            <Ruler className="w-5 h-5 text-forest" aria-hidden="true" />
            <span>মাস্টারের মাপ যাচাই প্যানেল</span>
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            মাপ যাচাই না হওয়া পর্যন্ত দোকানে মাপের পোশাকে কাটিং শুরু করা যাবে না। অনুমোদিত পথ কেবল অনলাইনে নিজে বা দোকানে এসে।
          </p>
        </div>
        <div
          className="inline-flex border border-line-strong rounded-[10px] overflow-hidden shrink-0"
          role="group"
          aria-label="মাপের একক"
        >
          <button
            type="button"
            aria-pressed={unit === 'in'}
            onClick={() => setUnit('in')}
            className={`px-3.5 min-h-[44px] text-xs font-medium cursor-pointer ${
              unit === 'in' ? 'bg-forest text-white' : 'bg-white text-ink'
            }`}
          >
            ইঞ্চি
          </button>
          <button
            type="button"
            aria-pressed={unit === 'cm'}
            onClick={() => setUnit('cm')}
            className={`px-3.5 min-h-[44px] text-xs font-medium cursor-pointer ${
              unit === 'cm' ? 'bg-forest text-white' : 'bg-white text-ink'
            }`}
          >
            সেমি
          </button>
        </div>
      </div>

      {!canVerify && (
        <div className="border border-warn/40 bg-warn-soft text-warn rounded-[12px] p-4 text-xs flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            বর্তমান ভূমিকা ({roleLabelBn}) শুধু মাপ দেখতে পারবেন। যাচাই অনুমোদনের জন্য মালিক, ম্যানেজার অথবা মাস্টার ভূমিকা ব্যবহার করুন।
          </span>
        </div>
      )}

      {panelError && (
        <div role="alert" className="border border-danger/40 bg-danger-soft text-danger rounded-[10px] p-3.5 text-sm">
          {panelError}
        </div>
      )}

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-ink">
          যাচাই অপেক্ষমাণ পোশাক ({toBnDigits(pendingPieces.length)})
        </h3>
        {pendingPieces.length === 0 ? (
          <div className="border border-line rounded-[14px] bg-ivory-surface p-6 text-sm text-ink-muted">
            সব পোশাকের মাপ যাচাই সম্পন্ন হয়েছে।
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {pendingPieces.map(({ order, piece }) => (
              <article
                key={piece.id}
                className="border border-gold-border rounded-[14px] bg-ivory-surface p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-ink">
                      {piece.productNameBn} ({piece.pieceNo})
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      অর্ডার {order.id} · গ্রাহক: {order.customerNameBn} · সদস্য: {piece.wearerNameBn}
                    </div>
                    <div className="text-xs text-forest font-medium mt-1">
                      {getPieceMeasurementModeNoteBn(piece.measurementMode)} · {pieceStatusLabelBn(piece.status)}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-warn bg-warn-soft px-2.5 py-1 rounded-[8px] whitespace-nowrap">
                    যাচাই বাকি
                  </span>
                </div>

                {piece.measurementSnapshot && piece.measurementSnapshot.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                    {piece.measurementSnapshot.map((mv) => (
                      <div
                        key={mv.code}
                        className="flex justify-between gap-2 bg-ivory px-3 py-2 rounded-[8px]"
                      >
                        <span className="text-ink-muted">{dimensionLabels[mv.code] ?? mv.code}</span>
                        <span className="font-semibold text-ink">
                          {formatNumberBn(fromMm(mv.canonicalMm, unit), 2)}{' '}
                          {unit === 'in' ? 'ইঞ্চি' : 'সেমি'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted bg-ivory rounded-[8px] p-3">
                    এই পোশাকটির জন্য এখনো সংখ্যাত্মক মাপ সংযুক্ত নেই। দোকানে এসে মাপ যাচাইয়ের পর অনুমোদন দিন।
                  </p>
                )}

                {canVerify && (
                  <div className="space-y-3 pt-2 border-t border-line">
                    <CustomInput
                      id={`verify-note-${piece.id}`}
                      label="মাস্টারের যাচাই নোট (ঐচ্ছিক)"
                      value={notesByPiece[piece.id] ?? ''}
                      placeholder="যেমন: কাঁধে ০.৫ ইঞ্চি লুজ রাখা হবে"
                      onValueChange={(val) =>
                        setNotesByPiece((prev) => ({ ...prev, [piece.id]: val }))
                      }
                    />
                    <button
                      type="button"
                      disabled={verifyingId === piece.id}
                      onClick={() => void handleVerify(order.id, piece.id)}
                      className="w-full inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-hover text-white min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>{verifyingId === piece.id ? 'যাচাই হচ্ছে...' : 'মাপ যাচাই সম্পন্ন'}</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-ink">
          যাচাইকৃত পোশাক ({toBnDigits(verifiedPieces.length)})
        </h3>
        {verifiedPieces.length === 0 ? (
          <div className="border border-line rounded-[14px] bg-ivory-surface p-6 text-sm text-ink-muted">
            এখনো কোনো যাচাইকৃত পোশাক নেই।
          </div>
        ) : (
          <div className="overflow-x-auto border border-line rounded-[14px] bg-ivory-surface">
            <table className="w-full min-w-[600px] text-sm text-left border-collapse">
              <thead className="border-b border-line bg-ivory text-xs text-ink-muted">
                <tr>
                  <th className="py-3 px-4 font-semibold">পোশাক</th>
                  <th className="py-3 px-4 font-semibold">গ্রাহক ও সদস্য</th>
                  <th className="py-3 px-4 font-semibold">মাপের পথ</th>
                  <th className="py-3 px-4 font-semibold">বর্তমান অবস্থা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {verifiedPieces.map(({ order, piece }) => (
                  <tr key={piece.id}>
                    <td className="py-3 px-4 font-medium text-ink">
                      {piece.productNameBn} ({piece.pieceNo})
                    </td>
                    <td className="py-3 px-4 text-xs text-ink-muted">
                      {order.customerNameBn} · {piece.wearerNameBn}
                    </td>
                    <td className="py-3 px-4 text-xs text-ink">
                      {getPieceMeasurementModeNoteBn(piece.measurementMode)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-forest">
                      {pieceStatusLabelBn(piece.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-ink">
          সংরক্ষিত মাপের খাতা ({toBnDigits(measurements.length)})
        </h3>
        <div className="overflow-x-auto border border-line rounded-[14px] bg-ivory-surface">
          <table className="w-full min-w-[640px] text-sm text-left border-collapse">
            <thead className="border-b border-line bg-ivory text-xs text-ink-muted">
              <tr>
                <th className="py-3 px-4 font-semibold">সংস্করণ</th>
                <th className="py-3 px-4 font-semibold">মাপক</th>
                <th className="py-3 px-4 font-semibold">অবস্থা</th>
                <th className="py-3 px-4 font-semibold">যাচাইকারী ও সময়</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {measurements.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 px-4 font-semibold text-ink tabular-nums">
                    {m.id} · সংস্করণ {toBnDigits(m.revision)}
                  </td>
                  <td className="py-3 px-4 text-ink-muted">{m.measuredBy}</td>
                  <td className="py-3 px-4 font-semibold">
                    <span className={m.status === 'Verified' ? 'text-forest' : 'text-warn'}>
                      {m.status === 'Verified' ? 'যাচাইকৃত' : 'অপেক্ষমাণ'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-ink-muted">
                    {m.verifiedBy ? `${m.verifiedBy} · ` : ''}
                    {m.verifiedAtUtc ? formatDateTimeDhaka(m.verifiedAtUtc) : formatDateTimeDhaka(m.createdAtUtc)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
