export type SocialChannelId = 'whatsapp' | 'facebook' | 'instagram' | 'linkedin';

export interface SocialChannelConfig {
  id: SocialChannelId;
  labelBn: string;
  labelEn: string;
  subBn: string;
  subEn: string;
  url: string | null;
  verified: boolean;
  accentHex: string;
}

/**
 * Validates that external social URLs strictly use HTTPS before rendering outbound links.
 */
export function sanitizeSocialUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Configurable official social channels for Bashundhara Fabrics & Tailors.
 * Missing URLs remain safely unconfigured (`null`) so other UI work is never blocked.
 * Facebook ID `61571978537828` is marked pending verification per project governance.
 */
export function getSocialChannels(): SocialChannelConfig[] {
  const whatsappUrl = sanitizeSocialUrl(process.env.NEXT_PUBLIC_SOCIAL_WHATSAPP_URL);
  const facebookUrl = sanitizeSocialUrl(
    process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL ??
      'https://www.facebook.com/profile.php?id=61571978537828',
  );
  const instagramUrl = sanitizeSocialUrl(process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL);
  const linkedinUrl = sanitizeSocialUrl(process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN_URL);

  return [
    {
      id: 'whatsapp',
      labelBn: 'হোয়াটসঅ্যাপ',
      labelEn: 'WhatsApp',
      subBn: whatsappUrl ? 'সরাসরি বার্তা পাঠান' : 'শীঘ্রই যুক্ত হচ্ছে',
      subEn: whatsappUrl ? 'Direct inquiry chat' : 'Configurable link pending',
      url: whatsappUrl,
      verified: false,
      accentHex: '#1d7a47',
    },
    {
      id: 'facebook',
      labelBn: 'ফেসবুক পেজ',
      labelEn: 'Facebook Page',
      subBn: 'ID: 61571978537828 (যাচাইসাপেক্ষ)',
      subEn: 'ID: 61571978537828 (pending check)',
      url: facebookUrl,
      verified: false,
      accentHex: '#1d4f8a',
    },
    {
      id: 'instagram',
      labelBn: 'ইনস্টাগ্রাম',
      labelEn: 'Instagram',
      subBn: instagramUrl ? 'লুকবুক ও নতুন কালেকশন' : 'শীঘ্রই যুক্ত হচ্ছে',
      subEn: instagramUrl ? 'Lookbook & new drops' : 'Configurable link pending',
      url: instagramUrl,
      verified: false,
      accentHex: '#9a3b64',
    },
    {
      id: 'linkedin',
      labelBn: 'লিঙ্কডইন',
      labelEn: 'LinkedIn',
      subBn: linkedinUrl ? 'করপোরেট ও ইউনিফর্ম অর্ডার' : 'শীঘ্রই যুক্ত হচ্ছে',
      subEn: linkedinUrl ? 'Corporate & uniform inquiry' : 'Configurable link pending',
      url: linkedinUrl,
      verified: false,
      accentHex: '#1b5f87',
    },
  ];
}
