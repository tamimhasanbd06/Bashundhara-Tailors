'use client';

import { GlobalErrorView } from '../components/errors/GlobalErrorView';

export default function NotFound() {
  return <GlobalErrorView kind="404" />;
}
