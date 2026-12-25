'use client';

import { GalleryPageSection } from '../components/gallery/GalleryPageSection';
import { useApp } from '../state/AppContext';

export function GalleryPage() {
  const { navigate } = useApp();
  return <GalleryPageSection onNavigate={navigate} />;
}
