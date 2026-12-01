import type { SupportedLanguageCode } from '@/config/i18n';

export type UserRole = 'customer' | 'admin';
export type UserStatus = 'active' | 'suspended';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  preferredLanguage: SupportedLanguageCode;
  country: string;
  createdAt: string;
  updatedAt: string;
  invitationCount?: number;
}

export type OccasionGroup = 'weddings' | 'birthdays' | 'anniversaries' | 'other';

export interface CategoryDefinition {
  id: string;
  slug: string;
  name: string;
  occasionGroup: OccasionGroup;
  description: string;
  subcategories: string[];
  sortOrder: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PricingTier = 'free' | 'basic' | 'advanced' | 'luxury' | 'ultra-premium';
export type AnimationStyle =
  | 'minimal-fade'
  | 'floral-petals'
  | 'confetti-burst'
  | 'royal-curtain'
  | 'celestial-shimmer'
  | 'parallax-editorial';

export type AnimationComplexity = 'subtle' | 'moderate' | 'cinematic';

export type CulturalTag =
  | 'Indian Traditional'
  | 'Punjabi'
  | 'Sikh'
  | 'Hindu'
  | 'Muslim'
  | 'Christian'
  | 'Jain'
  | 'Buddhist'
  | 'Western'
  | 'European'
  | 'Middle Eastern'
  | 'South Asian'
  | 'East Asian'
  | 'African-inspired'
  | 'Minimalist International'
  | 'Modern Luxury'
  | 'Contemporary';

export interface TemplatePalette {
  background: string;
  surface: string;
  primary: string;
  accent: string;
  text: string;
  mutedText: string;
  border: string;
}

export interface TemplateDefinition {
  id: string;
  name: string;
  slug: string;
  description: string;
  occasionGroup: OccasionGroup;
  categorySlug: string;
  culturalTags: CulturalTag[];
  countries: string[];
  languages: SupportedLanguageCode[];
  colorTheme: string;
  palette: TemplatePalette;
  previewImageUrl: string;
  previewVideoNote?: string;
  tier: PricingTier;
  priceInr: number;
  promotionalPriceInr?: number | null;
  isFree: boolean;
  animationStyle: AnimationStyle;
  animationComplexity: AnimationComplexity;
  featureList: string[];
  supportedFields: string[];
  supportsMultiFunction: boolean;
  supportsPdfExport: boolean;
  maxPhotos: number;
  active: boolean;
  isTrending: boolean;
  isFeatured: boolean;
  purchaseCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WeddingFunction {
  id: string;
  name: string; // e.g., Roka, Mehndi, Haldi, Sangeet, Anand Karaj, Nikah, Reception
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  venue: string;
  description: string;
}

export interface PhotoAsset {
  id: string;
  role: 'hero' | 'couple' | 'gallery' | 'background';
  storagePath: string;
  url: string;
  thumbnailUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  width: number;
  height: number;
  position: { x: number; y: number; scale: number };
  order: number;
  uploadedAt: string;
}

export interface InvitationDesignConfig {
  language: SupportedLanguageCode;
  customAccentHex?: string;
  animationEnabled: boolean;
  musicEnabled: boolean;
  religiousMotifLabel: string; // User customizable greeting / sacred heading (e.g. "|| Shri Ganeshaya Namah ||", "Bismillah-ir-Rahman-ir-Rahim", "Ek Onkar", or none)
  fontStyle: 'editorial-serif' | 'modern-sans';
}

export type InvitationStatus = 'draft' | 'published' | 'expired' | 'disabled';

export interface InvitationEventDetails {
  title: string;
  occasionGroup: OccasionGroup;
  categorySlug: string;
  ceremonyName: string;
  hostName: string;
  coupleNames?: { partnerOne: string; partnerTwo: string };
  birthdayPersonName?: string;
  birthdayAge?: number;
  birthdayTheme?: string;
  anniversaryYears?: number;
  familyDetails: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  timeZone: string;
  venueName: string;
  fullAddress: string;
  googleMapsLink: string;
  rsvpPhone: string;
  rsvpEmail: string;
  dressCode: string;
  specialInstructions: string;
  customTraditionNotes: string;
  functions: WeddingFunction[];
}

export interface InvitationRecord {
  id: string;
  userId: string;
  templateId: string;
  status: InvitationStatus;
  publicSlug: string | null;
  customShareMessage: string;
  allowSearchIndexing: boolean;
  eventDetails: InvitationEventDetails;
  designConfig: InvitationDesignConfig;
  photos: PhotoAsset[];
  expiresAt: string | null; // ISO UTC
  expiresAtTimestamp: number | null;
  cleanupStatus: 'pending' | 'completed' | 'failed' | 'none';
  lastCleanupError?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  viewCount: number;
}

export interface PublicInvitationView {
  slug: string;
  templateId: string;
  status: InvitationStatus;
  allowSearchIndexing: boolean;
  eventDetails: InvitationEventDetails;
  designConfig: InvitationDesignConfig;
  photos: PhotoAsset[];
  expiresAt: string;
  expiresAtTimestamp: number;
  publishedAt: string;
}

export type PaymentStatus =
  | 'created'
  | 'pending'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export interface PaymentRecord {
  id: string;
  userId: string;
  templateId: string;
  templateName: string;
  invitationId?: string;
  gateway: 'razorpay' | 'stripe';
  orderId: string;
  paymentId?: string;
  signatureVerified: boolean;
  amountInr: number;
  discountInr: number;
  finalAmountInr: number;
  currency: 'INR';
  couponCode?: string;
  status: PaymentStatus;
  webhookEvents: string[];
  createdAt: string;
  updatedAt: string;
}

export interface EntitlementRecord {
  id: string;
  userId: string;
  templateId: string;
  paymentId: string;
  grantedAt: string;
  usedByInvitationId?: string | null;
  reusable: boolean;
  status: 'active' | 'consumed' | 'revoked';
}

export interface CouponRecord {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  maxDiscountInr?: number;
  active: boolean;
  expiresAt: string;
  usageCount: number;
  maxUsage: number;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorRole: UserRole | 'system';
  action: string;
  targetType: 'template' | 'category' | 'pricing' | 'invitation' | 'payment' | 'user' | 'coupon' | 'cleanup' | 'settings';
  targetId: string;
  metadata: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface SystemSettingsRecord {
  id: 'global';
  retentionDaysAfterEvent: number;
  maxPhotosPerInvitation: number;
  maxPhotoBytes: number;
  maxTotalBytesPerInvitation: number;
  enablePublicRegistration: boolean;
  paymentSandboxMode: boolean;
  paidTemplateReusable: boolean;
  tierBasePricesInr: Record<PricingTier, number>;
  updatedAt: string;
  updatedBy: string;
}

export interface CleanupLogRecord {
  id: string;
  invitationId: string;
  publicSlug: string | null;
  deletedStoragePaths: string[];
  status: 'success' | 'partial_failure' | 'failed';
  errorMessage?: string;
  attempts: number;
  executedAt: string;
}
