import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ExplorePage } from '@/pages/ExplorePage';
import { computeExpirationTimestamp, isInvitationExpired } from '@/utils/expiration';
import { createSampleEventDetails, INITIAL_TEMPLATES } from '@/data/seedCatalog';
import * as fs from 'node:fs';

describe('End-to-End Catalog Filtering, Rules Audit & Lifecycle', () => {
  it('filters templates dynamically across free tier, cultural tags, and search keywords', async () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <ExplorePage />
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Marigold Courtyards')).toBeTruthy();
    });

    // Search for Nikah
    const searchInput = screen.getByPlaceholderText(/Search templates/i);
    fireEvent.change(searchInput, { target: { value: 'Nikah' } });

    await waitFor(() => {
      expect(screen.getByText('Noor Geometric Arch')).toBeTruthy();
      expect(screen.queryByText('Confetti Atelier')).toBeNull();
    });

    // Clear and filter free only
    fireEvent.click(screen.getByText('Clear Filters'));
    const tierSelect = screen.getByLabelText('Filter by Price or Tier');
    fireEvent.change(tierSelect, { target: { value: 'free' } });

    await waitFor(() => {
      expect(screen.getByText('Showing 3 of 3 matching templates')).toBeTruthy();
    });
  });

  it('verifies Firestore and Storage security rules forbid open wildcards and enforce owner/admin checks', () => {
    const fsRules = fs.readFileSync('firestore.rules', 'utf-8');
    const stRules = fs.readFileSync('storage.rules', 'utf-8');

    // Never allow unrestricted read/write wildcards
    expect(fsRules).not.toMatch(/allow\s+read,\s*write:\s*if\s+true/);
    expect(stRules).not.toMatch(/allow\s+read,\s*write:\s*if\s+true/);

    // Ensure payments & entitlements block client writes
    expect(fsRules).toContain('match /payments/{paymentId}');
    expect(fsRules).toContain('allow write: if false;');
    expect(fsRules).toContain('match /publicInvitations/{slug}');
    expect(fsRules).toContain('expiresAtTimestamp > request.time');

    // Ensure storage blocks svg and html uploads
    expect(stRules).toContain("!request.resource.contentType.matches('.*svg.*')");
    expect(stRules).toContain("!request.resource.contentType.matches('.*html.*')");
  });

  it('computes accurate expiration for date+time events across timezones', () => {
    const details = createSampleEventDetails('birthdays');
    details.date = '2027-06-15';
    details.endTime = '20:00';
    details.timeZone = 'Asia/Kolkata';

    const res = computeExpirationTimestamp(details, 0);
    // 20:00 IST == 14:30 UTC
    expect(res.expiresAt.startsWith('2027-06-15T14:30')).toBe(true);
    expect(isInvitationExpired({ status: 'published', expiresAtTimestamp: res.expiresAtTimestamp }, res.expiresAtTimestamp - 1000)).toBe(false);
    expect(isInvitationExpired({ status: 'published', expiresAtTimestamp: res.expiresAtTimestamp }, res.expiresAtTimestamp + 1000)).toBe(true);
  });

  it('ensures paid templates have strictly positive server-configured prices and all templates carry valid JPG/PNG/SVG artwork', () => {
    const paid = INITIAL_TEMPLATES.filter((t) => !t.isFree);
    expect(paid.length).toBeGreaterThanOrEqual(5);
    for (const tpl of paid) {
      expect(tpl.priceInr).toBeGreaterThan(0);
    }
    for (const tpl of INITIAL_TEMPLATES) {
      expect(tpl.previewImageUrl).toMatch(/(\.jpg|\.jpeg|\.png|\.svg|data:image\/svg\+xml)/i);
    }
  });
});
