import type { InvitationEventDetails, InvitationRecord, PublicInvitationView } from '@/types/domain';
import { BRAND_CONFIG } from '@/config/brand';

/**
 * Resolves the latest final date+time across single or multi-function wedding events.
 */
export function resolveFinalEventDateTime(details: InvitationEventDetails): {
  date: string;
  endTime: string;
  timeZone: string;
} {
  let latestDate = details.date;
  let latestTime = details.endTime || '23:59';

  if (details.functions && details.functions.length > 0) {
    for (const fn of details.functions) {
      if (!fn.date) continue;
      const fnEnd = fn.endTime || '23:59';
      if (fn.date > latestDate || (fn.date === latestDate && fnEnd > latestTime)) {
        latestDate = fn.date;
        latestTime = fnEnd;
      }
    }
  }

  return {
    date: latestDate,
    endTime: latestTime,
    timeZone: details.timeZone || 'Asia/Kolkata',
  };
}

/**
 * Computes timezone-aware UTC epoch timestamp (ms) and ISO string for event expiration.
 * Uses Intl.DateTimeFormat timeZone offset probing to safely handle DST transitions.
 */
export function computeExpirationTimestamp(
  details: InvitationEventDetails,
  retentionDaysAfterEvent = BRAND_CONFIG.limits.defaultRetentionDaysAfterEvent
): { expiresAt: string; expiresAtTimestamp: number } {
  const finalMoment = resolveFinalEventDateTime(details);
  const [y, m, d] = finalMoment.date.split('-').map(Number);
  const [hh, mm] = (finalMoment.endTime || '23:59').split(':').map(Number);

  // Target wall clock in target timezone
  const utcGuess = Date.UTC(y, m - 1, d, hh, mm, 59);
  const offsetMs = getTimeZoneOffsetMs(finalMoment.timeZone, new Date(utcGuess));
  const eventEndUtcMs = utcGuess - offsetMs;
  const retentionMs = Math.max(0, retentionDaysAfterEvent) * 24 * 60 * 60 * 1000;
  const expiresAtTimestamp = eventEndUtcMs + retentionMs;

  return {
    expiresAt: new Date(expiresAtTimestamp).toISOString(),
    expiresAtTimestamp,
  };
}

export function getTimeZoneOffsetMs(timeZone: string, date: Date): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(date);

    const lookup = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
    const hour = lookup('hour') === 24 ? 0 : lookup('hour');
    const tzWallUtc = Date.UTC(
      lookup('year'),
      lookup('month') - 1,
      lookup('day'),
      hour,
      lookup('minute'),
      lookup('second')
    );
    return tzWallUtc - date.getTime();
  } catch {
    // Fallback to IST +05:30 if unsupported environment timezone string
    return 5.5 * 60 * 60 * 1000;
  }
}

export function isInvitationExpired(
  invitation: Pick<InvitationRecord | PublicInvitationView, 'status' | 'expiresAtTimestamp'>,
  nowMs = Date.now()
): boolean {
  if (invitation.status === 'expired' || invitation.status === 'disabled') {
    return true;
  }
  if (!invitation.expiresAtTimestamp) return false;
  return nowMs >= invitation.expiresAtTimestamp;
}

export function getCountdownParts(targetDate: string, targetTime = '00:00', nowMs = Date.now()) {
  if (!targetDate) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const [y, m, d] = targetDate.split('-').map(Number);
  const [hh, mm] = (targetTime || '00:00').split(':').map(Number);
  const targetMs = new Date(y, m - 1, d, hh, mm, 0).getTime();
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    isPast: false,
  };
}
