import type { CulturalTag, TemplateDefinition } from '@/types/domain';

export type OrnamentVariant =
  | 'royal-arch'
  | 'marigold-garland'
  | 'arabesque-dome'
  | 'botanical-wreath'
  | 'minimal-crest'
  | 'confetti-sparkles'
  | 'kintsugi-frame'
  | 'kalash-lotus';

export function resolveTemplateOrnament(template: Pick<TemplateDefinition, 'id' | 'culturalTags' | 'occasionGroup'>): OrnamentVariant {
  if (template.id.includes('udaipur') || template.id.includes('anand')) return 'royal-arch';
  if (template.id.includes('noor') || template.culturalTags.includes('Muslim')) return 'arabesque-dome';
  if (template.id.includes('provence') || template.culturalTags.includes('Christian')) return 'botanical-wreath';
  if (template.id.includes('confetti') || template.occasionGroup === 'birthdays') return 'confetti-sparkles';
  if (template.id.includes('grah-pravesh')) return 'kalash-lotus';
  if (template.id.includes('kintsugi')) return 'kintsugi-frame';
  if (template.id.includes('marigold')) return 'marigold-garland';
  return 'minimal-crest';
}

interface VectorOrnamentProps {
  variant: OrnamentVariant;
  accentColor: string;
  primaryColor: string;
}

/**
 * Crisp scalable vector SVG ornaments rendered cleanly inside invitation frames and PDF previews.
 */
export function VectorCornerOrnaments({ variant, accentColor, primaryColor }: VectorOrnamentProps) {
  if (variant === 'royal-arch' || variant === 'arabesque-dome') {
    return (
      <>
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none absolute top-2 left-2 w-14 h-14 opacity-75"
          fill="none"
        >
          <path d="M6 110V26C6 14 14 6 26 6h84" stroke={accentColor} strokeWidth="2" />
          <path d="M16 90V28C16 20 20 16 28 16h62" stroke={primaryColor} strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="24" cy="24" r="5" fill={accentColor} />
          <path d="M24 12v24M12 24h24" stroke={accentColor} strokeWidth="1.2" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none absolute top-2 right-2 w-14 h-14 opacity-75 scale-x-[-1]"
          fill="none"
        >
          <path d="M6 110V26C6 14 14 6 26 6h84" stroke={accentColor} strokeWidth="2" />
          <path d="M16 90V28C16 20 20 16 28 16h62" stroke={primaryColor} strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="24" cy="24" r="5" fill={accentColor} />
          <path d="M24 12v24M12 24h24" stroke={accentColor} strokeWidth="1.2" />
        </svg>
      </>
    );
  }

  if (variant === 'botanical-wreath') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 240 44"
        className="mx-auto w-48 h-10 opacity-85"
        fill="none"
      >
        <path
          d="M20 22 C65 6, 95 36, 120 22 C145 8, 175 38, 220 22"
          stroke={accentColor}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <ellipse cx="62" cy="14" rx="8" ry="3.5" transform="rotate(-24 62 14)" fill={accentColor} fillOpacity="0.45" />
        <ellipse cx="86" cy="28" rx="7" ry="3" transform="rotate(20 86 28)" fill={primaryColor} fillOpacity="0.45" />
        <ellipse cx="154" cy="14" rx="7" ry="3" transform="rotate(-20 154 14)" fill={primaryColor} fillOpacity="0.45" />
        <ellipse cx="178" cy="28" rx="8" ry="3.5" transform="rotate(24 178 28)" fill={accentColor} fillOpacity="0.45" />
        <circle cx="120" cy="22" r="4.5" fill={primaryColor} />
      </svg>
    );
  }

  if (variant === 'kalash-lotus' || variant === 'marigold-garland') {
    return (
      <svg aria-hidden="true" viewBox="0 0 180 54" className="mx-auto w-40 h-11" fill="none">
        <path
          d="M90 10 C82 22, 82 32, 90 42 C98 32, 98 22, 90 10Z"
          fill={accentColor}
          fillOpacity="0.85"
        />
        <path
          d="M90 40 C74 34, 68 22, 74 14 C82 20, 86 30, 90 40Z"
          fill={primaryColor}
          fillOpacity="0.7"
        />
        <path
          d="M90 40 C106 34, 112 22, 106 14 C98 20, 94 30, 90 40Z"
          fill={primaryColor}
          fillOpacity="0.7"
        />
        <path d="M18 28h50M112 28h50" stroke={accentColor} strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="18" cy="28" r="3" fill={accentColor} />
        <circle cx="162" cy="28" r="3" fill={accentColor} />
      </svg>
    );
  }

  if (variant === 'confetti-sparkles') {
    return (
      <svg aria-hidden="true" viewBox="0 0 220 40" className="mx-auto w-44 h-9" fill="none">
        <path d="M110 4 L113 15 L124 18 L113 21 L110 32 L107 21 L96 18 L107 15 Z" fill={accentColor} />
        <circle cx="66" cy="18" r="4" fill={primaryColor} fillOpacity="0.75" />
        <circle cx="154" cy="18" r="4" fill={primaryColor} fillOpacity="0.75" />
        <rect x="34" y="14" width="7" height="7" rx="1.5" transform="rotate(25 37 17)" fill={accentColor} />
        <rect x="179" y="14" width="7" height="7" rx="1.5" transform="rotate(-25 182 17)" fill={accentColor} />
      </svg>
    );
  }

  if (variant === 'kintsugi-frame') {
    return (
      <svg aria-hidden="true" viewBox="0 0 220 32" className="mx-auto w-44 h-8" fill="none">
        <path
          d="M10 16 L58 16 L72 8 L92 24 L112 10 L132 22 L152 16 L210 16"
          stroke={accentColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Minimal Crest
  return (
    <svg aria-hidden="true" viewBox="0 0 180 28" className="mx-auto w-36 h-6 opacity-75" fill="none">
      <line x1="12" y1="14" x2="74" y2="14" stroke={accentColor} strokeWidth="1" />
      <polygon points="90,5 99,14 90,23 81,14" stroke={accentColor} strokeWidth="1.4" fill="none" />
      <line x1="106" y1="14" x2="168" y2="14" stroke={accentColor} strokeWidth="1" />
    </svg>
  );
}

export function VectorMonogramSeal({
  initials,
  accentColor,
  primaryColor,
}: {
  initials: string;
  accentColor: string;
  primaryColor: string;
}) {
  return (
    <div className="relative inline-flex items-center justify-center w-16 h-16">
      <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
        <circle cx="40" cy="40" r="35" fill={primaryColor} fillOpacity="0.1" stroke={accentColor} strokeWidth="1.8" />
        <circle cx="40" cy="40" r="29" fill="none" stroke={accentColor} strokeWidth="0.9" strokeDasharray="3 3" />
      </svg>
      <span
        className="absolute font-display text-lg font-bold tracking-wider"
        style={{ color: primaryColor }}
      >
        {initials}
      </span>
    </div>
  );
}
