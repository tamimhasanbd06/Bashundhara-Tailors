'use client';

import { LoginPageSection } from '../components/account/LoginPageSection';

export function LoginPage({
  defaultRoleGroup = 'customer',
}: {
  defaultRoleGroup?: 'all' | 'admin' | 'employee' | 'customer';
}) {
  return <LoginPageSection defaultRoleGroup={defaultRoleGroup} />;
}
