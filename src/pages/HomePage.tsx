import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  Share2,
  FileDown,
  Clock,
  Globe,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import type { CategoryDefinition, TemplateDefinition } from '@/types/domain';
import { BRAND_CONFIG } from '@/config/brand';
import { platformService } from '@/services/platformService';
import { createSampleEventDetails } from '@/data/seedCatalog';
import { InvitationRenderer } from '@/features/renderer/InvitationRenderer';
import { TemplateCard } from '@/components/TemplateCard';
import { TemplatePreviewModal } from '@/components/TemplatePreviewModal';

const CULTURAL_COLLECTIONS = [
  'Indian Traditional',
  'Punjabi',
  'Sikh',
  'Hindu',
  'Muslim',
  'Christian',
  'Jain',
  'Buddhist',
  'Western',
  'European',
  'Middle Eastern',
  'East Asian',
  'African-inspired',
  'Minimalist International',
];

const HOME_FAQS = [
  {
    q: 'Are there free templates I can publish right away?',
    a: 'Yes. InviteStudio includes 3 permanently free templates covering weddings, birthdays, anniversaries, and custom events with full WhatsApp sharing, QR codes, and PDF export.',
  },
  {
    q: 'What happens to my uploaded photos after my event ends?',
    a: 'Every published invitation has a timezone-aware expiration timestamp. After your configured retention window closes, the public link stops serving content and uploaded photos + thumbnails are permanently deleted from storage.',
  },
  {
    q: 'Can I customize ceremony names and languages for my community?',
    a: 'Yes. Nothing is locked to a rigid script. You can freely edit ceremony titles, family greetings, blessing headings, and switch between 8 languages including Hindi, Punjabi, Urdu, Arabic (RTL), French, Spanish, German, and English.',
  },
  {
    q: 'Do animated invitations export to PDF?',
    a: 'Yes. Supported templates generate clean multi-page A4 PDFs including your wedding schedules and QR code. Static PDFs preserve layout cleanly, while interactive motion and audio remain exclusive to your shareable web link.',
  },
];

