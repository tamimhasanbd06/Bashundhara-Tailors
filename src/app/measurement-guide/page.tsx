import { MeasurementGuidePage } from '../../views/CustomOrderPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'মাপ নেওয়ার নির্দেশিকা',
  description: 'পাঞ্জাবি, জুব্বা ও পায়জামার সঠিক মাপ নেওয়ার বাংলা নির্দেশিকা ও ফিতা ধরার নিয়মাবলি।',
  path: '/measurement-guide',
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: 'মাপ নেওয়ার নির্দেশিকা', path: '/measurement-guide' },
        ])}
      />
      <MeasurementGuidePage />
    </>
  );
}
