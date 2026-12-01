import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brand';
import type { SystemSettingsRecord } from '@/types/domain';
import { platformService } from '@/services/platformService';
import { formatCurrency } from '@/utils/security';

export function PricingPage() {
  const [settings, setSettings] = useState<SystemSettingsRecord | null>(null);

  useEffect(() => {
    platformService.getSystemSettings().then(setSettings);
  }, []);

  const prices = settings?.tierBasePricesInr || {
    free: 0,
    basic: 49,
    advanced: 99,
    luxury: 199,
    'ultra-premium': 299,
  };

  const tiers = [
    { key: 'free', name: 'Complimentary Free', price: prices.free, desc: '3 full-featured starter suites with WhatsApp sharing & PDF.' },
    { key: 'basic', name: 'Basic Premium', price: prices.basic, desc: 'Essential cultural motifs, maps links, and photo spotlight.' },
    { key: 'advanced', name: 'Advanced Edition', price: prices.advanced, desc: 'Parallax motion, countdowns, and multi-function timelines.' },
    { key: 'luxury', name: 'Luxury Collection', price: prices.luxury, desc: 'Celestial shimmer particles, RTL Arabic/Urdu, & gold foil themes.' },
    { key: 'ultra-premium', name: 'Ultra Premium Velvet', price: prices['ultra-premium'], desc: 'Cinematic curtain seal reveal, ambient chime & royal stationery.' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-rose-900">Transparent Plans</p>
        <h1 className="font-display text-4xl font-bold text-stone-900">Simple Pay-Per-Invitation Pricing</h1>
        <p className="text-sm text-stone-600">
          No recurring subscriptions. Preview every template for free and pay only when publishing a premium suite. Try promo code <code className="font-mono font-bold text-rose-900">WELCOME20</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {tiers.map((tier) => (
          <div
            key={tier.key}
            className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-col justify-between space-y-5 shadow-xs"
          >
            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-stone-900">{tier.name}</h2>
              <div className="text-3xl font-extrabold text-rose-900">
                {tier.price === 0 ? '₹0' : formatCurrency(tier.price)}
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">{tier.desc}</p>
            </div>
            <Link
              to={`/explore?tier=${tier.key}`}
              className="w-full py-2.5 rounded-full bg-stone-900 hover:bg-rose-900 text-white text-center text-xs font-semibold transition"
            >
              Browse Tier
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <h1 className="font-display text-4xl font-bold text-stone-900">How {BRAND_CONFIG.productName} Works</h1>
      <div className="space-y-4">
        {[
          { title: '1. Select Occasion & Cultural Template', body: 'Start from Weddings, Birthdays, Anniversaries, or Other Special Occasions. Preview any design live in mobile and desktop frames.' },
          { title: '2. Customize Schedules, Languages & Traditions', body: 'Add multiple wedding functions (Roka, Mehndi, Haldi, Sangeet, Anand Karaj, Nikah, Reception), write custom greetings, or switch seamlessly to RTL languages like Urdu and Arabic.' },
          { title: '3. Upload Privacy-Safe Photographs', body: 'Images are strictly validated by signature bytes, stripped of EXIF GPS coordinates in your browser, compressed to WebP, and automatically deleted after event expiry.' },
          { title: '4. Publish, Share via WhatsApp & Export PDF', body: 'Generate a cryptographically random read-only link (/i/...) with QR code, encoded WhatsApp invitation text, and printable A4 PDF.' },
        ].map((s) => (
          <div key={s.title} className="rounded-2xl border border-stone-200 bg-white p-6 space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-stone-900">{s.title}</h2>
            <p className="text-sm text-stone-600 leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutUsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-4xl font-bold text-stone-900">About {BRAND_CONFIG.productName}</h1>
      <p className="text-base text-stone-700 leading-relaxed">
        {BRAND_CONFIG.productName} is built by {BRAND_CONFIG.legalEntity} to give families and event hosts worldwide an approachable studio for digital invitations that honors cultural diversity without sacrificing mobile speed or guest privacy.
      </p>
      <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3 text-sm text-stone-600">
        <div className="flex items-center gap-2 font-semibold text-stone-900">
          <ShieldCheck className="w-5 h-5 text-emerald-700" />
          <span>Privacy-First Engineering</span>
        </div>
        <p>
          Personal family photographs uploaded to invitations are temporary assets. Once your event concludes and the retention window expires, both the public invitation endpoint and underlying cloud storage files are purged.
        </p>
      </div>
    </div>
  );
}

export function ContactUsPage() {
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="space-y-4">
        <h1 className="font-display text-4xl font-bold text-stone-900">Contact Support</h1>
        <p className="text-sm text-stone-600">Have questions about templates, bulk events, refunds, or data privacy?</p>
        <div className="space-y-2 text-xs text-stone-700 pt-2">
          <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-rose-900" /> {BRAND_CONFIG.supportEmail}</p>
          <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-rose-900" /> {BRAND_CONFIG.contactPhone}</p>
          <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-rose-900" /> {BRAND_CONFIG.headquarters}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6">
        {sent ? (
          <div className="text-center py-8 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
            <h2 className="font-display text-2xl font-bold">Inquiry Recorded</h2>
            <p className="text-xs text-stone-600">
              Our support desk will respond to <strong>{email}</strong> shortly.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-stone-700">Your Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-stone-300" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-stone-700">Email Address</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-stone-300" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-stone-700">Message</label>
              <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-stone-300" />
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-rose-900 text-white font-semibold cursor-pointer">
              Send Message
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function FaqPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-4xl font-bold text-stone-900">Frequently Asked Questions</h1>
      <div className="space-y-3">
        {[
          { q: 'How long does my invitation link stay active?', a: 'Invitations remain active until the configured retention window after your final scheduled event date/time (default 7 days), after which expiration cleanup runs automatically.' },
          { q: 'Are payments secure?', a: 'Yes. Orders and HMAC signature verifications run strictly on trusted Firebase Cloud Functions using Razorpay. Client browsers never calculate authoritative prices.' },
          { q: 'Can I delete my invitation and photos immediately?', a: 'Yes. Deleting an invitation from your dashboard immediately deletes the public link and removes all uploaded photo assets and thumbnails.' },
        ].map((f) => (
          <div key={f.q} className="rounded-2xl border border-stone-200 bg-white p-5 space-y-1">
            <h2 className="font-semibold text-sm text-stone-900">{f.q}</h2>
            <p className="text-xs text-stone-600 leading-relaxed">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PolicyPage({
  title,
  sections,
}: {
  title: string;
  sections: Array<{ heading: string; body: string }>;
}) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-4xl font-bold text-stone-900">{title}</h1>
      <div className="space-y-4">
        {sections.map((s) => (
          <div key={s.heading} className="rounded-2xl border border-stone-200 bg-white p-6 space-y-1.5">
            <h2 className="font-display text-xl font-bold text-stone-900">{s.heading}</h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
