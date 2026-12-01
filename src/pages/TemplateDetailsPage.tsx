import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Sparkles, ArrowLeft, Lock } from 'lucide-react';
import type { TemplateDefinition } from '@/types/domain';
import { platformService } from '@/services/platformService';
import { createSampleEventDetails } from '@/data/seedCatalog';
import { InvitationRenderer } from '@/features/renderer/InvitationRenderer';
import { formatCurrency } from '@/utils/security';

export function TemplateDetailsPage() {
  const { templateId } = useParams<{ templateId: string }>();
  const [template, setTemplate] = useState<TemplateDefinition | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!templateId) return;
    platformService
      .getTemplateById(templateId)
      .then(setTemplate)
      .finally(() => setLoading(false));
  }, [templateId]);

  if (loading) {
    return <div className="max-w-5xl mx-auto p-12 text-center text-sm text-stone-500">Loading template...</div>;
  }

  if (!template) {
    return (
      <div className="max-w-3xl mx-auto p-12 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold">Template Not Found</h1>
        <Link to="/explore" className="text-sm font-semibold text-rose-900 underline">
          Return to Template Gallery
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Link to="/explore" className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Explore</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <InvitationRenderer
            template={template}
            eventDetails={createSampleEventDetails(template.occasionGroup)}
            designConfig={{
              language: template.languages[0] || 'en',
              animationEnabled: true,
              musicEnabled: true,
              religiousMotifLabel: '',
              fontStyle: 'editorial-serif',
            }}
            photos={[]}
            interactiveCover={true}
            viewportMode="desktop"
          />
        </div>

        <aside className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 shadow-xs sticky top-24">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-stone-100 text-stone-800">
                {template.tier}
              </span>
              <span className="text-xl font-bold text-rose-900">
                {template.isFree ? 'FREE (₹0)' : formatCurrency(template.priceInr)}
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold text-stone-900">{template.name}</h1>
            <p className="text-sm text-stone-600 leading-relaxed">{template.description}</p>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">Included Features</h2>
            <ul className="space-y-2 text-xs text-stone-700">
              {template.featureList.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {template.culturalTags.map((tag) => (
              <span key={tag} className="px-2.5 py-1 rounded-full bg-stone-100 text-[11px] font-medium text-stone-700">
                {tag}
              </span>
            ))}
          </div>

          {!template.isFree && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                You can customize and preview this template freely. Verified payment of {formatCurrency(template.priceInr)} is required before publishing your live shareable URL.
              </span>
            </div>
          )}

          <Link
            to={`/create?template=${template.id}`}
            className="w-full py-3.5 rounded-full bg-rose-900 hover:bg-rose-800 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>Customize This Template</span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
