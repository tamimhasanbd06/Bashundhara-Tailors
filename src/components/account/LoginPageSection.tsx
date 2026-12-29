'use client';

import { FormEvent, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { UserRole } from '../../domain/types';
import { getDictText, localizeApiError, t } from '../../services/i18n';
import { setInMemoryAuthToken } from '../../services/serverSession';
import { useApp } from '../../state/AppContext';
import { Button } from '../DesignPrimitives';
import { CustomInput, sanitizeTextInput } from '../forms';
import { resolvePostLoginTarget } from './accountHelpers';

type LoginRoleTab = 'customer' | 'employee' | 'admin';

function normalizeInitialRole(
  roleGroup?: 'all' | 'admin' | 'employee' | 'customer',
): LoginRoleTab {
  if (roleGroup === 'admin' || roleGroup === 'employee' || roleGroup === 'customer') {
    return roleGroup;
  }
  return 'customer';
}

/**
 * Simplified luxury three-role login card.
 * Customer is selected by default; only ONE active form is rendered at a time.
 * Authentication and RBAC remain strictly enforced server-side via HttpOnly cookies.
 */
export function LoginPageSection({
  defaultRoleGroup = 'customer',
}: {
  defaultRoleGroup?: 'all' | 'admin' | 'employee' | 'customer';
} = {}) {
  const {
    route,
    navigate,
    session,
    loginWithCredentials,
    applyServerSession,
    logout,
    showToast,
    locale,
  } = useApp();

  const [roleTab, setRoleTab] = useState<LoginRoleTab>(() =>
    normalizeInitialRole(defaultRoleGroup),
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTabChange = (nextTab: LoginRoleTab) => {
    if (nextTab === roleTab) return;
    setRoleTab(nextTab);
    setPassword('');
    setShowPassword(false);
    setError(null);
  };

  const roleHint =
    roleTab === 'customer'
      ? getDictText('login', 'hintCustomer', locale)
      : roleTab === 'employee'
        ? getDictText('login', 'hintEmployee', locale)
        : getDictText('login', 'hintAdmin', locale);

  const identifierPlaceholder =
    roleTab === 'customer'
      ? getDictText('login', 'identifierPlaceholderCustomer', locale)
      : roleTab === 'employee'
        ? getDictText('login', 'identifierPlaceholderStaff', locale)
        : getDictText('login', 'identifierPlaceholderAdmin', locale);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const cleanId = sanitizeTextInput(identifier, { maxLength: 120 });
    const cleanPassword = password;
    if (!cleanId || !cleanPassword.trim()) {
      setError(getDictText('login', 'validationMissing', locale));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'include',
        body: JSON.stringify({
          identifier: cleanId,
          password: cleanPassword,
          roleGroup: roleTab,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: {
          id: string;
          role: string;
          role_group: 'admin' | 'employee' | 'customer';
          customer_id?: string;
          name_bn: string;
          redirect_path?: string;
        };
      };

      if (!res.ok || !payload.user) {
        if (res.status === 429) {
          setError(localizeApiError('too many attempts 429', locale));
        } else {
          setError(localizeApiError(payload.error, locale));
        }
        return;
      }

      setInMemoryAuthToken(null);

      let mappedRole: UserRole = 'customer';
      try {
        const nextSession = await loginWithCredentials(cleanId, cleanPassword);
        mappedRole = nextSession.role;
      } catch {
        const rawRole = payload.user.role;
        mappedRole =
          rawRole === 'owner' ||
          rawRole === 'manager' ||
          rawRole === 'master' ||
          rawRole === 'cutting' ||
          rawRole === 'tailor' ||
          rawRole === 'qc' ||
          rawRole === 'cashier' ||
          rawRole === 'delivery' ||
          rawRole === 'customer'
            ? rawRole
            : payload.user.role_group === 'admin'
              ? 'owner'
              : payload.user.role_group === 'employee'
                ? 'tailor'
                : 'customer';
        applyServerSession({
          id: payload.user.id,
          role: mappedRole,
          customerId: payload.user.customer_id,
          displayName: payload.user.name_bn,
          roleLabelBn:
            payload.user.role_group === 'admin'
              ? 'অ্যাডমিন'
              : payload.user.role_group === 'employee'
                ? 'কর্মচারী'
                : 'গ্রাহক',
        });
      }

      const fallback =
        mappedRole === 'customer'
          ? '/account'
          : mappedRole === 'owner' || mappedRole === 'manager'
            ? '/admin'
            : '/employee';
      const safeTarget = resolvePostLoginTarget(route.params.next, mappedRole, fallback);
      navigate(safeTarget);
    } catch {
      setError(getDictText('notifications', 'networkError', locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await logout();
      showToast(getDictText('login', 'signedOutToast', locale));
    } catch {
      setError(getDictText('notifications', 'networkError', locale));
    } finally {
      setSubmitting(false);
    }
  };

  const dashboardTarget =
    session.role === 'customer'
      ? '/account'
      : session.role === 'owner' || session.role === 'manager'
        ? '/admin'
        : '/employee';

  return (
    <div className="min-h-[calc(100dvh-var(--header-height)-40px)] flex items-center justify-center px-4 sm:px-6 py-8 sm:py-14 bg-ivory">
      <div className="w-full max-w-[440px] space-y-5">
        <div className="rounded-[18px] border border-gold-border/75 bg-ivory-surface shadow-[var(--shadow-card)] overflow-hidden">
          <div className="bg-midnight px-6 py-5 text-center border-b border-gold/30">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-forest/70 border border-gold/45 text-gold-light mb-2.5">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-ivory leading-snug">
              {getDictText('login', 'heading', locale)}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-ivory/80">
              {getDictText('login', 'subtitle', locale)}
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Three-Role Switcher: Customer (default) / Employee / Admin */}
            <div
              role="tablist"
              aria-label={t(locale, 'লগইন ভূমিকা নির্বাচন', 'Select login role')}
              className="grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-ivory border border-line"
            >
              {(
                [
                  ['customer', getDictText('login', 'tabCustomer', locale)],
                  ['employee', getDictText('login', 'tabEmployee', locale)],
                  ['admin', getDictText('login', 'tabAdmin', locale)],
                ] as const
              ).map(([tabKey, label]) => {
                const active = roleTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    type="button"
                    role="tab"
                    id={`login-tab-${tabKey}`}
                    aria-selected={active}
                    aria-controls={`login-panel-${tabKey}`}
                    onClick={() => handleTabChange(tabKey)}
                    className={`min-h-[44px] rounded-[9px] text-xs sm:text-sm font-semibold transition-all cursor-pointer active:scale-[0.98] ${
                      active
                        ? 'bg-forest text-ivory shadow-sm'
                        : 'text-ink-muted hover:text-ink hover:bg-ivory-surface'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {session.role !== 'guest' && (
              <div className="rounded-[12px] border border-gold-border/70 bg-forest-soft/50 p-3.5 space-y-2.5">
                <p className="text-xs sm:text-sm text-ink">
                  <span className="text-ink-muted">{getDictText('login', 'alreadySignedIn', locale)}</span>{' '}
                  <strong className="font-semibold">{session.displayName}</strong>
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => navigate(dashboardTarget)}
                    className="flex-1 min-h-[44px] rounded-[10px] bg-forest text-ivory text-xs sm:text-sm font-semibold cursor-pointer hover:bg-forest-hover transition-colors"
                  >
                    {getDictText('login', 'goDashboard', locale)}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleLogout()}
                    className="min-h-[44px] px-4 rounded-[10px] border border-line-strong text-ink text-xs sm:text-sm font-semibold cursor-pointer hover:bg-ivory transition-colors"
                  >
                    {getDictText('login', 'signOut', locale)}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-[10px] border border-danger/35 bg-danger-soft text-danger text-xs sm:text-sm leading-snug"
              >
                {error}
              </div>
            )}

            <div
              role="tabpanel"
              id={`login-panel-${roleTab}`}
              aria-labelledby={`login-tab-${roleTab}`}
              className="space-y-4"
            >
              <p className="text-xs sm:text-sm text-ink-muted leading-snug">
                {roleHint}
              </p>

              <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
                <CustomInput
                  label={getDictText('login', 'identifierLabel', locale)}
                  placeholder={identifierPlaceholder}
                  value={identifier}
                  onValueChange={setIdentifier}
                  clearable
                  required
                  autoComplete="username"
                />

                <div className="relative">
                  <CustomInput
                    label={getDictText('login', 'passwordLabel', locale)}
                    type={showPassword ? 'text' : 'password'}
                    maxLength={128}
                    placeholder={getDictText('login', 'passwordPlaceholder', locale)}
                    value={password}
                    onValueChange={setPassword}
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? getDictText('login', 'hidePassword', locale)
                        : getDictText('login', 'showPassword', locale)
                    }
                    className="absolute right-1.5 bottom-[2px] inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-[8px] text-ink-muted hover:text-ink hover:bg-forest-soft/60 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <Button type="submit" disabled={submitting} className="w-full min-h-[48px]">
                  {submitting
                    ? getDictText('login', 'signingIn', locale)
                    : getDictText('login', 'signIn', locale)}
                </Button>
              </form>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-ink-muted inline-flex items-center justify-center gap-1.5 w-full">
          <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
          <span>{getDictText('login', 'footerDemoHint', locale)}</span>
        </p>
      </div>
    </div>
  );
}
