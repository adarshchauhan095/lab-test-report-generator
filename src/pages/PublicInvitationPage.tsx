import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Clock, ShieldAlert } from 'lucide-react';
import type { PublicInvitationView, TemplateDefinition } from '@/types/domain';
import { platformService } from '@/services/platformService';
import { isInvitationExpired } from '@/utils/expiration';
import { InvitationRenderer } from '@/features/renderer/InvitationRenderer';
import { getTranslation } from '@/config/i18n';

export function ExpiredInvitationPage({ language = 'en' }: { language?: string }) {
  const t = getTranslation(language);
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm space-y-4">
        <div className="w-14 h-14 rounded-full bg-stone-100 flex items-center justify-center mx-auto text-stone-600">
          <Clock className="w-7 h-7" />
        </div>
        <h1 className="font-display text-3xl font-bold text-stone-900">{t.eventExpiredTitle}</h1>
        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
          {t.eventExpiredMessage}
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-block px-6 py-2.5 rounded-full bg-stone-900 text-white text-xs font-semibold hover:bg-rose-900"
          >
            Visit InviteStudio
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PublicInvitationPage() {
  const { slug } = useParams<{ slug: string }>();
  const [inv, setInv] = useState<PublicInvitationView | null>(null);
  const [template, setTemplate] = useState<TemplateDefinition | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      const pub = await platformService.getPublicInvitationBySlug(slug);
      if (!active) return;
      if (!pub) {
        setInv(null);
        setLoading(false);
        return;
      }
      setInv(pub);
      if (!isInvitationExpired(pub)) {
        const tpl = await platformService.getTemplateById(pub.templateId);
        if (active) setTemplate(tpl);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!inv) return;
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute(
      'content',
      inv.allowSearchIndexing && !isInvitationExpired(inv) ? 'index,follow' : 'noindex,nofollow'
    );
  }, [inv]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-sm text-stone-500">
        Opening invitation...
      </div>
    );
  }

  if (!inv) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-stone-400 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-stone-900">Invitation Unavailable</h1>
          <p className="text-xs text-stone-500">
            This invitation link does not exist or has expired and been removed.
          </p>
          <Link to="/" className="inline-block text-xs font-semibold text-rose-900 underline">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (isInvitationExpired(inv) || !template) {
    return <ExpiredInvitationPage language={inv.designConfig.language} />;
  }

  return (
    <div className="min-h-screen bg-stone-100 py-8 sm:py-12 px-4">
      <InvitationRenderer
        template={template}
        eventDetails={inv.eventDetails}
        designConfig={inv.designConfig}
        photos={inv.photos}
        interactiveCover={true}
        viewportMode="desktop"
      />
    </div>
  );
}
