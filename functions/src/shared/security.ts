import * as crypto from 'crypto';

/**
 * Constant-time Razorpay checkout signature verification:
 * expected = HMAC_SHA256(orderId + "|" + paymentId, RAZORPAY_KEY_SECRET)
 */
export function verifyRazorpayPaymentSignature(
  orderId: string,
  paymentId: string,
  providedSignature: string,
  keySecret: string
): boolean {
  if (!orderId || !paymentId || !providedSignature || !keySecret) return false;
  const payload = `${orderId}|${paymentId}`;
  const expected = crypto.createHmac('sha256', keySecret).update(payload).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(providedSignature, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Constant-time Razorpay Webhook signature verification:
 * expected = HMAC_SHA256(rawBody, RAZORPAY_WEBHOOK_SECRET)
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string | Buffer,
  providedSignature: string,
  webhookSecret: string
): boolean {
  if (!rawBody || !providedSignature || !webhookSecret) return false;
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(providedSignature, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Authoritative backend image signature validator (protects against SVG/HTML/EXE masquerading).
 */
export function validateMagicBytesServer(buffer: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buffer.length < 12) return null;
  const ascii = buffer.subarray(0, 64).toString('ascii').trimStart().toLowerCase();
  if (ascii.startsWith('<svg') || ascii.startsWith('<?xml') || ascii.startsWith('<html') || ascii.startsWith('<!doctype')) {
    return null;
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'image/png';
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function generateCryptoSlug(length = 16): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function calculateAuthoritativePrice(
  priceInr: number,
  promoPriceInr: number | null | undefined,
  isFree: boolean,
  coupon?: {
    active: boolean;
    expiresAt: string;
    usageCount: number;
    maxUsage: number;
    discountType: 'percent' | 'flat';
    discountValue: number;
    maxDiscountInr?: number;
  } | null
): { basePriceInr: number; discountInr: number; finalAmountInr: number } {
  if (isFree || priceInr <= 0) {
    return { basePriceInr: 0, discountInr: 0, finalAmountInr: 0 };
  }

  const base =
    promoPriceInr !== null && promoPriceInr !== undefined && promoPriceInr >= 0 && promoPriceInr < priceInr
      ? promoPriceInr
      : priceInr;

  const todayStr = new Date().toISOString().slice(0, 10);
  if (!coupon || !coupon.active || coupon.expiresAt < todayStr || coupon.usageCount >= coupon.maxUsage) {
    return { basePriceInr: base, discountInr: 0, finalAmountInr: base };
  }

  let discount =
    coupon.discountType === 'percent'
      ? Math.round((base * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.discountType === 'percent' && coupon.maxDiscountInr && coupon.maxDiscountInr > 0) {
    discount = Math.min(discount, coupon.maxDiscountInr);
  }
  discount = Math.min(discount, base);

  return {
    basePriceInr: base,
    discountInr: discount,
    finalAmountInr: Math.max(0, base - discount),
  };
}
