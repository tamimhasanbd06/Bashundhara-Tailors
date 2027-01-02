'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  LogOut,
  RotateCw,
  Scissors,
  ShieldAlert,
} from 'lucide-react';
import { pieceStatusLabelBn, toBnDigits } from '../../domain/format';
import {
  CustodyItem,
  Fabric,
  MeasurementRecord,
  OrderRecord,
  PaymentEntry,
  RollRecord,
} from '../../domain/types';
import { tailorService } from '../../services';
import { findEmployeeByRole, isStaffRole } from '../../services/roleData';
import { useApp } from '../../state/AppContext';
import { DemoNotice } from '../DesignPrimitives';
import { DeskPrintModal } from '../desk/DeskPrintModal';
import { MeasurementVerifyPanel } from '../desk/MeasurementVerifyPanel';
import { InventoryFormsPanel } from '../desk/InventoryFormsPanel';
import { getDeskPermissions } from '../desk/deskHelpers';
import { ErpWorkspace } from '../erp/ErpWorkspace';
import { EmployeeDemoQueuePanel } from '../demo/EmployeeDemoQueuePanel';
import { RoleOverviewStrip } from '../demo/RoleOverviewStrip';

type EmployeeTab = 'tasks' | 'measurements' | 'custody';

/**
 * বসুন্ধরা টেইলার্স — এমপ্লয়ি ওয়েব ওয়ার্কস্পেস (/employee)
 * RBAC: কেবল অনুমোদিত কর্মী। অ্যাডমিন সিক্রেট, সরবরাহকারীর হিসাব বা অন্য শাখার সংবেদনশীল তথ্য দেখানো হয় না।
 */
