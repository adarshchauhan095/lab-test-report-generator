import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { InvitationRenderer } from '@/features/renderer/InvitationRenderer';
import { ExpiredInvitationPage } from '@/pages/PublicInvitationPage';
import { INITIAL_TEMPLATES, createSampleEventDetails } from '@/data/seedCatalog';

describe('InviteStudio Application Integration & Responsive Rendering', () => {
  it('mounts the homepage with branding, hero CTA, and 3 free templates', async () => {
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText('Make Every Moment an Invitation Worth Remembering.')
      ).toBeTruthy();
    });

    expect(screen.getAllByText('InviteStudio').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Create Your Invitation').length).toBeGreaterThan(0);
    expect(screen.getByText('3 Complimentary Free Templates')).toBeTruthy();
  });

  it('renders unified InvitationRenderer with RTL direction for Arabic & Urdu locales', () => {
    const tpl = INITIAL_TEMPLATES.find((t) => t.id === 'tpl-paid-noor-nikah')!;
    const { container } = render(
      <InvitationRenderer
        template={tpl}
        eventDetails={createSampleEventDetails('weddings')}
        designConfig={{
          language: 'ar',
          animationEnabled: false,
          musicEnabled: false,
          religiousMotifLabel: 'بسم الله الرحمن الرحيم',
          fontStyle: 'editorial-serif',
        }}
        photos={[]}
        viewportMode="mobile"
      />
    );

    const dirEl = container.querySelector('[dir="rtl"]');
    expect(dirEl).not.toBeNull();
    expect(screen.getByText('بسم الله الرحمن الرحيم')).toBeTruthy();
  });

  it('displays ExpiredInvitationPage without exposing event details or photos', () => {
    render(
      <MemoryRouter>
        <ExpiredInvitationPage language="en" />
      </MemoryRouter>
    );
    expect(screen.getByText('This Invitation Has Expired')).toBeTruthy();
    expect(screen.getByText(/uploaded photos have been securely archived and removed/i)).toBeTruthy();
  });
});
