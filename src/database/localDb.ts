import Dexie, { type Table } from 'dexie';
import type {
  AuditLogRecord,
  CategoryDefinition,
  CleanupLogRecord,
  CouponRecord,
  EntitlementRecord,
  InvitationRecord,
  PaymentRecord,
  PublicInvitationView,
  SystemSettingsRecord,
  TemplateDefinition,
  UserProfile,
} from '@/types/domain';
import {
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_SYSTEM_SETTINGS,
  INITIAL_TEMPLATES,
} from '@/data/seedCatalog';

export interface LocalAuthCredential {
  uid: string;
  email: string;
  passwordHash: string;
}

export class InviteStudioLocalDb extends Dexie {
  users!: Table<UserProfile, string>;
  credentials!: Table<LocalAuthCredential, string>;
  categories!: Table<CategoryDefinition, string>;
  templates!: Table<TemplateDefinition, string>;
  invitations!: Table<InvitationRecord, string>;
  publicInvitations!: Table<PublicInvitationView, string>;
  payments!: Table<PaymentRecord, string>;
  entitlements!: Table<EntitlementRecord, string>;
  coupons!: Table<CouponRecord, string>;
  auditLogs!: Table<AuditLogRecord, string>;
  systemSettings!: Table<SystemSettingsRecord, string>;
  cleanupLogs!: Table<CleanupLogRecord, string>;

  constructor() {
    super('InviteStudioDb');
    this.version(2).stores({
      users: 'uid, email, role, status',
      credentials: 'uid, &email',
      categories: 'id, &slug, occasionGroup, active',
      templates: 'id, &slug, occasionGroup, categorySlug, tier, isFree, active',
      invitations: 'id, userId, templateId, status, publicSlug, expiresAtTimestamp, updatedAt',
      publicInvitations: 'slug, templateId, status, expiresAtTimestamp',
      payments: 'id, userId, templateId, orderId, status, createdAt',
      entitlements: 'id, userId, templateId, status',
      coupons: 'id, &code, active',
      auditLogs: 'id, actorUid, targetType, createdAt',
      systemSettings: 'id',
      cleanupLogs: 'id, invitationId, status, executedAt',
    }).upgrade(async (tx) => {
      // Refresh default seeded template artwork assets cleanly on schema upgrade
      await tx.table('templates').bulkPut(INITIAL_TEMPLATES);
    });
  }
}

export const localDb = new InviteStudioLocalDb();

let seededPromise: Promise<void> | null = null;

export async function ensureLocalCatalogSeeded(): Promise<void> {
  if (seededPromise) return seededPromise;

  seededPromise = (async () => {
    try {
      const catCount = await localDb.categories.count();
      if (catCount === 0) {
        await localDb.categories.bulkPut(INITIAL_CATEGORIES);
      }

      const tplCount = await localDb.templates.count();
      if (tplCount === 0) {
        await localDb.templates.bulkPut(INITIAL_TEMPLATES);
      }

      const settings = await localDb.systemSettings.get('global');
      if (!settings) {
        await localDb.systemSettings.put(INITIAL_SYSTEM_SETTINGS);
      }

      const couponCount = await localDb.coupons.count();
      if (couponCount === 0) {
        await localDb.coupons.bulkPut(INITIAL_COUPONS);
      }
    } catch {
      // Ignore in non-IndexedDB SSR/test environments if mocked
    }
  })();

  return seededPromise;
}
