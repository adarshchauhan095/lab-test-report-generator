import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { InvitationEventDetails, PhotoAsset, TemplateDefinition } from '@/types/domain';
import { formatLocaleDate } from '@/utils/security';
import { getLanguageMeta, getTranslation, type SupportedLanguageCode } from '@/config/i18n';
import { generateQrDataUrl } from './qrService';

export interface PdfExportPayload {
  template: TemplateDefinition;
  eventDetails: InvitationEventDetails;
  language: SupportedLanguageCode;
  religiousMotifLabel?: string;
  photos?: PhotoAsset[];
  publicUrl?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  if (Number.isNaN(num)) return [28, 25, 23];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Generates an A4 vector PDF representation of an invitation.
 * Note: Interactive web animations and music are explicitly represented cleanly as static stationery pages.
 */
export async function exportInvitationPdf(
  payload: PdfExportPayload,
  mode: 'download' | 'blob' = 'download'
): Promise<Blob | void> {
  const { template, eventDetails, language, religiousMotifLabel, photos = [], publicUrl } = payload;
  if (!template.supportsPdfExport) {
    throw new Error('PDF export is not enabled for this template.');
  }

  const t = getTranslation(language);
  const langMeta = getLanguageMeta(language);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;

  const [bgR, bgG, bgB] = hexToRgb(template.palette.background);
  const [priR, priG, priB] = hexToRgb(template.palette.primary);
  const [accR, accG, accB] = hexToRgb(template.palette.accent);
  const [txtR, txtG, txtB] = hexToRgb(template.palette.text);

  const drawBackgroundFrame = () => {
    doc.setFillColor(bgR, bgG, bgB);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
    doc.setDrawColor(accR, accG, accB);
    doc.setLineWidth(0.8);
    doc.rect(8, 8, pageWidth - 16, pageHeight - 16);
    doc.setLineWidth(0.25);
    doc.rect(11, 11, pageWidth - 22, pageHeight - 22);
  };

  drawBackgroundFrame();

  let cursorY = 26;

  if (religiousMotifLabel?.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(accR, accG, accB);
    doc.text(religiousMotifLabel.trim(), pageWidth / 2, cursorY, { align: 'center' });
    cursorY += 8;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(txtR, txtG, txtB);
  doc.text(t.cordiallyInvite, pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 10;

  // Main Celebration Heading
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(priR, priG, priB);
  const headline =
    eventDetails.coupleNames?.partnerOne && eventDetails.coupleNames?.partnerTwo
      ? `${eventDetails.coupleNames.partnerOne} & ${eventDetails.coupleNames.partnerTwo}`
      : eventDetails.birthdayPersonName
      ? `${eventDetails.birthdayPersonName} (${eventDetails.birthdayAge ?? ''} ${t.turningAge})`
      : eventDetails.title;

  const wrappedTitle = doc.splitTextToSize(headline, pageWidth - margin * 2 - 10);
  doc.text(wrappedTitle, pageWidth / 2, cursorY, { align: 'center' });
  cursorY += wrappedTitle.length * 10 + 4;

  if (eventDetails.ceremonyName) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(accR, accG, accB);
    doc.text(eventDetails.ceremonyName.toUpperCase(), pageWidth / 2, cursorY, { align: 'center' });
    cursorY += 8;
  }

  // Primary Photo if available
  const heroPhoto = photos[0];
  if (heroPhoto && heroPhoto.url.startsWith('data:image/')) {
    try {
      const format = heroPhoto.mimeType === 'image/png' ? 'PNG' : heroPhoto.mimeType === 'image/jpeg' ? 'JPEG' : 'WEBP';
      const imgW = 62;
      const imgH = 46;
      doc.addImage(heroPhoto.url, format, (pageWidth - imgW) / 2, cursorY, imgW, imgH);
      cursorY += imgH + 8;
    } catch {
      // Safe fallback if browser image format not natively supported in jsPDF mock
    }
  }

  // Family & Description
  if (eventDetails.familyDetails) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10.5);
    doc.setTextColor(txtR, txtG, txtB);
    const famLines = doc.splitTextToSize(eventDetails.familyDetails, pageWidth - margin * 2);
    doc.text(famLines, pageWidth / 2, cursorY, { align: 'center' });
    cursorY += famLines.length * 5.5 + 4;
  }

