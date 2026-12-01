import * as admin from 'firebase-admin';
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import {
  calculateAuthoritativePrice,
  generateCryptoSlug,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../shared/security';

const razorpayKeyId = defineSecret('RAZORPAY_KEY_ID');
const razorpayKeySecret = defineSecret('RAZORPAY_KEY_SECRET');
const razorpayWebhookSecret = defineSecret('RAZORPAY_WEBHOOK_SECRET');

export const createPaymentOrder = onCall({ secrets: [razorpayKeyId, razorpayKeySecret] }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const { templateId, couponCode } = request.data as { templateId?: string; couponCode?: string };
  if (!templateId) {
    throw new HttpsError('invalid-argument', 'templateId is required.');
  }

  const db = admin.firestore();
  const tplSnap = await db.collection('templates').doc(templateId).get();
  if (!tplSnap.exists) {
    throw new HttpsError('not-found', 'Template not found.');
  }
  const tpl = tplSnap.data()!;
  if (!tpl.active) {
    throw new HttpsError('failed-precondition', 'Template is currently inactive.');
  }
  if (tpl.isFree) {
    throw new HttpsError('failed-precondition', 'Free templates do not require payment.');
  }

  let couponData: any = null;
  if (couponCode) {
    const cSnap = await db.collection('coupons').where('code', '==', couponCode.trim().toUpperCase()).limit(1).get();
    if (!cSnap.empty) {
      couponData = { id: cSnap.docs[0].id, ...cSnap.docs[0].data() };
    }
  }

  // Strictly compute price on trusted server from Firestore records
  const quote = calculateAuthoritativePrice(tpl.priceInr, tpl.promotionalPriceInr, tpl.isFree, couponData);
  const amountPaise = quote.finalAmountInr * 100;

  // Create Razorpay Order via HTTPS API using server secret
  const authHeader = Buffer.from(`${razorpayKeyId.value()}:${razorpayKeySecret.value()}`).toString('base64');
  const receiptId = `rcpt_${generateCryptoSlug(10)}`;

  const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: receiptId,
      notes: {
        userId: request.auth.uid,
        templateId,
      },
    }),
  });

  if (!rzpResp.ok) {
    throw new HttpsError('internal', 'Failed to initialize payment gateway order.');
  }
  const orderJson = (await rzpResp.json()) as { id: string };
  const now = new Date().toISOString();

  await db.collection('payments').doc(orderJson.id).set({
    id: orderJson.id,
    userId: request.auth.uid,
    templateId,
    templateName: tpl.name,
    gateway: 'razorpay',
    orderId: orderJson.id,
    signatureVerified: false,
    amountInr: quote.basePriceInr,
    discountInr: quote.discountInr,
    finalAmountInr: quote.finalAmountInr,
    currency: 'INR',
    couponCode: couponData?.code || null,
    status: 'created',
    webhookEvents: [],
    createdAt: now,
    updatedAt: now,
  });

  return {
    orderId: orderJson.id,
    amountInr: quote.basePriceInr,
    discountInr: quote.discountInr,
    finalAmountInr: quote.finalAmountInr,
    razorpayKeyId: razorpayKeyId.value(),
  };
});

