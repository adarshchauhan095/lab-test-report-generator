import { useEffect, useState } from 'react';
import {
  Copy,
  Check,
  MessageCircle,
  Send,
  Mail,
  Share2,
  Download,
  FileDown,
  ExternalLink,
} from 'lucide-react';
import type { InvitationRecord, TemplateDefinition } from '@/types/domain';
import { APP_ENV } from '@/config/env';
import {
  generateEmailShareUrl,
  generateTelegramShareUrl,
  generateWhatsAppShareUrl,
} from '@/utils/security';
import { downloadQrPng, generateQrDataUrl } from '@/services/qrService';
import { exportInvitationPdf } from '@/services/pdfExport';

interface SharePanelProps {
  invitation: InvitationRecord;
  template: TemplateDefinition;
  onUpdateShareMessage?: (message: string) => void;
}

export function SharePanel({ invitation, template, onUpdateShareMessage }: SharePanelProps) {
  const [copied, setCopied] = useState(false);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [customMessage, setCustomMessage] = useState(
    invitation.customShareMessage ||
      "You're invited! Join us for a special celebration. View your invitation here:"
  );

  const shareUrl = invitation.publicSlug
    ? `${APP_ENV.appBaseUrl}/#/i/${invitation.publicSlug}`
    : `${APP_ENV.appBaseUrl}/#/explore`;

  useEffect(() => {
    if (!invitation.publicSlug) return;
    generateQrDataUrl(shareUrl)
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [shareUrl, invitation.publicSlug]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: invitation.eventDetails.title,
          text: customMessage,
          url: shareUrl,
        });
      } catch {
        // Cancelled by user
      }
    }
  };

  const handleDownloadPdf = async () => {
    setPdfBusy(true);
    try {
      await exportInvitationPdf({
        template,
        eventDetails: invitation.eventDetails,
        language: invitation.designConfig.language,
        religiousMotifLabel: invitation.designConfig.religiousMotifLabel,
        photos: invitation.photos,
        publicUrl: invitation.publicSlug ? shareUrl : undefined,
      });
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-stone-900">Share & Export Invitation</h3>
          <p className="text-xs text-stone-500">
            Unique read-only URL with automatic expiry on{' '}
            <strong className="text-stone-700">
              {invitation.expiresAt ? invitation.expiresAt.slice(0, 10) : 'scheduled event end'}
            </strong>
          </p>
        </div>
        {invitation.publicSlug && (
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-900 hover:underline"
          >
            <span>Open Live Invitation</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {/* Unique URL Copy Bar */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          readOnly
          aria-label="Unique Shareable Invitation URL"
          value={shareUrl}
          className="flex-1 px-3 py-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs font-mono text-stone-700"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 cursor-pointer shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy Link'}</span>
        </button>
      </div>

      {/* Customizable WhatsApp / Social Message */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-stone-700">
          Customize WhatsApp / Social Sharing Message
        </label>
        <textarea
          rows={2}
          value={customMessage}
          onChange={(e) => {
            setCustomMessage(e.target.value);
            onUpdateShareMessage?.(e.target.value);
          }}
          className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-rose-800"
        />
      </div>

      {/* Social Buttons + PDF + QR */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="md:col-span-2 flex flex-wrap gap-2">
          <a
            href={generateWhatsAppShareUrl(shareUrl, customMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Share on WhatsApp</span>
          </a>

          <a
            href={generateTelegramShareUrl(shareUrl, invitation.eventDetails.title)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-xs font-semibold text-stone-800"
          >
            <Send className="w-3.5 h-3.5 text-sky-600" />
            <span>Telegram</span>
          </a>

          <a
            href={generateEmailShareUrl(shareUrl, invitation.eventDetails.title, customMessage)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-xs font-semibold text-stone-800"
          >
            <Mail className="w-3.5 h-3.5 text-stone-600" />
            <span>Email</span>
          </a>

          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-xs font-semibold text-stone-800 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          )}

          {template.supportsPdfExport && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={pdfBusy}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-900 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <FileDown className="w-4 h-4" />
              <span>{pdfBusy ? 'Generating PDF...' : 'Export Static PDF'}</span>
            </button>
          )}
        </div>

        {/* QR Code Card */}
        {qrUrl && (
          <div className="flex items-center gap-3 p-3 rounded-xl border border-stone-200 bg-stone-50">
            <img src={qrUrl} alt="Invitation QR Code" className="w-16 h-16 rounded border bg-white p-1" />
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-stone-800">Print / Card QR</p>
              <button
                type="button"
                onClick={() => downloadQrPng(shareUrl, `${invitation.publicSlug || 'invite'}-qr.png`)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-[11px] font-semibold hover:bg-stone-100 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Save PNG</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="text-[11px] text-stone-400">
        Note: PDF exports provide a static print-ready edition of your stationery layout; motion effects and audio chimes remain exclusive to your live digital link.
      </p>
    </div>
  );
}
