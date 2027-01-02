import { FaqPage } from '../../views/InfoPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildFaqPageJsonLd, buildPageMetadata } from '../../lib/seo';
import { SEO_CONFIG } from '../../lib/seoConfig';

const TITLE = 'সাধারণ প্রশ্নোত্তর (FAQ)';

const FAQ_ENTRIES = [
  {
    question: 'নিজের কাপড় এনে সেলাই করা যাবে?',
    answer:
      'হ্যাঁ, অর্ডারে নিজের কাপড় নির্বাচন করুন। কাপড় জমার পর আলাদা ট্যাগ নম্বরে হিসাব রাখা হবে এবং দোকানের স্টকের সঙ্গে মেশানো হবে না।',
  },
  {
    question: 'কীভাবে মাপ দেব এবং আগের মাপ কোথায় পাব?',
    answer:
      'অনলাইনে নিজে মাপ দিতে পারবেন (নতুন বা আগের সংরক্ষিত মাপ বেছে) অথবা সরাসরি দোকানে এসে মাপ দিতে পারবেন। আগের মাপ দেখতে প্রবেশ করে “আমার মাপ” খুলুন।',
  },
  {
    question: 'সেলাই মজুরি ও কাপড়ের দাম কি আলাদাভাবে হিসাব হয়?',
    answer:
      'হ্যাঁ। কাপড়ের দাম ও সেলাই মজুরি আলাদাভাবে দেখানো হয়। নিজের কাপড় দিলে কেবল সেলাই মজুরি ও নির্বাচিত বাড়তি কাজের খরচ যোগ হয়।',
  },
  {
    question: 'দোকানের এলাকা কোথায়?',
    answer:
      'প্রতিষ্ঠানের যাচাইকৃত এলাকা মাদানী নগর, নারায়ণগঞ্জ সিটি কর্পোরেশনের ৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ।',
  },
];

export const metadata = buildPageMetadata({
  title: TITLE,
  description: 'মাপ দেওয়া, নিজের কাপড়, অর্ডার প্রক্রিয়া, মজুরি ও ডেলিভারি সংক্রান্ত সাধারণ প্রশ্নের উত্তর।',
  path: '/faq',
  ogImage: SEO_CONFIG.ogImages.default,
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: 'হোম', path: '/' },
            { name: TITLE, path: '/faq' },
          ]),
          buildFaqPageJsonLd(FAQ_ENTRIES),
        ]}
      />
      <FaqPage />
    </>
  );
}
