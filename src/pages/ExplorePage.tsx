import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { OccasionGroup, TemplateDefinition } from '@/types/domain';
import { platformService } from '@/services/platformService';
import { TemplateCard } from '@/components/TemplateCard';
import { TemplatePreviewModal } from '@/components/TemplatePreviewModal';

interface ExplorePageProps {
  lockedOccasion?: OccasionGroup;
  pageTitle?: string;
  pageSubtitle?: string;
}

const PAGE_SIZE = 8;

export function ExplorePage({ lockedOccasion, pageTitle, pageSubtitle }: ExplorePageProps) {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const [searchParams] = useSearchParams();

  const [templates, setTemplates] = useState<TemplateDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewTpl, setPreviewTpl] = useState<TemplateDefinition | null>(null);

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [occasion, setOccasion] = useState<string>(lockedOccasion || searchParams.get('occasion') || 'ALL');
  const [culture, setCulture] = useState<string>(searchParams.get('culture') || 'ALL');
  const [country, setCountry] = useState<string>('ALL');
  const [language, setLanguage] = useState<string>('ALL');
  const [tierType, setTierType] = useState<string>(searchParams.get('tier') || 'ALL');
  const [animStyle, setAnimStyle] = useState<string>('ALL');
  const [colorTheme, setColorTheme] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<string>(searchParams.get('sort') || 'popular');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    if (lockedOccasion) setOccasion(lockedOccasion);
  }, [lockedOccasion]);

  useEffect(() => {
    platformService
      .listTemplates(false)
      .then(setTemplates)
      .finally(() => setLoading(false));
  }, []);

  const facetOptions = useMemo(() => {
    const cultures = new Set<string>();
    const countries = new Set<string>();
    const languages = new Set<string>();
    const colors = new Set<string>();
    templates.forEach((t) => {
      t.culturalTags.forEach((c) => cultures.add(c));
      t.countries.forEach((c) => countries.add(c));
      t.languages.forEach((l) => languages.add(l));
      colors.add(t.colorTheme);
    });
    return {
      cultures: Array.from(cultures).sort(),
      countries: Array.from(countries).sort(),
      languages: Array.from(languages).sort(),
      colors: Array.from(colors).sort(),
    };
  }, [templates]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = templates.filter((t) => {
      if (categorySlug && t.categorySlug !== categorySlug && t.occasionGroup !== categorySlug) {
        return false;
      }
      if (occasion !== 'ALL' && t.occasionGroup !== occasion) return false;
      if (culture !== 'ALL' && !t.culturalTags.includes(culture as never)) return false;
      if (country !== 'ALL' && !t.countries.includes(country)) return false;
      if (language !== 'ALL' && !t.languages.includes(language as never)) return false;
      if (tierType === 'free' && !t.isFree) return false;
      if (tierType === 'paid' && t.isFree) return false;
      if (
        ['basic', 'advanced', 'luxury', 'ultra-premium'].includes(tierType) &&
        t.tier !== tierType
      ) {
        return false;
      }
      if (animStyle !== 'ALL' && t.animationStyle !== animStyle) return false;
      if (colorTheme !== 'ALL' && t.colorTheme !== colorTheme) return false;
      if (q) {
        const hay = [
          t.name,
          t.description,
          t.occasionGroup,
          t.colorTheme,
          ...t.culturalTags,
          ...t.featureList,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'price-asc') return a.priceInr - b.priceInr;
      if (sortBy === 'price-desc') return b.priceInr - a.priceInr;
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      return b.purchaseCount - a.purchaseCount;
    });
  }, [
    templates,
    categorySlug,
    occasion,
    culture,
    country,
    language,
    tierType,
    animStyle,
    colorTheme,
    search,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearch('');
    if (!lockedOccasion) setOccasion('ALL');
    setCulture('ALL');
    setCountry('ALL');
    setLanguage('ALL');
    setTierType('ALL');
    setAnimStyle('ALL');
    setColorTheme('ALL');
    setSortBy('popular');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-rose-900">Template Gallery</p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-stone-900">
          {pageTitle ||
            (categorySlug
              ? `${categorySlug.replace('-', ' ')} Invitations`
              : 'Explore Digital Invitation Templates')}
        </h1>
        <p className="text-sm text-stone-600 max-w-2xl">
          {pageSubtitle ||
            'Filter by tradition, language, animation complexity, color palette, or price tier.'}
        </p>
      </header>

      {/* Search & Multi-Facet Filter Bar */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates, communities, keywords (e.g. Anand Karaj, Nikah, Minimal, Confetti)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-xs sm:text-sm"
            />
          </div>
          <select
            aria-label="Sort templates"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold bg-white"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="newest">Sort: Newest Arrivals</option>
            <option value="price-asc">Sort: Price Low to High</option>
            <option value="price-desc">Sort: Price High to Low</option>
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
          {!lockedOccasion && (
            <select
              aria-label="Filter by Occasion"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-stone-200 bg-stone-50"
            >
              <option value="ALL">All Occasions</option>
              <option value="weddings">Weddings</option>
              <option value="birthdays">Birthdays</option>
              <option value="anniversaries">Anniversaries</option>
              <option value="other">Other Events</option>
            </select>
          )}

          <select
            aria-label="Filter by Culture"
            value={culture}
            onChange={(e) => setCulture(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-stone-200 bg-stone-50"
          >
            <option value="ALL">All Traditions</option>
            {facetOptions.cultures.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            aria-label="Filter by Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-stone-200 bg-stone-50"
          >
            <option value="ALL">All Countries</option>
            {facetOptions.countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            aria-label="Filter by Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-stone-200 bg-stone-50"
          >
            <option value="ALL">All Languages</option>
            {facetOptions.languages.map((l) => (
              <option key={l} value={l}>{l.toUpperCase()}</option>
            ))}
          </select>

          <select
            aria-label="Filter by Price or Tier"
            value={tierType}
            onChange={(e) => setTierType(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-stone-200 bg-stone-50"
          >
            <option value="ALL">Free & Paid</option>
            <option value="free">Free Only (₹0)</option>
            <option value="paid">Premium Paid</option>
            <option value="basic">Basic (₹49)</option>
            <option value="advanced">Advanced (₹99)</option>
            <option value="luxury">Luxury (₹199)</option>
            <option value="ultra-premium">Ultra Premium (₹299)</option>
          </select>

          <select
            aria-label="Filter by Animation Style"
            value={animStyle}
            onChange={(e) => setAnimStyle(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-stone-200 bg-stone-50"
          >
            <option value="ALL">All Animations</option>
            <option value="floral-petals">Floral Petals</option>
            <option value="confetti-burst">Confetti Burst</option>
            <option value="royal-curtain">Royal Curtain</option>
            <option value="celestial-shimmer">Celestial Shimmer</option>
            <option value="parallax-editorial">Parallax Editorial</option>
            <option value="minimal-fade">Minimal Fade</option>
          </select>

          <select
            aria-label="Filter by Color Theme"
            value={colorTheme}
            onChange={(e) => setColorTheme(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-stone-200 bg-stone-50"
          >
            <option value="ALL">All Colors</option>
            {facetOptions.colors.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} matching templates</span>
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-rose-900 font-semibold hover:underline cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear Filters</span>
          </button>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="p-12 text-center text-sm text-stone-500">Loading templates...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center space-y-3">
          <p className="font-display text-2xl font-bold text-stone-900">No templates matched your filter</p>
          <p className="text-xs text-stone-500">Try clearing one or more cultural or price filters.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2 rounded-full bg-rose-900 text-white text-xs font-semibold cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filtered.slice(0, visibleCount).map((tpl) => (
              <TemplateCard key={tpl.id} template={tpl} onPreview={setPreviewTpl} />
            ))}
          </div>

          {visibleCount < filtered.length && (
            <div className="text-center pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-6 py-2.5 rounded-full border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold cursor-pointer"
              >
                Load More Templates
              </button>
            </div>
          )}
        </>
      )}

      <TemplatePreviewModal template={previewTpl} onClose={() => setPreviewTpl(null)} />
    </div>
  );
}