  if (eventDetails.description) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(txtR, txtG, txtB);
    const descLines = doc.splitTextToSize(eventDetails.description, pageWidth - margin * 2 - 8);
    doc.text(descLines, pageWidth / 2, cursorY, { align: 'center' });
    cursorY += descLines.length * 5 + 6;
  }

  // Date, Time & Venue Box
  doc.setDrawColor(accR, accG, accB);
  doc.setLineWidth(0.4);
  doc.line(margin + 20, cursorY, pageWidth - margin - 20, cursorY);
  cursorY += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(priR, priG, priB);
  doc.text(formatLocaleDate(eventDetails.date, langMeta.locale), pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(txtR, txtG, txtB);
  doc.text(
    `${eventDetails.startTime} - ${eventDetails.endTime} (${eventDetails.timeZone})`,
    pageWidth / 2,
    cursorY,
    { align: 'center' }
  );
  cursorY += 7;

  doc.setFont('helvetica', 'bold');
  doc.text(eventDetails.venueName, pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const addrLines = doc.splitTextToSize(eventDetails.fullAddress, pageWidth - margin * 2 - 12);
  doc.text(addrLines, pageWidth / 2, cursorY, { align: 'center' });
  cursorY += addrLines.length * 4.8 + 8;

  // Multi-function Wedding Schedule (with automatic clean page breaks)
  if (eventDetails.functions && eventDetails.functions.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin, top: 20, bottom: 20 },
      head: [[t.celebrationSchedule, 'Date & Time', 'Venue', 'Details']],
      body: eventDetails.functions.map((fn) => [
        fn.name,
        `${fn.date}\n${fn.startTime} - ${fn.endTime}`,
        fn.venue,
        fn.description || '-',
      ]),
      styles: {
        fontSize: 9,
        cellPadding: 3,
        textColor: [30, 30, 30],
      },
      headStyles: {
        fillColor: [priR, priG, priB],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      didDrawPage: (data) => {
        if (data.pageNumber > 1) {
          // Ensure border frame exists on continuation pages cleanly without blank extra pages
          doc.setDrawColor(accR, accG, accB);
          doc.setLineWidth(0.6);
          doc.rect(8, 8, pageWidth - 16, pageHeight - 16);
        }
      },
    });
    cursorY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || cursorY) + 10;
  }

  // Ensure RSVP / QR footer doesn't clip off bottom
  if (cursorY > pageHeight - 55) {
    doc.addPage();
    drawBackgroundFrame();
    cursorY = 25;
  }

  // RSVP & Dress code
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(priR, priG, priB);
  const metaNotes: string[] = [];
  if (eventDetails.dressCode) metaNotes.push(`${t.dressCodeLabel}: ${eventDetails.dressCode}`);
  if (eventDetails.rsvpPhone || eventDetails.rsvpEmail) {
    metaNotes.push(`${t.rsvpContact}: ${[eventDetails.rsvpPhone, eventDetails.rsvpEmail].filter(Boolean).join(' | ')}`);
  }
  if (eventDetails.specialInstructions) metaNotes.push(eventDetails.specialInstructions);

  if (metaNotes.length > 0) {
    const lines = doc.splitTextToSize(metaNotes.join('\n'), pageWidth - margin * 2 - (publicUrl ? 34 : 0));
    doc.text(lines, margin, cursorY);
  }

  if (publicUrl) {
    try {
      const qrData = await generateQrDataUrl(publicUrl);
      doc.addImage(qrData, 'PNG', pageWidth - margin - 26, cursorY - 4, 26, 26);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.text('Scan for Live View', pageWidth - margin - 13, cursorY + 25, { align: 'center' });
    } catch {
      // Ignore QR error in constrained canvas environments
    }
  }

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 113, 108);
  doc.text(
    'Static PDF Edition • Interactive animations & music are preserved in your live shareable InviteStudio link.',
    pageWidth / 2,
    pageHeight - 13,
    { align: 'center' }
  );

  if (mode === 'blob') {
    return doc.output('blob');
  }

  const safeFileName = `${(eventDetails.title || 'invitation').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`;
  doc.save(safeFileName);
}
