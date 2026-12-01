import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  deleteUser,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';

import { getFirebaseClients } from '@/firebase/client';
import { ensureLocalCatalogSeeded, localDb } from '@/database/localDb';
import { APP_ENV } from '@/config/env';
import type {
  AuditLogRecord,
  CategoryDefinition,
  CleanupLogRecord,
  CouponRecord,
  EntitlementRecord,
  InvitationEventDetails,
  InvitationRecord,
  PaymentRecord,
  PhotoAsset,
  PublicInvitationView,
  SystemSettingsRecord,
  TemplateDefinition,
  UserProfile,
} from '@/types/domain';
import { generateSecureSlug, sanitizeText } from '@/utils/security';
import { computeExpirationTimestamp, isInvitationExpired } from '@/utils/expiration';
import { processAndOptimizePhoto } from '@/utils/imageProcessor';
import { calculateTrustedPrice, RazorpayGatewayAdapter } from './paymentAdapter';

import {
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_SYSTEM_SETTINGS,
  INITIAL_TEMPLATES,
} from '@/data/seedCatalog';

const SESSION_KEY = 'invitestudio_local_session_uid';

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isUsingLiveFirebase(): boolean {
  return APP_ENV.isFirebaseConfigured && getFirebaseClients() !== null;
}

class PlatformService {
  private razorpayAdapter = new RazorpayGatewayAdapter();

  async init(): Promise<void> {
    if (!isUsingLiveFirebase() && hasIndexedDb()) {
      await ensureLocalCatalogSeeded();
    }
  }

  // =========================================================================
  // AUTHENTICATION & ACCOUNT LIFECYCLE
  // =========================================================================

  subscribeAuth(cb: (user: UserProfile | null) => void): () => void {
    const fb = getFirebaseClients();
    if (fb) {
      return onAuthStateChanged(fb.auth, async (firebaseUser) => {
        if (!firebaseUser) {
          cb(null);
          return;
        }
        const profileSnap = await getDoc(doc(fb.db, 'users', firebaseUser.uid));
        if (profileSnap.exists()) {
          cb(profileSnap.data() as UserProfile);
        } else {
          const fresh: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            fullName: firebaseUser.displayName || 'Guest Creator',
            role: 'customer',
            status: 'active',
            emailVerified: firebaseUser.emailVerified,
            preferredLanguage: 'en',
            country: 'India',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await setDoc(doc(fb.db, 'users', firebaseUser.uid), fresh);
          cb(fresh);
        }
      });
    }

    // Local Sandbox auth check
    this.getCurrentUser().then(cb).catch(() => cb(null));
    const listener = () => {
      this.getCurrentUser().then(cb).catch(() => cb(null));
    };
    window.addEventListener('invitestudio-auth-changed', listener);
    return () => window.removeEventListener('invitestudio-auth-changed', listener);
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    const fb = getFirebaseClients();
    if (fb) {
      const fu = fb.auth.currentUser;
      if (!fu) return null;
      const snap = await getDoc(doc(fb.db, 'users', fu.uid));
      return snap.exists() ? (snap.data() as UserProfile) : null;
    }

    await this.init();
    if (!hasIndexedDb()) return null;
    const uid = localStorage.getItem(SESSION_KEY);
    if (!uid) return null;
    const user = await localDb.users.get(uid);
    return user || null;
  }

  async signUp(fullName: string, email: string, password: string): Promise<UserProfile> {
    const cleanName = sanitizeText(fullName);
    const normalizedEmail = email.trim().toLowerCase();
    const fb = getFirebaseClients();

    if (fb) {
      const cred = await createUserWithEmailAndPassword(fb.auth, normalizedEmail, password);
      await sendEmailVerification(cred.user);
      const profile: UserProfile = {
        uid: cred.user.uid,
        email: normalizedEmail,
        fullName: cleanName,
        role: 'customer',
        status: 'active',
        emailVerified: cred.user.emailVerified,
        preferredLanguage: 'en',
        country: 'India',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(fb.db, 'users', cred.user.uid), profile);
      return profile;
    }

    await this.init();
    const existing = await localDb.credentials.where('email').equals(normalizedEmail).first();
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const uid = `usr_${generateSecureSlug(12)}`;
    const now = new Date().toISOString();
    const profile: UserProfile = {
      uid,
      email: normalizedEmail,
      fullName: cleanName,
      role: 'customer',
      status: 'active',
      emailVerified: false,
      preferredLanguage: 'en',
      country: 'India',
      createdAt: now,
      updatedAt: now,
    };

    const passwordHash = await sha256Hex(`${uid}:${password}`);
    await localDb.users.put(profile);
    await localDb.credentials.put({ uid, email: normalizedEmail, passwordHash });
    localStorage.setItem(SESSION_KEY, uid);
    window.dispatchEvent(new Event('invitestudio-auth-changed'));
    return profile;
  }

