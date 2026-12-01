// @vitest-environment node
import { describe, it, expect } from 'vitest';
import * as crypto from 'crypto';
import {
  calculateAuthoritativePrice,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  validateMagicBytesServer,
} from '../../functions/src/shared/security';

describe('Cloud Functions Payment & Security Verification', () => {
  it('verifies authentic Razorpay payment HMAC-SHA256 signatures and rejects forged signatures', () => {
    const secret = 'rzp_test_secret_xyz123';
    const orderId = 'order_123456';
    const paymentId = 'pay_789012';
    const validSig = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(verifyRazorpayPaymentSignature(orderId, paymentId, validSig, secret)).toBe(true);
    expect(verifyRazorpayPaymentSignature(orderId, 'pay_tampered', validSig, secret)).toBe(false);
    expect(verifyRazorpayPaymentSignature(orderId, paymentId, '000000', secret)).toBe(false);
  });

  it('verifies Razorpay webhook payload HMAC-SHA256 signatures', () => {
    const webhookSecret = 'whsec_test_999';
    const rawBody = JSON.stringify({ id: 'evt_1', event: 'payment.captured' });
    const sig = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

    expect(verifyRazorpayWebhookSignature(rawBody, sig, webhookSecret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(rawBody + 'tamper', sig, webhookSecret)).toBe(false);
  });

  it('validates binary image headers on the server and blocks SVG/HTML spoofing', () => {
    const svgBuf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(validateMagicBytesServer(svgBuf)).toBeNull();

    const webpBuf = Buffer.from([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(validateMagicBytesServer(webpBuf)).toBe('image/webp');
  });

  it('calculates authoritative pricing strictly from server records', () => {
    const result = calculateAuthoritativePrice(199, 149, false, {
      active: true,
      expiresAt: '2029-01-01',
      usageCount: 0,
      maxUsage: 100,
      discountType: 'flat',
      discountValue: 50,
    });
    expect(result.basePriceInr).toBe(149);
    expect(result.discountInr).toBe(50);
    expect(result.finalAmountInr).toBe(99);
  });
});
