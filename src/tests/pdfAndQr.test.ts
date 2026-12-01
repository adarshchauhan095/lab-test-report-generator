import { describe, it, expect } from 'vitest';
import { exportInvitationPdf } from '@/services/pdfExport';
import { generateQrDataUrl } from '@/services/qrService';
import { INITIAL_TEMPLATES, createSampleEventDetails } from '@/data/seedCatalog';

describe('PDF Export & QR Code Generation', () => {
  it('generates a valid QR code PNG data URL for shareable URLs', async () => {
    const dataUrl = await generateQrDataUrl('https://invitestudio.app/#/i/AbC9xK72');
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('exports a multi-function wedding invitation as a non-empty PDF blob', async () => {
    const weddingTpl = INITIAL_TEMPLATES.find((t) => t.occasionGroup === 'weddings')!;
    const details = createSampleEventDetails('weddings');
    const blob = await exportInvitationPdf(
      {
        template: weddingTpl,
        eventDetails: details,
        language: 'en',
        religiousMotifLabel: 'With Family Blessings',
        photos: [],
      },
      'blob'
    );
    expect(blob).toBeInstanceOf(Blob);
    expect((blob as Blob).size).toBeGreaterThan(1000);
  });
});