export function HomePage() {
  const [templates, setTemplates] = useState<TemplateDefinition[]>([]);
  const [categories, setCategories] = useState<CategoryDefinition[]>([]);
  const [previewTpl, setPreviewTpl] = useState<TemplateDefinition | null>(null);

  useEffect(() => {
    Promise.all([platformService.listTemplates(false), platformService.listCategories(false)]).then(
      ([tpls, cats]) => {
        setTemplates(tpls);
        setCategories(cats);
      }
    );
  }, []);

  const trending = templates.filter((t) => t.isTrending).slice(0, 4);
  const featuredPremium = templates.filter((t) => !t.isFree && t.isFeatured).slice(0, 4);
  const freeTemplates = templates.filter((t) => t.isFree).slice(0, 3);
  const heroTemplate = templates.find((t) => t.id === 'tpl-paid-udaipur-palace') || templates[0];

  return (
    <div className="space-y-20 pb-12">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-stone-950 via-stone-900 to-stone-950 text-white py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Mobile-First • Multilingual RTL • Privacy-Auto-Expiry</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight">
              {BRAND_CONFIG.heroHeadline}
            </h1>

            <p className="text-base sm:text-lg text-stone-300 leading-relaxed max-w-xl">
              {BRAND_CONFIG.heroSubheading}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/create"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-rose-700 hover:bg-rose-600 text-white text-sm font-semibold shadow-lg transition"
              >
                <span>Create Your Invitation</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-stone-600 hover:border-white text-white text-sm font-semibold transition"
              >
                <span>Explore Templates</span>
              </Link>
            </div>

            <div className="pt-4 flex flex-wrap gap-5 text-xs text-stone-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 3 Free Templates Forever
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Instant WhatsApp & QR
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Automatic Photo Cleanup
              </span>
            </div>
          </motion.div>

          {/* Animated Live Hero Preview */}
          <div className="lg:col-span-6">
            {heroTemplate && (
              <div className="max-w-md mx-auto">
                <InvitationRenderer
                  template={heroTemplate}
                  eventDetails={createSampleEventDetails('weddings')}
                  designConfig={{
                    language: 'en',
                    animationEnabled: true,
                    musicEnabled: false,
                    religiousMotifLabel: 'With Blessings & Joy',
                    fontStyle: 'editorial-serif',
                  }}
                  photos={[]}
                  interactiveCover={false}
                  viewportMode="mobile"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. POPULAR OCCASIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-rose-900">Occasions</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900">
              Crafted for Every Milestone
            </h2>
          </div>
          <Link to="/occasions" className="text-sm font-semibold text-rose-900 hover:underline">
            Browse all occasions →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/${cat.occasionGroup === 'other' ? 'occasions' : cat.occasionGroup}`}
              className="rounded-2xl border border-stone-200 bg-white p-6 hover:border-rose-900/40 hover:shadow-md transition space-y-3"
            >
              <h3 className="font-display text-2xl font-bold text-stone-900">{cat.name}</h3>
              <p className="text-xs text-stone-500 leading-relaxed">{cat.description}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {cat.subcategories.slice(0, 4).map((sub) => (
                  <span
                    key={sub}
                    className="px-2 py-0.5 rounded-full bg-stone-100 text-[10px] font-medium text-stone-700"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. TRENDING TEMPLATES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-rose-900">Trending Now</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900">
              Most Loved Designs
            </h2>
          </div>
          <Link to="/explore?sort=popular" className="text-sm font-semibold text-rose-900 hover:underline">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {trending.map((tpl) => (
            <TemplateCard key={tpl.id} template={tpl} onPreview={setPreviewTpl} />
          ))}
        </div>
      </section>

      {/* 4. FEATURED PREMIUM TEMPLATES */}
      <section className="bg-stone-100/80 py-14 border-y border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-700">Signature Suites</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900">
                Featured Premium Editions
              </h2>
            </div>
            <Link to="/explore?tier=paid" className="text-sm font-semibold text-rose-900 hover:underline">
              Explore Premium →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredPremium.map((tpl) => (
              <TemplateCard key={tpl.id} template={tpl} onPreview={setPreviewTpl} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. FREE TEMPLATES (EXACTLY 3) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Zero Cost Start</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900">
              3 Complimentary Free Templates
            </h2>
          </div>
          <Link to="/explore?tier=free" className="text-sm font-semibold text-rose-900 hover:underline">
            Start Free →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {freeTemplates.map((tpl) => (
            <TemplateCard key={tpl.id} template={tpl} onPreview={setPreviewTpl} />
          ))}
        </div>
      </section>

      {/* 6. HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-rose-900">Effortless Workflow</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900">
            From Idea to WhatsApp Link in Minutes
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[
            { step: '01', title: 'Pick Occasion & Style', desc: 'Choose free or premium culturally authentic templates.' },
            { step: '02', title: 'Personalize Details', desc: 'Enter multi-function schedules, venue Maps link, and language.' },
            { step: '03', title: 'Add Photos Safely', desc: 'Upload up to 5 photos with automatic EXIF privacy stripping.' },
            { step: '04', title: 'Publish & Share', desc: 'Get an unguessable URL, QR code, WhatsApp message, and A4 PDF.' },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-stone-200 bg-white p-6 space-y-2">
              <span className="font-mono text-xs font-bold text-rose-900">{item.step}</span>
              <h3 className="font-display text-xl font-bold text-stone-900">{item.title}</h3>
              <p className="text-xs text-stone-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. WHY CHOOSE US */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-stone-950 text-white p-8 sm:p-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { icon: Smartphone, title: 'Mobile-First Experience', desc: 'Crafted cleanly for 320px–430px phones as well as widescreen desktops.' },
            { icon: ShieldCheck, title: 'Automatic Photo Expiry', desc: 'Guest photos are temporary — automatically deleted from Storage after your event.' },
            { icon: Share2, title: 'WhatsApp & QR Ready', desc: 'One-tap encoded WhatsApp sharing plus printable PNG QR codes.' },
            { icon: FileDown, title: 'Clean PDF Stationery', desc: 'Export multi-page A4 schedules with embedded fonts and QR pass.' },
            { icon: Globe, title: 'Multicultural & RTL', desc: 'Supports English, Hindi, Punjabi, Urdu, Arabic, French, Spanish, and German.' },
            { icon: Clock, title: 'Verified Checkout', desc: 'Server-verified Razorpay order pricing and tamper-proof entitlements.' },
          ].map((feat) => (
            <div key={feat.title} className="space-y-2">
              <feat.icon className="w-6 h-6 text-amber-400" />
              <h3 className="font-display text-xl font-bold">{feat.title}</h3>
              <p className="text-xs text-stone-400 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. CULTURAL COLLECTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="text-center space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-rose-900">Global Traditions</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900">
            Cultural Collections
          </h2>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {CULTURAL_COLLECTIONS.map((col) => (
            <Link
              key={col}
              to={`/explore?culture=${encodeURIComponent(col)}`}
              className="px-4 py-2 rounded-full border border-stone-300 bg-white hover:border-rose-900 hover:text-rose-900 text-xs font-semibold transition"
            >
              {col}
            </Link>
          ))}
        </div>
      </section>

      {/* 9. ARCHITECTURAL QUALITY & TRANSPARENCY (Replaces fake testimonials with honest product guarantees) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-rose-900">Built For Real Families</p>
            <h2 className="font-display text-3xl font-bold text-stone-900 mt-1">
              Respectful of Every Tradition & Privacy
            </h2>
          </div>
          <div className="space-y-2 text-xs text-stone-600 leading-relaxed">
            <p className="font-bold text-stone-900">No Rigid Assumptions</p>
            <p>
              Whether you are hosting an Anand Karaj, Nikah, Hindu Phere, Christian Cathedral ceremony, Jain celebration, or secular gathering, every ceremony title and blessing line is yours to write.
            </p>
          </div>
          <div className="space-y-2 text-xs text-stone-600 leading-relaxed">
            <p className="font-bold text-stone-900">Zero Permanent Photo Clutter</p>
            <p>
              Unlike generic link builders that keep family photos exposed indefinitely, InviteStudio enforces strict link expiry and asset purging after celebrations conclude.
            </p>
          </div>
        </div>
      </section>

      {/* 10. FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="text-center space-y-1">
          <h2 className="font-display text-3xl font-bold text-stone-900">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-3">
          {HOME_FAQS.map((item) => (
            <div key={item.q} className="rounded-2xl border border-stone-200 bg-white p-5 space-y-1.5">
              <h3 className="font-semibold text-sm text-stone-900 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-rose-800 shrink-0" />
                <span>{item.q}</span>
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed pl-6">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 11. FINAL CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-rose-900 text-white p-8 sm:p-12 text-center space-y-5 shadow-xl">
          <h2 className="font-display text-3xl sm:text-5xl font-bold">
            Ready to Craft Your Invitation?
          </h2>
          <p className="text-sm sm:text-base text-rose-100 max-w-xl mx-auto">
            Start with any of our 3 complimentary templates or unlock a signature luxury edition.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/create"
              className="px-7 py-3.5 rounded-full bg-white text-rose-950 font-semibold text-sm hover:bg-amber-50 transition"
            >
              Start Creating Free
            </Link>
            <Link
              to="/explore"
              className="px-7 py-3.5 rounded-full border border-rose-300 text-white font-semibold text-sm hover:bg-rose-800 transition"
            >
              Browse All Templates
            </Link>
          </div>
        </div>
      </section>

      <TemplatePreviewModal template={previewTpl} onClose={() => setPreviewTpl(null)} />
    </div>
  );
}