  async signIn(email: string, password: string): Promise<UserProfile> {
    const normalizedEmail = email.trim().toLowerCase();
    const fb = getFirebaseClients();

    if (fb) {
      const cred = await signInWithEmailAndPassword(fb.auth, normalizedEmail, password);
      const snap = await getDoc(doc(fb.db, 'users', cred.user.uid));
      const profile = snap.data() as UserProfile;
      if (profile?.status === 'suspended') {
        await signOut(fb.auth);
        throw new Error('Your account has been suspended. Please contact support.');
      }
      return profile;
    }

    await this.init();
    const cred = await localDb.credentials.where('email').equals(normalizedEmail).first();
    if (!cred) throw new Error('Invalid email or password.');

    const hash = await sha256Hex(`${cred.uid}:${password}`);
    if (hash !== cred.passwordHash) {
      throw new Error('Invalid email or password.');
    }

    const profile = await localDb.users.get(cred.uid);
    if (!profile) throw new Error('User profile missing.');
    if (profile.status === 'suspended') {
      throw new Error('Your account has been suspended by an administrator.');
    }

    localStorage.setItem(SESSION_KEY, profile.uid);
    window.dispatchEvent(new Event('invitestudio-auth-changed'));
    return profile;
  }

  async signInWithGoogle(): Promise<UserProfile> {
    const fb = getFirebaseClients();
    if (!fb) {
      throw new Error('Google Sign-In requires Firebase project configuration (.env). Use Email/Password in Local Sandbox mode.');
    }
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(fb.auth, provider);
    const snap = await getDoc(doc(fb.db, 'users', cred.user.uid));
    if (snap.exists()) return snap.data() as UserProfile;
    const profile: UserProfile = {
      uid: cred.user.uid,
      email: cred.user.email || '',
      fullName: cred.user.displayName || 'Google User',
      role: 'customer',
      status: 'active',
      emailVerified: cred.user.emailVerified,
      preferredLanguage: 'en',
      country: 'India',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(fb.db, 'users', cred.user.uid), profile);
    return profile;
  }

  /**
   * Local development sandbox session helper for admin inspection (strictly unavailable in live Firebase mode).
   */
  async signInSandboxAdmin(): Promise<UserProfile> {
    if (isUsingLiveFirebase()) {
      throw new Error('Sandbox admin bypass is disabled in Firebase mode. Use Firebase Auth custom claims.');
    }
    await this.init();
    const adminId = 'usr_sandbox_admin';
    const existing = await localDb.users.get(adminId);
    const profile: UserProfile = existing || {
      uid: adminId,
      email: 'admin@invitestudio.local',
      fullName: 'Platform Administrator (Sandbox)',
      role: 'admin',
      status: 'active',
      emailVerified: true,
      preferredLanguage: 'en',
      country: 'India',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await localDb.users.put(profile);
    localStorage.setItem(SESSION_KEY, profile.uid);
    window.dispatchEvent(new Event('invitestudio-auth-changed'));
    return profile;
  }

  async verifyLocalEmail(uid: string): Promise<void> {
    if (isUsingLiveFirebase()) {
      const fb = getFirebaseClients()!;
      if (fb.auth.currentUser) {
        await sendEmailVerification(fb.auth.currentUser);
      }
      return;
    }
    await localDb.users.update(uid, { emailVerified: true, updatedAt: new Date().toISOString() });
    window.dispatchEvent(new Event('invitestudio-auth-changed'));
  }

  async sendPasswordReset(email: string): Promise<void> {
    const fb = getFirebaseClients();
    if (fb) {
      await sendPasswordResetEmail(fb.auth, email.trim());
      return;
    }
    await this.init();
    const exists = await localDb.credentials.where('email').equals(email.trim().toLowerCase()).first();
    if (!exists) {
      // Security practice: return neutrally without leaking existence
      return;
    }
  }

  async updateProfile(uid: string, patch: Partial<Pick<UserProfile, 'fullName' | 'preferredLanguage' | 'country'>>): Promise<void> {
    const cleanPatch = {
      ...(patch.fullName !== undefined ? { fullName: sanitizeText(patch.fullName) } : {}),
      ...(patch.preferredLanguage !== undefined ? { preferredLanguage: patch.preferredLanguage } : {}),
      ...(patch.country !== undefined ? { country: sanitizeText(patch.country) } : {}),
      updatedAt: new Date().toISOString(),
    };
    const fb = getFirebaseClients();
    if (fb) {
      await updateDoc(doc(fb.db, 'users', uid), cleanPatch);
      return;
    }
    await localDb.users.update(uid, cleanPatch);
    window.dispatchEvent(new Event('invitestudio-auth-changed'));
  }

  async signOut(): Promise<void> {
    const fb = getFirebaseClients();
    if (fb) {
      await signOut(fb.auth);
      return;
    }
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event('invitestudio-auth-changed'));
  }