export function EmployeeDashboardSection() {
  const { session, navigate, logout, showToast } = useApp();
  const [tab, setTab] = useState<EmployeeTab>('tasks');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>([]);
  const [dimensionLabels, setDimensionLabels] = useState<Record<string, string>>({});
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [rolls, setRolls] = useState<RollRecord[]>([]);
  const [custody, setCustody] = useState<CustodyItem[]>([]);

  const [printState, setPrintState] = useState<{
    mode: 'job-card' | 'receipt';
    order: OrderRecord;
    payment: PaymentEntry | null;
  } | null>(null);
  const printReturnRef = useRef<HTMLElement | null>(null);
  const loadSeq = useRef(0);

  const allowed = isStaffRole(session.role);
  const permissions = useMemo(() => getDeskPermissions(session.role), [session.role]);
  const employeeProfile = useMemo(() => findEmployeeByRole(session.role), [session.role]);

  const loadWorkspace = useCallback(async () => {
    if (!allowed) return;
    const seq = (loadSeq.current += 1);
    setLoading(true);
    setError(null);
    try {
      const [ord, ms, fab, rl, cu, pTpl, jTpl, pjTpl] = await Promise.all([
        tailorService.listAllOrders(),
        tailorService.listMeasurements(),
        tailorService.listFabrics(),
        tailorService.listRolls(),
        tailorService.listCustody(),
        tailorService.getMeasurementTemplate('panjabi'),
        tailorService.getMeasurementTemplate('jubba'),
        tailorService.getMeasurementTemplate('pajama'),
      ]);
      if (loadSeq.current !== seq) return;
      const map: Record<string, string> = {};
      for (const tpl of [pTpl, jTpl, pjTpl]) {
        for (const dim of tpl.dimensions) map[dim.code] = dim.labelBn;
      }
      setOrders(ord);
      setMeasurements(ms);
      setDimensionLabels(map);
      setFabrics(fab);
      setRolls(rl);
      setCustody(cu);
    } catch {
      if (loadSeq.current !== seq) return;
      setError('কর্মীর কাজের তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      if (loadSeq.current === seq) setLoading(false);
    }
  }, [allowed]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  if (!allowed) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center space-y-5">
        <div className="border border-danger/40 bg-danger-soft rounded-[14px] p-8 space-y-4">
          <ShieldAlert className="w-10 h-10 text-danger mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-ink">এমপ্লয়ি অনুমতি প্রয়োজন</h1>
          <p className="text-sm text-ink-muted">
            এই পাতাটি কেবল বসুন্ধরা টেইলার্সের কর্মীদের জন্য (<span className="font-mono text-ink">employee@gmail.com</span> / পিন <span className="font-mono text-ink">1234</span>)।
          </p>
          <button
            type="button"
            onClick={() => navigate('/login?next=/employee')}
            className="bt-btn-lift bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            এমপ্লয়ি হিসেবে প্রবেশ করুন
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-8 md:py-10 space-y-6 bt-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-forest tracking-wide">
            এমপ্লয়ি ওয়ার্কস্পেস • সীমিত RBAC ভিউ (অ্যাডমিন সিক্রেট গোপন)
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">
            {employeeProfile?.nameBn ?? session.displayName}
          </h1>
          <p className="text-sm text-ink-muted">
            {employeeProfile?.designationBn ?? session.roleLabelBn} · {employeeProfile?.branchBn ?? 'দোকান'} · {employeeProfile?.shiftBn ?? ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            className="inline-flex items-center gap-1.5 border border-line-strong bg-ivory-surface hover:border-forest text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>রিফ্রেশ</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              showToast('এমপ্লয়ি প্যানেল থেকে বের হয়েছেন');
              navigate('/login');
            }}
            className="inline-flex items-center gap-1.5 border border-line-strong bg-ivory-surface hover:border-danger hover:text-danger text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>বের হন</span>
          </button>
        </div>
      </div>

      {/* কর্মীর সারসংক্ষেপ */}
      {employeeProfile && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="bt-card-hover border border-line rounded-[14px] bg-ivory-surface p-3.5 sm:p-5">
            <div className="text-xs text-ink-muted">এই সপ্তাহে সম্পন্ন</div>
            <div className="text-lg sm:text-2xl font-bold text-forest tabular-nums mt-1">
              {toBnDigits(employeeProfile.completedThisWeek)} / {toBnDigits(employeeProfile.weeklyCapacityPieces)} পিস
            </div>
          </div>
          <div className="bt-card-hover border border-line rounded-[14px] bg-ivory-surface p-3.5 sm:p-5">
            <div className="text-xs text-ink-muted">অপেক্ষমাণ কাজ</div>
            <div className="text-lg sm:text-2xl font-bold text-ink tabular-nums mt-1">
              {toBnDigits(employeeProfile.pendingTasksCount)}টি
            </div>
          </div>
          <div className="bt-card-hover col-span-2 sm:col-span-1 border border-line rounded-[14px] bg-ivory-surface p-3.5 sm:p-5">
            <div className="text-xs text-ink-muted">দায়িত্বের ক্ষেত্র</div>
            <div className="text-sm font-semibold text-ink mt-1">{employeeProfile.specialtyBn}</div>
          </div>
        </div>
      )}

      <RoleOverviewStrip variant="employee" />

      {/* ট্যাব */}
      <nav aria-label="এমপ্লয়ি বিভাগ" className="bt-mobile-scroll-x sm:flex sm:flex-wrap gap-2 border-b border-line pb-3">
        {[
          { id: 'tasks' as const, labelBn: 'পিসভিত্তিক কাজ ও চেকলিস্ট' },
          { id: 'measurements' as const, labelBn: 'মাপ যাচাই প্যানেল' },
          { id: 'custody' as const, labelBn: 'হেফাজত কাপড় ও রোল' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all ${
              tab === item.id
                ? 'bg-forest text-white shadow-sm'
                : 'border border-line bg-ivory-surface text-ink-muted hover:border-forest hover:text-ink'
            }`}
          >
            {item.labelBn}
          </button>
        ))}
      </nav>

      {(error || actionError) && (
        <div role="alert" className="p-3.5 rounded-[10px] border border-danger/40 bg-danger-soft text-danger text-sm">
          {error || actionError}
        </div>
      )}

      {loading ? (
        <div className="h-52 rounded-[14px] bg-forest-soft/50 border border-line animate-pulse" aria-busy="true" />
      ) : (
        <>
          {tab === 'tasks' && (
            <div className="space-y-6">
              <EmployeeDemoQueuePanel />
              <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] lg:grid-cols-[1.4fr_1fr] gap-5 lg:gap-6">
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold text-ink">চলমান পোশাকের তালিকা</h2>
                {orders.map((ord) => (
                  <div key={ord.id} className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-ink">{ord.id} · {ord.customerNameBn}</div>
                        <div className="text-xs text-ink-muted">গ্রাহকের ফোন গোপন রাখা হয়েছে ({ord.customerMobileMasked})</div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          printReturnRef.current = e.currentTarget;
                          setPrintState({ mode: 'job-card', order: ord, payment: null });
                        }}
                        className="inline-flex items-center gap-1.5 border border-forest text-forest hover:bg-forest-soft px-3 min-h-[40px] rounded-[8px] text-xs font-medium cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>কার্যপত্র প্রিন্ট</span>
                      </button>
                    </div>
                    <div className="space-y-2">
                      {ord.pieces.map((pc) => (
                        <div key={pc.id} className="flex flex-wrap items-center justify-between gap-2 border border-line rounded-[10px] p-3 bg-ivory text-xs">
                          <div className="flex items-center gap-2">
                            <Scissors className="w-4 h-4 text-forest" aria-hidden="true" />
                            <div>
                              <span className="font-semibold text-ink">{pc.pieceNo}</span> · {pc.productNameBn} ({pc.wearerNameBn})
                            </div>
                          </div>
                          <span className="font-medium text-forest">{pieceStatusLabelBn(pc.status)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {employeeProfile && (
                <div className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3 h-fit">
                  <h2 className="font-display text-lg font-bold text-ink">আজকের কাজের চেকলিস্ট</h2>
                  <ul className="space-y-2.5">
                    {employeeProfile.dailyChecklistBn.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-ink">
                        <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-1" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              </div>
            </div>
          )}

          {tab === 'measurements' && (
            <MeasurementVerifyPanel
              orders={orders}
              measurements={measurements}
              dimensionLabels={dimensionLabels}
              canVerify={permissions.canVerifyMeasurement}
              roleLabelBn={session.roleLabelBn}
              onVerifyPiece={async (orderId, pieceId, note) => {
                setActionError(null);
                try {
                  await tailorService.verifyPieceMeasurement({ orderId, pieceId, note });
                  showToast('মাপ যাচাই সম্পন্ন হয়েছে');
                  await loadWorkspace();
                } catch (err) {
                  setActionError(err instanceof Error ? err.message : 'মাপ যাচাই করা যায়নি।');
                }
              }}
            />
          )}

          {tab === 'custody' && (
            <InventoryFormsPanel
              orders={orders}
              fabrics={fabrics}
              suppliers={[]}
              rolls={rolls}
              custody={custody}
              permissions={{ ...permissions, canCreateRoll: false, canSeeSuppliers: false, canSeePurchaseRates: false }}
              onRecordCustody={async (input) => {
                await tailorService.recordCustodyItem(input);
                showToast('হেফাজত কাপড় ট্যাগসহ নথিভুক্ত হয়েছে');
                await loadWorkspace();
              }}
              onReturnCustody={async (input) => {
                await tailorService.returnCustodyRemainder(input);
                showToast('অবশিষ্ট কাপড় ফেরত নথিভুক্ত হয়েছে');
                await loadWorkspace();
              }}
              onCreateRoll={async () => {
                throw new Error('নতুন রোল যুক্ত করার অনুমতি কেবল অ্যাডমিনের।');
              }}
              onAdjustRoll={async (input) => {
                await tailorService.adjustRollStock(input);
                showToast('রোলের স্টক হালনাগাদ হয়েছে');
                await loadWorkspace();
              }}
            />
          )}
        </>
      )}

      {printState && (
        <DeskPrintModal
          mode={printState.mode}
          order={printState.order}
          payment={printState.payment}
          dimensionLabels={dimensionLabels}
          returnFocusRef={printReturnRef}
          onClose={() => {
            setPrintState(null);
          }}
        />
      )}

      <ErpWorkspace />

      <DemoNotice />
    </div>
  );
}
