'use client';

import { CustomOrderPageSection } from '../components/custom-order/CustomOrderPageSection';
import { MeasurePageSection } from '../components/custom-order/MeasurePageSection';
import { MeasurementGuidePageSection } from '../components/custom-order/MeasurementGuidePageSection';

export function CustomOrderPage() {
  return <CustomOrderPageSection />;
}

export function MeasurementGuidePage() {
  return <MeasurementGuidePageSection />;
}

export function MeasurePage() {
  return <MeasurePageSection />;
}
