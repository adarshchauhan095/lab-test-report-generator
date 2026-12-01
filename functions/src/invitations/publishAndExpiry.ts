import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { generateCryptoSlug } from '../shared/security';

export const publishInvitation = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const { invitationId } = request.data as { invitationId?: string };
  if (!invitationId) {
    throw new HttpsError('invalid-argument', 'invitationId required.');
  }

  const db = admin.firestore();
  const invRef = db.collection('invitations').doc(invitationId);
  const invSnap = await invRef.get();
  if (!invSnap.exists) {
    throw new HttpsError('not-found', 'Invitation not found.');
  }
  const inv = invSnap.data()!;
  if (inv.userId !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'Cannot publish an invitation you do not own.');
  }

  const tplSnap = await db.collection('templates').doc(inv.templateId).get();
  if (!tplSnap.exists || !tplSnap.data()!.active) {
    throw new HttpsError('failed-precondition', 'Template is not available.');
  }
  const tpl = tplSnap.data()!;

  // Strict server-side entitlement check
  if (!tpl.isFree && tpl.priceInr > 0) {
    const entSnap = await db
      .collection('entitlements')
      .where('userId', '==', request.auth.uid)
      .where('templateId', '==', tpl.id)
      .where('status', '==', 'active')
      .limit(1)
      .get();
    if (entSnap.empty) {
      throw new HttpsError('permission-denied', 'Premium template entitlement required before publishing.');
    }
    const entDoc = entSnap.docs[0];
    if (!entDoc.data().reusable) {
      await entDoc.ref.update({ status: 'consumed', usedByInvitationId: invitationId });
    }
  }

  const slug = inv.publicSlug || generateCryptoSlug(16);
  const now = new Date().toISOString();
  const updated = {
    ...inv,
    status: 'published',
    publicSlug: slug,
    cleanupStatus: 'pending',
    publishedAt: inv.publishedAt || now,
    updatedAt: now,
  };

  await invRef.update({
    status: 'published',
    publicSlug: slug,
    cleanupStatus: 'pending',
    publishedAt: updated.publishedAt,
    updatedAt: now,
  });

  // Public projection strips userId and owner PII
  await db.collection('publicInvitations').doc(slug).set({
    slug,
    templateId: inv.templateId,
    status: 'published',
    allowSearchIndexing: Boolean(inv.allowSearchIndexing),
    eventDetails: inv.eventDetails,
    designConfig: inv.designConfig,
    photos: inv.photos || [],
    expiresAt: inv.expiresAt,
    expiresAtTimestamp: inv.expiresAtTimestamp,
    publishedAt: updated.publishedAt,
  });

  return { invitation: updated };
});

async function executeExpirationBatchCleanup(): Promise<{ cleanedCount: number }> {
  const db = admin.firestore();
  const bucket = admin.storage().bucket();
  const nowMs = Date.now();

  const expiredSnap = await db
    .collection('invitations')
    .where('status', '==', 'published')
    .where('expiresAtTimestamp', '<=', nowMs)
    .limit(50)
    .get();

  let cleanedCount = 0;

  for (const docSnap of expiredSnap.docs) {
    const inv = docSnap.data();
    const deletedPaths: string[] = [];
    let status: 'success' | 'partial_failure' | 'failed' = 'success';
    let errorMessage = '';

    try {
      const photos: Array<{ storagePath?: string }> = inv.photos || [];
      for (const p of photos) {
        if (p.storagePath) {
          await bucket.file(p.storagePath).delete({ ignoreNotFound: true });
          deletedPaths.push(p.storagePath);
        }
      }
      // Also delete entire prefix folder safely
      await bucket.deleteFiles({ prefix: `invitations/${inv.userId}/${inv.id}/`, force: true });

      if (inv.publicSlug) {
        await db.collection('publicInvitations').doc(inv.publicSlug).delete();
      }

      await docSnap.ref.update({
        status: 'expired',
        photos: [],
        cleanupStatus: 'completed',
        updatedAt: new Date().toISOString(),
      });
      cleanedCount++;
    } catch (err: any) {
      status = 'failed';
      errorMessage = err?.message || 'Storage cleanup error';
      await docSnap.ref.update({
        cleanupStatus: 'failed',
        lastCleanupError: errorMessage,
        updatedAt: new Date().toISOString(),
      });
    }

    await db.collection('cleanupLogs').add({
      invitationId: inv.id,
      publicSlug: inv.publicSlug || null,
      deletedStoragePaths: deletedPaths,
      status,
      errorMessage: errorMessage || null,
      attempts: 1,
      executedAt: new Date().toISOString(),
    });
  }

  return { cleanedCount };
}

export const scheduledInvitationExpiration = onSchedule('every 60 minutes', async () => {
  await executeExpirationBatchCleanup();
});

export const runManualExpirationCleanup = onCall(async (request) => {
  if (!request.auth?.token?.admin) {
    throw new HttpsError('permission-denied', 'Admin privileges required.');
  }
  return executeExpirationBatchCleanup();
});

export const deleteInvitationAndAssets = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const { invitationId } = request.data as { invitationId?: string };
  if (!invitationId) throw new HttpsError('invalid-argument', 'invitationId required.');

  const db = admin.firestore();
  const invRef = db.collection('invitations').doc(invitationId);
  const invSnap = await invRef.get();
  if (!invSnap.exists) return;

  const inv = invSnap.data()!;
  if (inv.userId !== request.auth.uid && !request.auth.token.admin) {
    throw new HttpsError('permission-denied', 'Unauthorized deletion attempt.');
  }

  const bucket = admin.storage().bucket();
  await bucket.deleteFiles({ prefix: `invitations/${inv.userId}/${inv.id}/`, force: true });

  if (inv.publicSlug) {
    await db.collection('publicInvitations').doc(inv.publicSlug).delete();
  }
  await invRef.delete();
});
