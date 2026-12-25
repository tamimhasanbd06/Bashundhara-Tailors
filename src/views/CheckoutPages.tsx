'use client';

import { CartPageSection } from '../components/checkout/CartPageSection';
import { CheckoutPageSection } from '../components/checkout/CheckoutPageSection';
import { ConfirmationPageSection } from '../components/checkout/ConfirmationPageSection';
import { TrackOrderPageSection } from '../components/checkout/TrackOrderPageSection';

export function CartPage() {
  return <CartPageSection />;
}

export function CheckoutPage() {
  return <CheckoutPageSection />;
}

export function ConfirmationPage() {
  return <ConfirmationPageSection />;
}

export function TrackOrderPage() {
  return <TrackOrderPageSection />;
}