export const verifyPaymentAndGrantEntitlement = onCall(
  { secrets: [razorpayKeySecret] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Authentication required.');
    }

    const { orderId, paymentId, signature, templateId } = request.data as {
      orderId?: string;
      paymentId?: string;
      signature?: string;
      templateId?: string;
    };

    if (!orderId || !paymentId || !signature || !templateId) {
      throw new HttpsError('invalid-argument', 'Missing required payment verification fields.');
    }

    const isAuthentic = verifyRazorpayPaymentSignature(orderId, paymentId, signature, razorpayKeySecret.value());
    if (!isAuthentic) {
      throw new HttpsError('permission-denied', 'Payment signature verification failed.');
    }

    const db = admin.firestore();
    const paymentRef = db.collection('payments').doc(orderId);
    const settingsSnap = await db.collection('systemSettings').doc('global').get();
    const reusable = Boolean(settingsSnap.data()?.paidTemplateReusable);

    const result = await db.runTransaction(async (tx) => {
      const pSnap = await tx.get(paymentRef);
      if (!pSnap.exists) {
        throw new HttpsError('not-found', 'Order record not found.');
      }
      const pData = pSnap.data()!;
      if (pData.userId !== request.auth!.uid || pData.templateId !== templateId) {
        throw new HttpsError('permission-denied', 'Order identity mismatch.');
      }

      // Idempotency guard: do not duplicate entitlements on replay
      if (pData.status === 'captured') {
        const existingEnt = await db
          .collection('entitlements')
          .where('paymentId', '==', orderId)
          .limit(1)
          .get();
        return { payment: pData, entitlement: existingEnt.docs[0]?.data() };
      }

      // Guard against reused paymentId across different orders
      const dupPayment = await db.collection('payments').where('paymentId', '==', paymentId).limit(1).get();
      if (!dupPayment.empty && dupPayment.docs[0].id !== orderId) {
        throw new HttpsError('already-exists', 'Payment ID already consumed.');
      }

      const now = new Date().toISOString();
      const updatedPayment = {
        ...pData,
        paymentId,
        signatureVerified: true,
        status: 'captured',
        updatedAt: now,
      };
      tx.update(paymentRef, updatedPayment);

      const entId = `ent_${generateCryptoSlug(12)}`;
      const entitlement = {
        id: entId,
        userId: request.auth!.uid,
        templateId,
        paymentId: orderId,
        grantedAt: now,
        reusable,
        status: 'active',
      };
      tx.set(db.collection('entitlements').doc(entId), entitlement);

      const auditRef = db.collection('auditLogs').doc();
      tx.set(auditRef, {
        id: auditRef.id,
        actorUid: request.auth!.uid,
        actorRole: 'customer',
        action: 'PAYMENT_CAPTURED',
        targetType: 'payment',
        targetId: orderId,
        metadata: { templateId, finalAmountInr: pData.finalAmountInr },
        createdAt: now,
      });

      return { payment: updatedPayment, entitlement };
    });

    return result;
  }
);

export const razorpayWebhook = onRequest(
  { secrets: [razorpayWebhookSecret] },
  async (req, res) => {
    const signature = req.headers['x-razorpay-signature'] as string | undefined;
    const rawBody = req.rawBody;

    if (!signature || !rawBody || !verifyRazorpayWebhookSignature(rawBody, signature, razorpayWebhookSecret.value())) {
      res.status(401).send('Invalid webhook signature');
      return;
    }

    const event = req.body as {
      id?: string;
      event?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string; amount?: number } } };
    };

    const entity = event?.payload?.payment?.entity;
    const orderId = entity?.order_id;
    const paymentId = entity?.id;

    if (!orderId) {
      res.status(200).send('Ignored non-order event');
      return;
    }

    const db = admin.firestore();
    const paymentRef = db.collection('payments').doc(orderId);

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(paymentRef);
      if (!snap.exists) return;
      const pData = snap.data()!;
      const events: string[] = pData.webhookEvents || [];
      if (event.id && events.includes(event.id)) {
        return; // Idempotent replay protection
      }

      const nextStatus =
        event.event === 'payment.captured'
          ? 'captured'
          : event.event === 'payment.failed'
          ? 'failed'
          : event.event === 'refund.processed'
          ? 'refunded'
          : pData.status;

      tx.update(paymentRef, {
        paymentId: paymentId || pData.paymentId || null,
        status: nextStatus,
        webhookEvents: event.id ? [...events, event.id] : events,
        updatedAt: new Date().toISOString(),
      });
    });

    res.status(200).json({ ok: true });
  }
);
