export interface BrandConfig {
  productName: string;
  tagline: string;
  heroHeadline: string;
  heroSubheading: string;
  legalEntity: string;
  supportEmail: string;
  privacyEmail: string;
  contactPhone: string;
  headquarters: string;
  colors: {
    primary: string;
    primaryHex: string;
    accent: string;
    accentHex: string;
    surfaceHex: string;
    inkHex: string;
  };
  social: {
    instagram: string;
    twitter: string;
    youtube: string;
  };
  limits: {
    maxPhotosPerInvitation: number;
    maxFileSizeBytes: number;
    maxTotalBytesPerInvitation: number;
    maxImageDimensionPx: number;
    defaultRetentionDaysAfterEvent: number;
    freeEntitlementReusable: boolean;
    paidEntitlementReusablePolicy: 'single-use' | 'reusable';
  };
  defaultLocale: string;
  defaultCurrency: 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED';
}

export const BRAND_CONFIG: BrandConfig = {
  productName: 'InviteStudio',
  tagline: 'Crafted Digital Invitations for Every Celebration',
  heroHeadline: 'Make Every Moment an Invitation Worth Remembering.',
  heroSubheading:
    'Create stunning animated invitations for weddings, birthdays, anniversaries and every special moment. Personalize, share and celebrate.',
  legalEntity: 'InviteStudio Technologies Pvt. Ltd.',
  supportEmail: 'hello@invitestudio.app',
  privacyEmail: 'privacy@invitestudio.app',
  contactPhone: '+91 98100 00000',
  headquarters: 'Bengaluru, Karnataka, India',
  colors: {
    primary: 'rose-900',
    primaryHex: '#881337',
    accent: 'amber-600',
    accentHex: '#d97706',
    surfaceHex: '#faf9f6',
    inkHex: '#1c1917',
  },
  social: {
    instagram: 'https://instagram.com/invitestudio',
    twitter: 'https://x.com/invitestudio',
    youtube: 'https://youtube.com/@invitestudio',
  },
  limits: {
    maxPhotosPerInvitation: 5,
    maxFileSizeBytes: 2 * 1024 * 1024, // 2 MB
    maxTotalBytesPerInvitation: 8 * 1024 * 1024, // 8 MB
    maxImageDimensionPx: 2560,
    defaultRetentionDaysAfterEvent: 7, // Configurable by admin
    freeEntitlementReusable: true,
    paidEntitlementReusablePolicy: 'single-use', // One paid checkout grants 1 published invitation entitlement for that template
  },
  defaultLocale: 'en-IN',
  defaultCurrency: 'INR',
};
