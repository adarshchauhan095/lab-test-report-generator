import { describe, it, expect } from 'vitest';
import { INITIAL_TEMPLATES, createSampleEventDetails } from '@/data/seedCatalog';
import { computeExpirationTimestamp, isInvitationExpired, resolveFinalEventDateTime } from '@/utils/expiration';
import { isRtlLanguage } from '@/config/i18n';

describe('Expiration Engine, Catalog Rules & Internationalization', () => {
  it('enforces exactly 3 free templates in the initial catalog', () => {
    const freeTemplates = INITIAL_TEMPLATES.filter((t) => t.isFree);
    expect(freeTemplates).toHaveLength(3);
  });

  it('uses the final scheduled wedding function date when computing expiration', () => {
    const wedding = createSampleEventDetails('weddings');
    wedding.date = '2027-02-10';
    wedding.endTime = '22:00';
    wedding.functions = [
      {
        id: 'fn1',
        name: 'Mehndi',
        date: '2027-02-12',
        startTime: '11:00',
        endTime: '16:00',
        venue: 'Lawn',
        description: '',
      },
      {
        id: 'fn2',
        name: 'Grand Reception',
        date: '2027-02-16',
        startTime: '19:00',
        endTime: '23:30',
        venue: 'Ballroom',
        description: '',
      },
    ];

    const finalMoment = resolveFinalEventDateTime(wedding);
    expect(finalMoment.date).toBe('2027-02-16');
    expect(finalMoment.endTime).toBe('23:30');

    const expiryZeroRetention = computeExpirationTimestamp(wedding, 0);
    const expirySevenDays = computeExpirationTimestamp(wedding, 7);
    const diffDays = (expirySevenDays.expiresAtTimestamp - expiryZeroRetention.expiresAtTimestamp) / (1000 * 60 * 60 * 24);
    expect(diffDays).toBe(7);
  });

  it('marks invitations expired strictly after expiry timestamp or disabled status', () => {
    expect(isInvitationExpired({ status: 'expired', expiresAtTimestamp: Date.now() + 99999 })).toBe(true);
    expect(isInvitationExpired({ status: 'disabled', expiresAtTimestamp: Date.now() + 99999 })).toBe(true);
    expect(isInvitationExpired({ status: 'published', expiresAtTimestamp: 1000 }, 2000)).toBe(true);
    expect(isInvitationExpired({ status: 'published', expiresAtTimestamp: 5000 }, 2000)).toBe(false);
  });

  it('enables RTL only for Arabic and Urdu locales', () => {
    expect(isRtlLanguage('ar')).toBe(true);
    expect(isRtlLanguage('ur')).toBe(true);
    expect(isRtlLanguage('en')).toBe(false);
    expect(isRtlLanguage('hi')).toBe(false);
    expect(isRtlLanguage('pa')).toBe(false);
  });
});
