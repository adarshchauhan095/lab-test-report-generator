import type { CouponRecord, TemplateDefinition } from '@/types/domain';

export interface OrderQuote {
  basePriceInr: number;
  discountInr: number;
  finalAmountInr: number;
  couponCode?: string;
}

export interface PaymentCheckoutRequest {
  orderId: string;
  amountInr: number;
  currency: 'INR';
  templateName: string;
  userEmail: string;
  userName: string;
  razorpayKeyId: string;
}

export interface PaymentCheckoutResult {
  gateway: 'razorpay' | 'stripe';
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface PaymentGatewayAdapter {
  gatewayName: 'razorpay' | 'stripe';
  openCheckout(req: PaymentCheckoutRequest): Promise<PaymentCheckoutResult>;
}

/**
 * Authoritative price calculation helper (used identically in backend Cloud Functions).
 */
export function calculateTrustedPrice(
  template: Pick<TemplateDefinition, 'priceInr' | 'promotionalPriceInr' | 'isFree'>,
  coupon?: CouponRecord | null,
  todayStr = new Date().toISOString().slice(0, 10)
): OrderQuote {
  if (template.isFree || template.priceInr <= 0) {
    return { basePriceInr: 0, discountInr: 0, finalAmountInr: 0 };
  }

  const effectiveBase =
    template.promotionalPriceInr !== null &&
    template.promotionalPriceInr !== undefined &&
    template.promotionalPriceInr >= 0 &&
    template.promotionalPriceInr < template.priceInr
      ? template.promotionalPriceInr
      : template.priceInr;

  if (!coupon || !coupon.active || coupon.expiresAt < todayStr || coupon.usageCount >= coupon.maxUsage) {
    return {
      basePriceInr: effectiveBase,
      discountInr: 0,
      finalAmountInr: effectiveBase,
    };
  }

  let discountInr = 0;
  if (coupon.discountType === 'percent') {
    discountInr = Math.round((effectiveBase * coupon.discountValue) / 100);
    if (coupon.maxDiscountInr !== undefined && coupon.maxDiscountInr > 0) {
      discountInr = Math.min(discountInr, coupon.maxDiscountInr);
    }
  } else {
    discountInr = coupon.discountValue;
  }

  discountInr = Math.min(discountInr, effectiveBase);

  return {
    basePriceInr: effectiveBase,
    discountInr,
    finalAmountInr: Math.max(0, effectiveBase - discountInr),
    couponCode: coupon.code,
  };
}

/**
 * Razorpay Browser SDK Adapter (never stores Razorpay key secret on frontend).
 */
export class RazorpayGatewayAdapter implements PaymentGatewayAdapter {
  gatewayName = 'razorpay' as const;

  async openCheckout(req: PaymentCheckoutRequest): Promise<PaymentCheckoutResult> {
    const win = window as unknown as {
      Razorpay?: new (opts: Record<string, unknown>) => { open(): void };
    };

    if (typeof window !== 'undefined' && win.Razorpay && req.razorpayKeyId) {
      return new Promise((resolve, reject) => {
        const instance = new win.Razorpay!({
          key: req.razorpayKeyId,
          amount: req.amountInr * 100,
          currency: req.currency,
          name: 'InviteStudio',
          description: `Template: ${req.templateName}`,
          order_id: req.orderId,
          prefill: {
            name: req.userName,
            email: req.userEmail,
          },
          handler: (resp: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
            resolve({
              gateway: 'razorpay',
              orderId: resp.razorpay_order_id,
              paymentId: resp.razorpay_payment_id,
              signature: resp.razorpay_signature,
            });
          },
          modal: {
            ondismiss: () => reject(new Error('Payment window closed by user')),
          },
        });
        instance.open();
      });
    }

    throw new Error('Razorpay checkout script or public key ID unavailable in this browser session');
  }
}

/**
 * Stripe adapter stub demonstrating multi-gateway extensibility.
 */
export class StripeGatewayAdapterStub implements PaymentGatewayAdapter {
  gatewayName = 'stripe' as const;

  async openCheckout(): Promise<PaymentCheckoutResult> {
    throw new Error('Stripe adapter is reserved for future activation via Cloud Functions PaymentIntents.');
  }
}
