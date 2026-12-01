import { useState } from 'react';
import { Lock, ShieldCheck, Tag, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { CouponRecord, TemplateDefinition, UserProfile } from '@/types/domain';
import { platformService, isUsingLiveFirebase } from '@/services/platformService';
import { calculateTrustedPrice } from '@/services/paymentAdapter';
import { formatCurrency } from '@/utils/security';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  template: TemplateDefinition;
  onSuccess: () => void;
}

export function CheckoutModal({ isOpen, onClose, user, template, onSuccess }: CheckoutModalProps) {
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const quote = calculateTrustedPrice(template, appliedCoupon);
  const liveFirebase = isUsingLiveFirebase();

  const handleApplyCoupon = async () => {
    setCouponMsg('');
    const found = await platformService.validateCouponCode(couponInput);
    if (!found) {
      setAppliedCoupon(null);
      setCouponMsg('Invalid or expired coupon code. Try WELCOME20');
      return;
    }
    setAppliedCoupon(found);
    setCouponMsg(`Coupon ${found.code} verified!`);
  };

  const handlePay = async (simulateFailure = false) => {
    setError('');
    setProcessing(true);
    try {
      await platformService.purchasePremiumTemplate(user, template.id, appliedCoupon?.code, simulateFailure);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Payment verification failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-stone-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-lg font-bold">Secure Template Checkout</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="p-1 rounded-lg hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm">
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-900">{template.name}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-900">
                {template.tier}
              </span>
            </div>
            <p className="text-xs text-stone-500">
              Entitles account <strong>{user.email}</strong> to publish an invitation with this premium design.
            </p>
          </div>

          {/* Coupon Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" />
              <span>Promo / Coupon Code</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="WELCOME20"
                className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono uppercase"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-4 py-2 rounded-xl border border-stone-300 hover:bg-stone-100 text-xs font-semibold cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponMsg && (
              <p className={`text-xs ${appliedCoupon ? 'text-emerald-700' : 'text-rose-700'}`}>
                {couponMsg}
              </p>
            )}
          </div>

          {/* Authoritative Breakdown */}
          <div className="border-t border-b border-stone-200 py-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Authoritative Catalog Price</span>
              <span>{formatCurrency(quote.basePriceInr)}</span>
            </div>
            {quote.discountInr > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount ({quote.couponCode})</span>
                <span>-{formatCurrency(quote.discountInr)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-stone-900 pt-1">
              <span>Total Payable</span>
              <span>{formatCurrency(quote.finalAmountInr)}</span>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-start gap-2 text-[11px] text-stone-500">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              {liveFirebase
                ? 'Razorpay checkout verifies order pricing and cryptographic HMAC signature strictly on Firebase Cloud Functions.'
                : 'Sandbox Test Mode active: payment verifies authoritative catalog pricing locally and records an auditable transaction before granting entitlement.'}
            </span>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={processing}
              onClick={() => handlePay(false)}
              className="w-full py-3 rounded-xl bg-rose-900 hover:bg-rose-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {processing
                  ? 'Verifying Payment...'
                  : liveFirebase
                  ? `Pay ${formatCurrency(quote.finalAmountInr)} via Razorpay`
                  : `Complete Sandbox Payment (${formatCurrency(quote.finalAmountInr)})`}
              </span>
            </button>

            {!liveFirebase && (
              <button
                type="button"
                disabled={processing}
                onClick={() => handlePay(true)}
                className="w-full py-2 rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-100 text-xs font-medium cursor-pointer"
              >
                Test Payment Failure / Decline Flow
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
