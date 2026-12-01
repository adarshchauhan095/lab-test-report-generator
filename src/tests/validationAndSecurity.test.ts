import { describe, it, expect } from 'vitest';
import {
  eventDetailsSchema,
  isoDateSchema,
  validateFutureEventDate,
} from '@/schemas/validation';
import { detectMagicMimeType } from '@/utils/imageProcessor';
import { generateSecureSlug, generateWhatsAppShareUrl, sanitizeText } from '@/utils/security';
import { calculateTrustedPrice } from '@/services/paymentAdapter';
import { createSampleEventDetails, INITIAL_COUPONS } from '@/data/seedCatalog';

describe('Validation & Security Guardrails', () => {
  it('rejects invalid calendar dates such as Feb 30', () => {
    expect(isoDateSchema.safeParse('2027-02-30').success).toBe(false);
    expect(isoDateSchema.safeParse('2028-02-29').success).toBe(true); // leap year
  });

  it('rejects past dates for live publishing and enforces start before end time', () => {
    expect(validateFutureEventDate('2020-01-01', false).valid).toBe(false);

    const sample = createSampleEventDetails('birthdays');
    sample.startTime = '21:00';
    sample.endTime = '18:00';
    const check = eventDetailsSchema.safeParse(sample);
    expect(check.success).toBe(false);
  });

  it('rejects dangerous XSS payloads in text inputs and strips HTML tags cleanly', () => {
    const sample = createSampleEventDetails('other');
    sample.title = '<script>alert(1)</script>Celebration';
    expect(eventDetailsSchema.safeParse(sample).success).toBe(false);

    const sanitized = sanitizeText('<b>Hello</b> Guests');
    expect(sanitized).toBe('Hello Guests');
  });

  it('validates file magic bytes and rejects disguised SVG/HTML files', () => {
    // Disguised SVG payload
    const fakeSvgBytes = new TextEncoder().encode('<svg onload="alert(1)"><circle/></svg>');
    expect(detectMagicMimeType(fakeSvgBytes)).toBeNull();

    // Disguised HTML payload
    const fakeHtmlBytes = new TextEncoder().encode('<!DOCTYPE html><html><script>evil()</script></html>');
    expect(detectMagicMimeType(fakeHtmlBytes)).toBeNull();

    // Valid JPEG magic header (FF D8 FF ...)
    const validJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1]);
    expect(detectMagicMimeType(validJpeg)).toBe('image/jpeg');

    // Valid PNG magic header
    const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
    expect(detectMagicMimeType(validPng)).toBe('image/png');
  });

  it('generates cryptographically random unguessable URL slugs without PII', () => {
    const slugA = generateSecureSlug(16);
    const slugB = generateSecureSlug(16);
    expect(slugA).toHaveLength(16);
    expect(slugA).not.toBe(slugB);
    expect(/^[A-Za-z0-9]+$/.test(slugA)).toBe(true);
  });

  it('properly encodes WhatsApp sharing URLs', () => {
    const share = generateWhatsAppShareUrl('https://invitestudio.app/#/i/AbC9xK', 'Join us!');
    expect(share.startsWith('https://wa.me/?text=')).toBe(true);
    expect(share).toContain(encodeURIComponent('https://invitestudio.app/#/i/AbC9xK'));
  });

  it('computes authoritative prices with coupon caps and ignores free templates', () => {
    const freeQuote = calculateTrustedPrice({ priceInr: 0, isFree: true }, INITIAL_COUPONS[0]);
    expect(freeQuote.finalAmountInr).toBe(0);

    const paidQuote = calculateTrustedPrice({ priceInr: 299, isFree: false }, INITIAL_COUPONS[0]);
    expect(paidQuote.discountInr).toBe(60); // 20% of 299 rounded = 60
    expect(paidQuote.finalAmountInr).toBe(239);
  });
});