  async deleteCurrentAccount(uid: string): Promise<void> {
    // Delete all user invitations and their photos first
    const userInvitations = await this.listMyInvitations(uid);
    for (const inv of userInvitations) {
      await this.deleteInvitation(inv.id, uid);
    }

    const fb = getFirebaseClients();
    if (fb && fb.auth.currentUser) {
      await deleteUser(fb.auth.currentUser);
      return;
    }
    await localDb.credentials.delete(uid);
    await localDb.users.delete(uid);
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event('invitestudio-auth-changed'));
  }

  // =========================================================================
  // CATALOG: CATEGORIES, TEMPLATES, PRICING & COUPONS
  // =========================================================================

  async listCategories(includeInactive = false): Promise<CategoryDefinition[]> {
    const fb = getFirebaseClients();
    if (fb) {
      const snap = await getDocs(collection(fb.db, 'categories'));
      const list = snap.docs.map((d) => d.data() as CategoryDefinition);
      return list
        .filter((c) => includeInactive || c.active)
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    await this.init();
    const list = hasIndexedDb() ? await localDb.categories.toArray() : INITIAL_CATEGORIES;
    return list
      .filter((c) => includeInactive || c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async saveCategory(category: CategoryDefinition, actorUid: string): Promise<void> {
    await this.requireAdmin(actorUid);
    const clean: CategoryDefinition = {
      ...category,
      name: sanitizeText(category.name),
      description: sanitizeText(category.description),
      updatedAt: new Date().toISOString(),
    };
    const fb = getFirebaseClients();
    if (fb) {
      await setDoc(doc(fb.db, 'categories', clean.id), clean);
    } else {
      await localDb.categories.put(clean);
    }
    await this.logAudit(actorUid, 'admin', 'SAVE_CATEGORY', 'category', clean.id, { name: clean.name });
  }

  async deleteCategory(categoryId: string, actorUid: string): Promise<void> {
    await this.requireAdmin(actorUid);
    const fb = getFirebaseClients();
    if (fb) {
      await deleteDoc(doc(fb.db, 'categories', categoryId));
    } else {
      await localDb.categories.delete(categoryId);
    }
    await this.logAudit(actorUid, 'admin', 'DELETE_CATEGORY', 'category', categoryId, {});
  }

  async listTemplates(includeInactive = false): Promise<TemplateDefinition[]> {
    const fb = getFirebaseClients();
    if (fb) {
      const snap = await getDocs(collection(fb.db, 'templates'));
      const list = snap.docs.map((d) => d.data() as TemplateDefinition);
      return list.filter((t) => includeInactive || t.active);
    }
    await this.init();
    const list = hasIndexedDb() ? await localDb.templates.toArray() : INITIAL_TEMPLATES;
    return list.filter((t) => includeInactive || t.active);
  }

  async getTemplateById(id: string): Promise<TemplateDefinition | null> {
    const fb = getFirebaseClients();
    if (fb) {
      const snap = await getDoc(doc(fb.db, 'templates', id));
      return snap.exists() ? (snap.data() as TemplateDefinition) : null;
    }
    await this.init();
    if (!hasIndexedDb()) {
      return INITIAL_TEMPLATES.find((t) => t.id === id) || null;
    }
    return (await localDb.templates.get(id)) || null;
  }

  async saveTemplate(tpl: TemplateDefinition, actorUid: string): Promise<void> {
    await this.requireAdmin(actorUid);
    const clean: TemplateDefinition = {
      ...tpl,
      name: sanitizeText(tpl.name),
      description: sanitizeText(tpl.description),
      updatedAt: new Date().toISOString(),
    };
    const fb = getFirebaseClients();
    if (fb) {
      await setDoc(doc(fb.db, 'templates', clean.id), clean);
    } else {
      await localDb.templates.put(clean);
    }
    await this.logAudit(actorUid, 'admin', 'SAVE_TEMPLATE', 'template', clean.id, {
      name: clean.name,
      priceInr: clean.priceInr,
      isFree: clean.isFree,
    });
  }

  async deleteTemplate(templateId: string, actorUid: string): Promise<void> {
    await this.requireAdmin(actorUid);
    const fb = getFirebaseClients();
    if (fb) {
      await deleteDoc(doc(fb.db, 'templates', templateId));
    } else {
      await localDb.templates.delete(templateId);
    }
    await this.logAudit(actorUid, 'admin', 'DELETE_TEMPLATE', 'template', templateId, {});
  }

  async getSystemSettings(): Promise<SystemSettingsRecord> {
    const fb = getFirebaseClients();
    if (fb) {
      const snap = await getDoc(doc(fb.db, 'systemSettings', 'global'));
      if (snap.exists()) return snap.data() as SystemSettingsRecord;
    }
    await this.init();
    if (!hasIndexedDb()) return INITIAL_SYSTEM_SETTINGS;
    return (await localDb.systemSettings.get('global')) || INITIAL_SYSTEM_SETTINGS;
  }

  async updateSystemSettings(patch: Partial<SystemSettingsRecord>, actorUid: string): Promise<SystemSettingsRecord> {
    await this.requireAdmin(actorUid);
    const current = await this.getSystemSettings();
    const updated: SystemSettingsRecord = {
      ...current,
      ...patch,
      id: 'global',
      updatedAt: new Date().toISOString(),
      updatedBy: actorUid,
    };
    const fb = getFirebaseClients();
    if (fb) {
      await setDoc(doc(fb.db, 'systemSettings', 'global'), updated);
    } else {
      await localDb.systemSettings.put(updated);
    }
    await this.logAudit(actorUid, 'admin', 'UPDATE_SETTINGS', 'settings', 'global', {
      retentionDays: updated.retentionDaysAfterEvent,
    });
    return updated;
  }

  async listCoupons(): Promise<CouponRecord[]> {
    const fb = getFirebaseClients();
    if (fb) {
      const snap = await getDocs(collection(fb.db, 'coupons'));
      return snap.docs.map((d) => d.data() as CouponRecord);
    }
    await this.init();
    if (!hasIndexedDb()) return INITIAL_COUPONS;
    return localDb.coupons.toArray();
  }

  async validateCouponCode(code: string): Promise<CouponRecord | null> {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return null;
    const coupons = await this.listCoupons();
    const found = coupons.find((c) => c.code === normalized);
    if (!found || !found.active) return null;
    if (found.expiresAt < new Date().toISOString().slice(0, 10)) return null;
    if (found.usageCount >= found.maxUsage) return null;
    return found;
  }

  async saveCoupon(coupon: CouponRecord, actorUid: string): Promise<void> {
    await this.requireAdmin(actorUid);
    const fb = getFirebaseClients();
    if (fb) {
      await setDoc(doc(fb.db, 'coupons', coupon.id), coupon);
    } else {
      await localDb.coupons.put(coupon);
    }
    await this.logAudit(actorUid, 'admin', 'SAVE_COUPON', 'coupon', coupon.id, { code: coupon.code });
  }

  async deleteCoupon(couponId: string, actorUid: string): Promise<void> {
    await this.requireAdmin(actorUid);
    const fb = getFirebaseClients();
    if (fb) {
      await deleteDoc(doc(fb.db, 'coupons', couponId));
    } else {
      await localDb.coupons.delete(couponId);
    }
    await this.logAudit(actorUid, 'admin', 'DELETE_COUPON', 'coupon', couponId, {});
  }

  // =========================================================================
  // INVITATIONS, DRAFT AUTOSAVE, PHOTO UPLOAD & PUBLISHING
  // =========================================================================

  async listMyInvitations(userId: string): Promise<InvitationRecord[]> {
    const fb = getFirebaseClients();
    if (fb) {
      const q = query(collection(fb.db, 'invitations'), where('userId', '==', userId), orderBy('updatedAt', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as InvitationRecord);
    }
    await this.init();
    const list = await localDb.invitations.where('userId').equals(userId).toArray();
    return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getInvitationById(invitationId: string, requesterUid?: string): Promise<InvitationRecord | null> {
    const fb = getFirebaseClients();
    let inv: InvitationRecord | undefined;
    if (fb) {
      const snap = await getDoc(doc(fb.db, 'invitations', invitationId));
      inv = snap.exists() ? (snap.data() as InvitationRecord) : undefined;
    } else {
      await this.init();
      inv = await localDb.invitations.get(invitationId);
    }
    if (!inv) return null;
    if (requesterUid && inv.userId !== requesterUid) {
      const requester = await this.getCurrentUser();
      if (requester?.role !== 'admin') {
        throw new Error('Unauthorized access to private invitation');
      }
    }
    return inv;
  }

  async saveDraftInvitation(
    invitation: Omit<InvitationRecord, 'createdAt' | 'updatedAt' | 'viewCount'> & {
      createdAt?: string;
      updatedAt?: string;
      viewCount?: number;
    }
  ): Promise<InvitationRecord> {
    const settings = await this.getSystemSettings();
    const expiry = computeExpirationTimestamp(invitation.eventDetails, settings.retentionDaysAfterEvent);
    const now = new Date().toISOString();

    const cleanDetails: InvitationEventDetails = {
      ...invitation.eventDetails,
      title: sanitizeText(invitation.eventDetails.title),
      hostName: sanitizeText(invitation.eventDetails.hostName),
      description: sanitizeText(invitation.eventDetails.description),
      familyDetails: sanitizeText(invitation.eventDetails.familyDetails),
      venueName: sanitizeText(invitation.eventDetails.venueName),
      fullAddress: sanitizeText(invitation.eventDetails.fullAddress),
      specialInstructions: sanitizeText(invitation.eventDetails.specialInstructions),
    };

    const record: InvitationRecord = {
      ...invitation,
      eventDetails: cleanDetails,
      expiresAt: expiry.expiresAt,
      expiresAtTimestamp: expiry.expiresAtTimestamp,
      createdAt: invitation.createdAt || now,
      updatedAt: now,
      viewCount: invitation.viewCount ?? 0,
    };

    const fb = getFirebaseClients();
    if (fb) {
      await setDoc(doc(fb.db, 'invitations', record.id), record, { merge: true });
      return record;
    }
    await this.init();
    await localDb.invitations.put(record);

    // If already published and not expired, update public projection live
    if (record.status === 'published' && record.publicSlug && !isInvitationExpired(record)) {
      const pub: PublicInvitationView = {
        slug: record.publicSlug,
        templateId: record.templateId,
        status: 'published',
        allowSearchIndexing: record.allowSearchIndexing,
        eventDetails: record.eventDetails,
        designConfig: record.designConfig,
        photos: record.photos,
        expiresAt: record.expiresAt!,
        expiresAtTimestamp: record.expiresAtTimestamp!,
        publishedAt: record.publishedAt || now,
      };
      await localDb.publicInvitations.put(pub);
    }

    return record;
  }

  async uploadInvitationPhoto(
    userId: string,
    invitationId: string,
    file: File,
    role: PhotoAsset['role'],
    currentPhotos: PhotoAsset[]
  ): Promise<PhotoAsset> {
    const settings = await this.getSystemSettings();
    if (currentPhotos.length >= settings.maxPhotosPerInvitation) {
      throw new Error(`Maximum of ${settings.maxPhotosPerInvitation} photos allowed per invitation.`);
    }

    const currentTotal = currentPhotos.reduce((sum, p) => sum + p.sizeBytes, 0);
    const processed = await processAndOptimizePhoto(file, currentTotal);

    const photoId = `ph_${generateSecureSlug(10)}`;
    const storagePath = `invitations/${userId}/${invitationId}/${processed.safeFileName}`;

    const fb = getFirebaseClients();
    if (fb) {
      const mainRef = ref(fb.storage, storagePath);
      const thumbPath = `invitations/${userId}/${invitationId}/thumb_${processed.safeFileName}`;
      const thumbRef = ref(fb.storage, thumbPath);

      await uploadBytes(mainRef, processed.blob, { contentType: processed.mimeType });
      await uploadBytes(thumbRef, processed.thumbnailBlob, { contentType: processed.mimeType });
      const [url, thumbnailUrl] = await Promise.all([getDownloadURL(mainRef), getDownloadURL(thumbRef)]);

      return {
        id: photoId,
        role,
        storagePath,
        url,
        thumbnailUrl,
        mimeType: processed.mimeType,
        sizeBytes: processed.sizeBytes,
        width: processed.width,
        height: processed.height,
        position: { x: 50, y: 50, scale: 1 },
        order: currentPhotos.length,
        uploadedAt: new Date().toISOString(),
      };
    }

    return {
      id: photoId,
      role,
      storagePath,
      url: processed.dataUrl,
      thumbnailUrl: processed.thumbnailDataUrl,
      mimeType: processed.mimeType,
      sizeBytes: processed.sizeBytes,
      width: processed.width,
      height: processed.height,
      position: { x: 50, y: 50, scale: 1 },
      order: currentPhotos.length,
      uploadedAt: new Date().toISOString(),
    };
  }

  async removePhotoAsset(photo: PhotoAsset): Promise<void> {
    const fb = getFirebaseClients();
    if (fb && photo.storagePath) {
      try {
        await deleteObject(ref(fb.storage, photo.storagePath));
      } catch {
        // Object might already be cleaned up
      }
    }
  }

  async hasTemplateEntitlement(userId: string, templateId: string): Promise<boolean> {
    const template = await this.getTemplateById(templateId);
    if (!template || !template.active) return false;
    if (template.isFree || template.priceInr === 0) return true;

    const fb = getFirebaseClients();
    if (fb) {
      const q = query(
        collection(fb.db, 'entitlements'),
        where('userId', '==', userId),
        where('templateId', '==', templateId),
        where('status', '==', 'active')
      );
      const snap = await getDocs(q);
      return !snap.empty;
    }

    await this.init();
    const list = await localDb.entitlements.where('userId').equals(userId).toArray();
    return list.some((e) => e.templateId === templateId && e.status === 'active');
  }

  async publishInvitation(invitationId: string, userId: string): Promise<InvitationRecord> {
    const inv = await this.getInvitationById(invitationId, userId);
    if (!inv) throw new Error('Invitation not found.');

    const template = await this.getTemplateById(inv.templateId);
    if (!template || !template.active) {
      throw new Error('Selected template is unavailable.');
    }

    const fb = getFirebaseClients();
    if (fb) {
      const fn = httpsCallable<{ invitationId: string }, { invitation: InvitationRecord }>(
        fb.functions,
        'publishInvitation'
      );
      const res = await fn({ invitationId });
      return res.data.invitation;
    }

    // Trusted verification equivalent for local sandbox mode
    const entitled = await this.hasTemplateEntitlement(userId, template.id);
    if (!entitled) {
      throw new Error('Entitlement required: purchase this premium template before publishing.');
    }

    const settings = await this.getSystemSettings();
    const expiry = computeExpirationTimestamp(inv.eventDetails, settings.retentionDaysAfterEvent);
    if (Date.now() >= expiry.expiresAtTimestamp) {
      throw new Error('Cannot publish an event whose expiration timestamp has already passed.');
    }

    const slug = inv.publicSlug || generateSecureSlug(16);
    const now = new Date().toISOString();

    const updated: InvitationRecord = {
      ...inv,
      status: 'published',
      publicSlug: slug,
      expiresAt: expiry.expiresAt,
      expiresAtTimestamp: expiry.expiresAtTimestamp,
      cleanupStatus: 'pending',
      publishedAt: inv.publishedAt || now,
      updatedAt: now,
    };

    const pubView: PublicInvitationView = {
      slug,
      templateId: updated.templateId,
      status: 'published',
      allowSearchIndexing: updated.allowSearchIndexing,
      eventDetails: updated.eventDetails,
      designConfig: updated.designConfig,
      photos: updated.photos,
      expiresAt: updated.expiresAt!,
      expiresAtTimestamp: updated.expiresAtTimestamp!,
      publishedAt: updated.publishedAt!,
    };

    await localDb.invitations.put(updated);
    await localDb.publicInvitations.put(pubView);

    // Consume single-use paid entitlement if configured
    if (!template.isFree && !settings.paidTemplateReusable) {
      const ents = await localDb.entitlements.where('userId').equals(userId).toArray();
      const activeEnt = ents.find((e) => e.templateId === template.id && e.status === 'active');
      if (activeEnt) {
        await localDb.entitlements.update(activeEnt.id, {
          status: 'consumed',
          usedByInvitationId: updated.id,
        });
      }
    }

    await localDb.templates.update(template.id, {
      purchaseCount: (template.purchaseCount || 0) + 1,
    });

    await this.logAudit(userId, 'customer', 'PUBLISH_INVITATION', 'invitation', updated.id, {
      slug,
      templateId: template.id,
    });

    return updated;
  }

  async getPublicInvitationBySlug(slug: string): Promise<PublicInvitationView | null> {
    const fb = getFirebaseClients();
    if (fb) {
      try {
        const snap = await getDoc(doc(fb.db, 'publicInvitations', slug));
        if (!snap.exists()) return null;
        const data = snap.data() as PublicInvitationView;
        if (isInvitationExpired(data)) return null;
        return data;
      } catch {
        return null;
      }
    }

    await this.init();
    const pub = await localDb.publicInvitations.get(slug);
    if (!pub) return null;

    if (isInvitationExpired(pub)) {
      // Automatically enforce expiration cleanup on access
      const inv = await localDb.invitations.where('publicSlug').equals(slug).first();
      if (inv) {
        await this.expireAndCleanSingleInvitation(inv);
      }
      return { ...pub, status: 'expired', photos: [] };
    }

    // Increment view counter safely
    const inv = await localDb.invitations.where('publicSlug').equals(slug).first();
    if (inv) {
      await localDb.invitations.update(inv.id, { viewCount: (inv.viewCount || 0) + 1 });
    }

    return pub;
  }

  async deleteInvitation(invitationId: string, requesterUid: string): Promise<void> {
    const inv = await this.getInvitationById(invitationId, requesterUid);
    if (!inv) return;

    const fb = getFirebaseClients();
    if (fb) {
      const fn = httpsCallable<{ invitationId: string }, void>(fb.functions, 'deleteInvitationAndAssets');
      await fn({ invitationId });
      return;
    }

    for (const p of inv.photos) {
      await this.removePhotoAsset(p);
    }
    if (inv.publicSlug) {
      await localDb.publicInvitations.delete(inv.publicSlug);
    }
    await localDb.invitations.delete(invitationId);
    await this.logAudit(requesterUid, 'customer', 'DELETE_INVITATION', 'invitation', invitationId, {
      deletedPhotos: inv.photos.length,
    });
  }

  // =========================================================================
  // PAYMENTS & ENTITLEMENTS (STRICT BACKEND PRICE RESOLUTION)
  // =========================================================================

  async purchasePremiumTemplate(
    user: UserProfile,
    templateId: string,
    couponCode?: string,
    simulateFailure = false
  ): Promise<{ payment: PaymentRecord; entitlement: EntitlementRecord }> {
    const template = await this.getTemplateById(templateId);
    if (!template || !template.active) throw new Error('Template unavailable.');
    if (template.isFree) throw new Error('Free templates do not require payment.');

    const fb = getFirebaseClients();
    if (fb) {
      const createOrderFn = httpsCallable<
        { templateId: string; couponCode?: string },
        { orderId: string; amountInr: number; discountInr: number; finalAmountInr: number; razorpayKeyId: string }
      >(fb.functions, 'createPaymentOrder');

      const orderRes = await createOrderFn({ templateId, couponCode });
      const checkoutResult = await this.razorpayAdapter.openCheckout({
        orderId: orderRes.data.orderId,
        amountInr: orderRes.data.finalAmountInr,
        currency: 'INR',
        templateName: template.name,
        userEmail: user.email,
        userName: user.fullName,
        razorpayKeyId: orderRes.data.razorpayKeyId,
      });

      const verifyFn = httpsCallable<
        {
          orderId: string;
          paymentId: string;
          signature: string;
          templateId: string;
        },
        { payment: PaymentRecord; entitlement: EntitlementRecord }
      >(fb.functions, 'verifyPaymentAndGrantEntitlement');

      const verified = await verifyFn({
        orderId: checkoutResult.orderId,
        paymentId: checkoutResult.paymentId,
        signature: checkoutResult.signature,
        templateId,
      });
      return verified.data;
    }

    // Local Sandbox Payment Flow (calculates trusted price from local catalog DB, never trusting client amounts)
    const coupon = couponCode ? await this.validateCouponCode(couponCode) : null;
    const quote = calculateTrustedPrice(template, coupon);
    const now = new Date().toISOString();
    const orderId = `order_sbx_${generateSecureSlug(12)}`;

    const paymentId = `pay_sbx_${generateSecureSlug(12)}`;
    const recordId = `pmt_${generateSecureSlug(10)}`;

    if (simulateFailure) {
      const failedPayment: PaymentRecord = {
        id: recordId,
        userId: user.uid,
        templateId: template.id,
        templateName: template.name,
        gateway: 'razorpay',
        orderId,
        paymentId,
        signatureVerified: false,
        amountInr: quote.basePriceInr,
        discountInr: quote.discountInr,
        finalAmountInr: quote.finalAmountInr,
        currency: 'INR',
        couponCode: quote.couponCode,
        status: 'failed',
        webhookEvents: ['payment.failed'],
        createdAt: now,
        updatedAt: now,
      };
      await localDb.payments.put(failedPayment);
      await this.logAudit(user.uid, 'customer', 'PAYMENT_FAILED', 'payment', recordId, {
        orderId,
        amountInr: quote.finalAmountInr,
      });
      throw new Error('Payment declined by sandbox test gateway.');
    }

    const payment: PaymentRecord = {
      id: recordId,
      userId: user.uid,
      templateId: template.id,
      templateName: template.name,
      gateway: 'razorpay',
      orderId,
      paymentId,
      signatureVerified: true,
      amountInr: quote.basePriceInr,
      discountInr: quote.discountInr,
      finalAmountInr: quote.finalAmountInr,
      currency: 'INR',
      couponCode: quote.couponCode,
      status: 'captured',
      webhookEvents: ['order.paid', 'payment.captured'],
      createdAt: now,
      updatedAt: now,
    };

    const settings = await this.getSystemSettings();
    const entitlement: EntitlementRecord = {
      id: `ent_${generateSecureSlug(10)}`,
      userId: user.uid,
      templateId: template.id,
      paymentId: payment.id,
      grantedAt: now,
      reusable: settings.paidTemplateReusable,
      status: 'active',
    };

    await localDb.payments.put(payment);
    await localDb.entitlements.put(entitlement);

    if (coupon) {
      await localDb.coupons.update(coupon.id, { usageCount: (coupon.usageCount || 0) + 1 });
    }

    await this.logAudit(user.uid, 'customer', 'PAYMENT_CAPTURED', 'payment', payment.id, {
      templateId: template.id,
      finalAmountInr: quote.finalAmountInr,
    });

    return { payment, entitlement };
  }

  async listPayments(userId?: string): Promise<PaymentRecord[]> {
    const fb = getFirebaseClients();
    if (fb) {
      const q = userId
        ? query(collection(fb.db, 'payments'), where('userId', '==', userId), orderBy('createdAt', 'desc'))
        : query(collection(fb.db, 'payments'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as PaymentRecord);
    }
    await this.init();
    const all = userId
      ? await localDb.payments.where('userId').equals(userId).toArray()
      : await localDb.payments.toArray();
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  // =========================================================================
  // EXPIRATION ENGINE, STORAGE CLEANUP & ADMIN OPERATIONS
  // =========================================================================

  private async expireAndCleanSingleInvitation(inv: InvitationRecord): Promise<CleanupLogRecord> {
    const deletedPaths: string[] = [];
    for (const p of inv.photos) {
      await this.removePhotoAsset(p);
      deletedPaths.push(p.storagePath);
    }

    if (inv.publicSlug) {
      await localDb.publicInvitations.delete(inv.publicSlug);
    }

    await localDb.invitations.update(inv.id, {
      status: 'expired',
      photos: [],
      cleanupStatus: 'completed',
      updatedAt: new Date().toISOString(),
    });

    const log: CleanupLogRecord = {
      id: `cln_${generateSecureSlug(10)}`,
      invitationId: inv.id,
      publicSlug: inv.publicSlug,
      deletedStoragePaths: deletedPaths,
      status: 'success',
      attempts: 1,
      executedAt: new Date().toISOString(),
    };
    await localDb.cleanupLogs.put(log);
    return log;
  }

  async runExpirationCleanup(actorUid: string, nowMs = Date.now()): Promise<{ cleanedCount: number; logs: CleanupLogRecord[] }> {
    await this.requireAdmin(actorUid);
    const fb = getFirebaseClients();
    if (fb) {
      const fn = httpsCallable<void, { cleanedCount: number; logs: CleanupLogRecord[] }>(
        fb.functions,
        'runManualExpirationCleanup'
      );
      const res = await fn();
      return res.data;
    }

    await this.init();
    const all = await localDb.invitations.toArray();
    const expiredCandidates = all.filter(
      (i) => i.status === 'published' && i.expiresAtTimestamp && nowMs >= i.expiresAtTimestamp
    );

    const logs: CleanupLogRecord[] = [];
    for (const inv of expiredCandidates) {
      const log = await this.expireAndCleanSingleInvitation(inv);
      logs.push(log);
    }

    await this.logAudit(actorUid, 'admin', 'RUN_EXPIRATION_CLEANUP', 'cleanup', 'batch', {
      cleanedCount: logs.length,
    });
    return { cleanedCount: logs.length, logs };
  }

  async adminListAllInvitations(actorUid: string): Promise<InvitationRecord[]> {
    await this.requireAdmin(actorUid);
    const fb = getFirebaseClients();
    if (fb) {
      const snap = await getDocs(collection(fb.db, 'invitations'));
      return snap.docs.map((d) => d.data() as InvitationRecord);
    }
    await this.init();
    return localDb.invitations.toArray();
  }

  async adminDisableInvitation(invitationId: string, actorUid: string): Promise<void> {
    await this.requireAdmin(actorUid);
    const inv = await this.getInvitationById(invitationId);
    if (!inv) return;

    for (const p of inv.photos) {
      await this.removePhotoAsset(p);
    }

    const fb = getFirebaseClients();
    if (fb) {
      await updateDoc(doc(fb.db, 'invitations', invitationId), {
        status: 'disabled',
        photos: [],
        cleanupStatus: 'completed',
      });
      if (inv.publicSlug) {
        await deleteDoc(doc(fb.db, 'publicInvitations', inv.publicSlug));
      }
    } else {
      await localDb.invitations.update(invitationId, {
        status: 'disabled',
        photos: [],
        cleanupStatus: 'completed',
        updatedAt: new Date().toISOString(),
      });
      if (inv.publicSlug) {
        await localDb.publicInvitations.delete(inv.publicSlug);
      }
    }

    await this.logAudit(actorUid, 'admin', 'DISABLE_INVITATION', 'invitation', invitationId, {});
  }

  async adminListUsers(actorUid: string): Promise<UserProfile[]> {
    await this.requireAdmin(actorUid);
    const fb = getFirebaseClients();
    if (fb) {
      const snap = await getDocs(collection(fb.db, 'users'));
      return snap.docs.map((d) => d.data() as UserProfile);
    }
    await this.init();
    return localDb.users.toArray();
  }

  async adminToggleUserStatus(targetUid: string, nextStatus: 'active' | 'suspended', actorUid: string): Promise<void> {
    await this.requireAdmin(actorUid);
    if (targetUid === actorUid) {
      throw new Error('Administrators cannot suspend their own account.');
    }
    const fb = getFirebaseClients();
    if (fb) {
      await updateDoc(doc(fb.db, 'users', targetUid), { status: nextStatus, updatedAt: new Date().toISOString() });
    } else {
      await localDb.users.update(targetUid, { status: nextStatus, updatedAt: new Date().toISOString() });
    }
    await this.logAudit(actorUid, 'admin', 'UPDATE_USER_STATUS', 'user', targetUid, { nextStatus });
  }

  async listAuditLogs(actorUid: string): Promise<AuditLogRecord[]> {
    await this.requireAdmin(actorUid);
    const fb = getFirebaseClients();
    if (fb) {
      const snap = await getDocs(query(collection(fb.db, 'auditLogs'), orderBy('createdAt', 'desc')));
      return snap.docs.map((d) => d.data() as AuditLogRecord);
    }
    await this.init();
    const list = await localDb.auditLogs.toArray();
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listCleanupLogs(actorUid: string): Promise<CleanupLogRecord[]> {
    await this.requireAdmin(actorUid);
    await this.init();
    const list = await localDb.cleanupLogs.toArray();
    return list.sort((a, b) => b.executedAt.localeCompare(a.executedAt));
  }

  async logAudit(
    actorUid: string,
    actorRole: AuditLogRecord['actorRole'],
    action: string,
    targetType: AuditLogRecord['targetType'],
    targetId: string,
    metadata: Record<string, string | number | boolean>
  ): Promise<void> {
    if (isUsingLiveFirebase()) return; // In live Firebase, audit logs are exclusively server-written
    const log: AuditLogRecord = {
      id: `aud_${generateSecureSlug(10)}`,
      actorUid,
      actorRole,
      action,
      targetType,
      targetId,
      metadata,
      createdAt: new Date().toISOString(),
    };
    await localDb.auditLogs.put(log);
  }

  private async requireAdmin(actorUid: string): Promise<void> {
    const user = await this.getCurrentUser();
    if (!user || user.uid !== actorUid || user.role !== 'admin') {
      throw new Error('Forbidden: Administrator privileges required.');
    }
  }
}

export const platformService = new PlatformService();
