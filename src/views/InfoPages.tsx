'use client';

import { AboutPageSection } from '../components/info/AboutPageSection';
import { ContactPageSection } from '../components/info/ContactPageSection';
import { FaqPageSection } from '../components/info/FaqPageSection';
import { PolicyPageSection } from '../components/info/PolicyPageSection';
import { PolicyDoc } from '../domain/types';
import { useApp } from '../state/AppContext';

export function AboutPage() {
  const { navigate } = useApp();
  return <AboutPageSection onNavigate={navigate} />;
}

export function ContactPage() {
  const { site, navigate } = useApp();
  return <ContactPageSection site={site} onNavigate={navigate} />;
}

export function FaqPage() {
  const { navigate } = useApp();
  return <FaqPageSection onNavigate={navigate} />;
}

export function PolicyPage({ slug }: { slug: PolicyDoc['slug'] }) {
  const { navigate } = useApp();
  return <PolicyPageSection slug={slug} onNavigate={navigate} />;
}
