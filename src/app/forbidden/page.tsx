'use client';

import { GlobalErrorView } from '../../components/errors/GlobalErrorView';

export default function ForbiddenPage() {
  return <GlobalErrorView kind="403" />;
}
