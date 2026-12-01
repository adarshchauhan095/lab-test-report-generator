import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Monitor, Smartphone, X, Sparkles, Lock, CheckCircle2 } from 'lucide-react';
import type { TemplateDefinition } from '@/types/domain';
import { createSampleEventDetails } from '@/data/seedCatalog';
import { InvitationRenderer } from '@/features/renderer/InvitationRenderer';
import { formatCurrency } from '@/utils/security';

interface TemplatePreviewModalProps {
  template: TemplateDefinition | null;
  onClose: () => void;
  onSelectTemplate?: (tpl: TemplateDefinition) => void;
}

export function TemplatePreviewModal({ template, onClose, onSelectTemplate }: TemplatePreviewModalProps) {
  const [viewport, setViewport] = useState<'mobile' | 'desktop'>('mobile');

  if (!template) return null;

  const sampleDetails = createSampleEventDetails(template.occasionGroup);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-stone-950/90 backdrop-blur-sm">
      {/* Top Bar */}
      <div className="shrink-0 bg-stone-900 text-white border-b border-stone-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold">{template.name}</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-400/30">
                {template.isFree ? 'FREE' : formatCurrency(template.priceInr)}
              </span>
            </div>
            <p className="text-[11px] text-stone-400">
              Preview only — {template.isFree ? 'Free to publish' : 'Purchase unlocks publishing entitlement'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center rounded-full bg-stone-800 p-1">
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              aria-label="Mobile preview"
              className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                viewport === 'mobile' ? 'bg-white text-stone-900' : 'text-stone-300'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              aria-label="Desktop preview"
              className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                viewport === 'desktop' ? 'bg-white text-stone-900' : 'text-stone-300'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
          </div>

          {onSelectTemplate ? (
            <button
              type="button"
              onClick={() => {
                onSelectTemplate(template);
                onClose();
              }}
              className="px-4 py-2 rounded-full bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Select Template</span>
            </button>
          ) : (
            <Link
              to={`/create?template=${template.id}`}
              className="px-4 py-2 rounded-full bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Customize Now</span>
            </Link>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="p-2 rounded-full hover:bg-stone-800 text-stone-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-7xl mx-auto w-full">
        <div className="lg:col-span-8 flex justify-center">
          <div className="w-full">
            <InvitationRenderer
              template={template}
              eventDetails={sampleDetails}
              designConfig={{
                language: template.languages[0] || 'en',
                animationEnabled: true,
                musicEnabled: true,
                religiousMotifLabel: '',
                fontStyle: 'editorial-serif',
              }}
              photos={[]}
              interactiveCover={true}
              viewportMode={viewport}
            />
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-stone-900 border border-stone-800 p-5 text-stone-200 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Template Highlights</h3>
            <p className="text-xs text-stone-400 leading-relaxed">{template.description}</p>

            <ul className="space-y-2 text-xs">
              {template.featureList.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <div className="pt-3 border-t border-stone-800 text-xs space-y-1.5 text-stone-400">
              <div>
                <strong className="text-stone-200">Tier:</strong> {template.tier.toUpperCase()}
              </div>
              <div>
                <strong className="text-stone-200">Motion Engine:</strong> {template.animationStyle} ({template.animationComplexity})
              </div>
              <div>
                <strong className="text-stone-200">Collections:</strong> {template.culturalTags.join(', ')}
              </div>
            </div>

            {!template.isFree && (
              <div className="rounded-xl bg-amber-950/50 border border-amber-700/40 p-3 flex items-start gap-2 text-[11px] text-amber-200">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Preview access is free. Publishing your personalized link or exporting premium stationery unlocks securely upon checkout ({formatCurrency(template.priceInr)}).
                </span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
