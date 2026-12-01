import { z } from 'zod';
import { BRAND_CONFIG } from '@/config/brand';

const DANGEROUS_HTML_REGEX = /<\s*script|javascript:|onerror\s*=|onload\s*=|<\s*iframe|<\s*object/i;

export const safeString = (maxLength: number, minLength = 0) =>
  z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length >= minLength, { message: `Must be at least ${minLength} characters` })
    .refine((v) => v.length <= maxLength, { message: `Must not exceed ${maxLength} characters` })
    .refine((v) => !DANGEROUS_HTML_REGEX.test(v), {
      message: 'Input contains disallowed markup or script content',
    });

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format')
  .refine((val) => {
    const [y, m, d] = val.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }, 'Invalid calendar date');

export const time24Schema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use 24-hour HH:mm format');

export const optionalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Enter a valid http(s) URL');

export const weddingFunctionSchema = z
  .object({
    id: safeString(64, 1),
    name: safeString(80, 1),
    date: isoDateSchema,
    startTime: time24Schema,
    endTime: time24Schema,
    venue: safeString(200, 1),
    description: safeString(500, 0),
  })
  .refine((fn) => fn.startTime < fn.endTime, {
    message: 'Function end time must be after start time',
    path: ['endTime'],
  });

export const eventDetailsSchema = z
  .object({
    title: safeString(160, 2),
    occasionGroup: z.enum(['weddings', 'birthdays', 'anniversaries', 'other']),
    categorySlug: safeString(80, 1),
    ceremonyName: safeString(100, 0),
    hostName: safeString(140, 2),
    coupleNames: z
      .object({
        partnerOne: safeString(80, 0),
        partnerTwo: safeString(80, 0),
      })
      .optional(),
    birthdayPersonName: safeString(100, 0).optional(),
    birthdayAge: z.number().int().min(0).max(130).optional(),
    birthdayTheme: safeString(100, 0).optional(),
    anniversaryYears: z.number().int().min(1).max(120).optional(),
    familyDetails: safeString(400, 0),
    description: safeString(1000, 0),
    date: isoDateSchema,
    startTime: time24Schema,
    endTime: time24Schema,
    timeZone: safeString(64, 2),
    venueName: safeString(180, 2),
    fullAddress: safeString(400, 2),
    googleMapsLink: optionalUrlSchema,
    rsvpPhone: safeString(30, 0),
    rsvpEmail: z
      .string()
      .trim()
      .max(120)
      .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Invalid email address'),
    dressCode: safeString(140, 0),
    specialInstructions: safeString(500, 0),
    customTraditionNotes: safeString(500, 0),
    functions: z.array(weddingFunctionSchema).max(10),
  })
  .refine((data) => data.startTime < data.endTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

export function validateFutureEventDate(dateStr: string, allowPastForDemo = false): { valid: boolean; reason?: string } {
  const parsed = isoDateSchema.safeParse(dateStr);
  if (!parsed.success) {
    return { valid: false, reason: parsed.error.issues[0]?.message || 'Invalid date' };
  }
  if (allowPastForDemo) return { valid: true };
  const todayStr = new Date().toISOString().slice(0, 10);
  if (dateStr < todayStr) {
    return { valid: false, reason: 'Event date cannot be in the past for publishing' };
  }
  return { valid: true };
}

export const authSignUpSchema = z
  .object({
    fullName: safeString(120, 2),
    email: z.string().trim().email('Valid email required').max(150),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .refine((p) => /[A-Z]/.test(p) && /[0-9]/.test(p), {
        message: 'Include at least 1 uppercase letter and 1 number',
      }),
    confirmPassword: z.string(),
    acceptedPrivacy: z.literal(true, { message: 'Consent to privacy policy is required' }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const authLoginSchema = z.object({
  email: z.string().trim().email('Valid email required'),
  password: z.string().min(1, 'Password is required'),
});

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;

export const photoMetadataSchema = z.object({
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(BRAND_CONFIG.limits.maxFileSizeBytes),
  width: z.number().int().positive().max(BRAND_CONFIG.limits.maxImageDimensionPx),
  height: z.number().int().positive().max(BRAND_CONFIG.limits.maxImageDimensionPx),
});

export const couponSchema = z.object({
  code: safeString(24, 3).transform((s) => s.toUpperCase().replace(/[^A-Z0-9_-]/g, '')),
  discountType: z.enum(['percent', 'flat']),
  discountValue: z.number().positive(),
  maxDiscountInr: z.number().nonnegative().optional(),
  expiresAt: isoDateSchema,
  maxUsage: z.number().int().positive(),
  active: z.boolean(),
});

export const categorySchema = z.object({
  name: safeString(80, 2),
  slug: safeString(80, 2).transform((s) => s.toLowerCase().replace(/[^a-z0-9-]/g, '-')),
  occasionGroup: z.enum(['weddings', 'birthdays', 'anniversaries', 'other']),
  description: safeString(300, 0),
  subcategories: z.array(safeString(60, 1)).max(30),
  sortOrder: z.number().int().min(0).max(9999),
  active: z.boolean(),
});
