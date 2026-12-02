import { Link } from 'react-router-dom';
import { Sparkles, Eye, Check, Lock } from 'lucide-react';
import type { TemplateDefinition } from '@/types/domain';
import { formatCurrency } from '@/utils/security';

interface TemplateCardProps {
  template: TemplateDefinition;
  onPreview?: (template: TemplateDefinition) => void;
  onSelect?: (template: TemplateDefinition) => void;
  selected?: boolean;
}

export function TemplateCard({ template, onPreview, onSelect, selected }: TemplateCardProps) {
  const effectivePrice =
    template.promotionalPriceInr !== null &&
    template.promotionalPriceInr !== undefined &&
    template.promotionalPriceInr < template.priceInr
      ? template.promotionalPriceInr
      : template.priceInr;

  return (
    <article
      className={`group rounded-2xl border bg-white overflow-hidden transition-all flex flex-col ${
        selected
          ? 'border-rose-900 ring-2 ring-rose-900/20 shadow-md'
          : 'border-stone-200 hover:border-stone-300 hover:shadow-lg'
      }`}
    >
      <div className="relative aspect-[3/4] bg-stone-100 overflow-hidden">
        <img
          src={template.previewImageUrl}
          alt={`${template.name} template preview`}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
        />

        {/* Subtle interactive shimmer sweep on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-tr from-transparent via-white/15 to-transparent"
        />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold shadow-xs ${
              template.isFree
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-950/90 text-amber-300 border border-amber-400/30'
            }`}
          >
            {template.isFree ? 'FREE' : formatCurrency(effectivePrice)}
          </span>

          {template.isTrending && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/95 text-rose-900 shadow-xs">
              <Sparkles className="w-3 h-3" />
              <span>Trending</span>
            </span>
          )}
        </div>

        {/* Hover / Mobile Preview Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-stone-950/80 via-stone-950/40 to-transparent flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-white/90 capitalize">
            {template.animationStyle.replace('-', ' ')}
          </span>
          {onPreview ? (
            <button
              type="button"
              onClick={() => onPreview(template)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-stone-900 text-xs font-semibold hover:bg-amber-50 cursor-pointer shadow-sm"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          ) : (
            <Link
              to={`/templates/${template.id}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-stone-900 text-xs font-semibold hover:bg-amber-50 shadow-sm"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Details</span>
            </Link>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-stone-900 leading-snug">
              <Link to={`/templates/${template.id}`} className="hover:text-rose-900">
                {template.name}
              </Link>
            </h3>
            {!template.isFree && <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-1" />}
          </div>
          <p className="text-xs text-stone-500 mt-1 line-clamp-2">{template.description}</p>
        </div>

        <div className="flex flex-wrap gap-1">
          {template.culturalTags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[10px] font-medium"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
          {onSelect ? (
            <button
              type="button"
              onClick={() => onSelect(template)}
              className={`w-full py-2 rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 transition ${
                selected
                  ? 'bg-rose-900 text-white'
                  : 'bg-stone-900 text-white hover:bg-rose-900'
              }`}
            >
              {selected && <Check className="w-3.5 h-3.5" />}
              <span>{selected ? 'Selected' : 'Use This Template'}</span>
            </button>
          ) : (
            <Link
              to={`/create?template=${template.id}`}
              className="w-full py-2 rounded-xl bg-stone-900 hover:bg-rose-900 text-white text-center text-xs font-semibold transition"
            >
              Customize Template
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
