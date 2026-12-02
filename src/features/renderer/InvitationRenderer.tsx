import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, Phone, Mail, Sparkles, Shirt, Info } from 'lucide-react';
import type {
  InvitationDesignConfig,
  InvitationEventDetails,
  PhotoAsset,
  TemplateDefinition,
} from '@/types/domain';
import { getLanguageMeta, getTranslation, isRtlLanguage } from '@/config/i18n';
import { formatLocaleDate, isValidSafeExternalUrl } from '@/utils/security';
import { getCountdownParts } from '@/utils/expiration';
import { InvitationAnimationLayer } from './InvitationAnimationLayer';
import {
  VectorCornerOrnaments,
  VectorMonogramSeal,
  resolveTemplateOrnament,
} from '@/components/ornaments/TemplateOrnaments';
import royalArchSvg from '@/assets/templates/vectors/royal-arch.svg';
import botanicalDividerSvg from '@/assets/templates/vectors/botanical-divider.svg';
import islamicStarSvg from '@/assets/templates/vectors/islamic-star.svg';

interface InvitationRendererProps {
  template: TemplateDefinition;
  eventDetails: InvitationEventDetails;
  designConfig: InvitationDesignConfig;
  photos: PhotoAsset[];
  interactiveCover?: boolean;
  viewportMode?: 'mobile' | 'desktop';
}

function getInitials(details: InvitationEventDetails): string {
  if (details.coupleNames?.partnerOne && details.coupleNames?.partnerTwo) {
    return `${details.coupleNames.partnerOne.charAt(0).toUpperCase()}&${details.coupleNames.partnerTwo
      .charAt(0)
      .toUpperCase()}`;
  }
  if (details.birthdayPersonName) {
    return details.birthdayPersonName.slice(0, 2).toUpperCase();
  }
  return (details.title || 'IS').slice(0, 2).toUpperCase();
}

/**
 * SINGLE UNIFIED INVITATION RENDERING ENGINE.
 * Combines template JPG/PNG backdrop photography, crisp SVG vector ornaments,
 * dynamic monogram seals, Framer Motion + GSAP animations, and real-time countdowns.
 */
export function InvitationRenderer({
  template,
  eventDetails,
  designConfig,
  photos,
  interactiveCover = false,
  viewportMode = 'desktop',
}: InvitationRendererProps) {
  const t = getTranslation(designConfig.language);
  const langMeta = getLanguageMeta(designConfig.language);
  const rtl = isRtlLanguage(designConfig.language);
  const accentColor = designConfig.customAccentHex || template.palette.accent;
  const palette = template.palette;
  const ornamentVariant = resolveTemplateOrnament(template);

  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(eventDetails.date, eventDetails.startTime)
  );

  useEffect(() => {
    setCountdown(getCountdownParts(eventDetails.date, eventDetails.startTime));
    const timer = window.setInterval(() => {
      setCountdown(getCountdownParts(eventDetails.date, eventDetails.startTime));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [eventDetails.date, eventDetails.startTime]);

  const primaryHeadline =
    eventDetails.coupleNames?.partnerOne && eventDetails.coupleNames?.partnerTwo
      ? `${eventDetails.coupleNames.partnerOne} & ${eventDetails.coupleNames.partnerTwo}`
      : eventDetails.birthdayPersonName
      ? eventDetails.birthdayPersonName
      : eventDetails.title || 'Special Celebration';

  const heroPhoto = photos.find((p) => p.role === 'hero' || p.role === 'couple') || photos[0];
  const galleryPhotos = photos.filter((p) => p.id !== heroPhoto?.id);
  const initials = getInitials(eventDetails);

  const fontHeadingClass =
    designConfig.fontStyle === 'editorial-serif' ? 'font-display' : 'font-sans-ui';

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className={`mx-auto transition-all duration-300 ${
        viewportMode === 'mobile' ? 'max-w-[390px]' : 'max-w-2xl'
      }`}
    >
      <InvitationAnimationLayer
        style={template.animationStyle}
        accentHex={accentColor}
        backgroundUrl={template.previewImageUrl}
        animationEnabled={designConfig.animationEnabled}
        musicEnabled={designConfig.musicEnabled}
        openButtonLabel={t.openInvitation}
        headline={primaryHeadline}
        isInteractiveCover={interactiveCover}
      >
        <article
          className="relative rounded-2xl border-2 shadow-2xl overflow-hidden"
          style={{
            backgroundColor: palette.background,
            color: palette.text,
            borderColor: accentColor,
          }}
        >
          {/* Bespoke Template JPG / PNG Artwork Backdrop Frame */}
          {template.previewImageUrl && (
            <img
              src={template.previewImageUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
            />
          )}

          {/* Inner Stationery Sheet with Frosting & Vector Ornaments */}
          <div
            className="m-3 sm:m-6 rounded-xl border p-5 sm:p-10 space-y-7 relative backdrop-blur-[2px] shadow-inner"
            style={{
              backgroundColor: `${palette.surface}eb`,
              borderColor: palette.border,
            }}
          >
            {/* Top Vector SVG Ornaments */}
            <VectorCornerOrnaments
              variant={ornamentVariant}
              accentColor={accentColor}
              primaryColor={palette.primary}
            />

            {/* Featured Vector Illustration Banner for Cultural Suites */}
            {ornamentVariant === 'royal-arch' && (
              <img src={royalArchSvg} alt="" aria-hidden="true" className="mx-auto w-48 h-14 opacity-90" />
            )}
            {ornamentVariant === 'botanical-wreath' && (
              <img src={botanicalDividerSvg} alt="" aria-hidden="true" className="mx-auto w-48 h-12 opacity-90" />
            )}
            {ornamentVariant === 'arabesque-dome' && (
              <img src={islamicStarSvg} alt="" aria-hidden="true" className="mx-auto w-14 h-14 opacity-90" />
            )}

            {/* Dynamic Monogram Crest */}
            <div className="flex justify-center">
              <VectorMonogramSeal
                initials={initials}
                accentColor={accentColor}
                primaryColor={palette.primary}
              />
            </div>

            {/* Customizable Religious / Blessing Heading */}
            {designConfig.religiousMotifLabel?.trim() && (
              <p
                className="text-center text-xs sm:text-sm font-semibold tracking-widest uppercase"
                style={{ color: accentColor }}
              >
                {designConfig.religiousMotifLabel}
              </p>
            )}

            {/* Header Invitation Intro */}
            <header className="text-center space-y-3">
              {eventDetails.familyDetails && (
                <p className="text-xs sm:text-sm italic" style={{ color: palette.mutedText }}>
                  {eventDetails.familyDetails}
                </p>
              )}

              <p
                className="text-xs uppercase tracking-[0.22em] font-semibold"
                style={{ color: accentColor }}
              >
                {t.cordiallyInvite}
              </p>

              <motion.h1
                initial={designConfig.animationEnabled ? { opacity: 0, y: 10 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.1 }}
                className={`${fontHeadingClass} text-3xl sm:text-5xl font-bold leading-tight tracking-tight`}
                style={{ color: palette.primary }}
              >
                {primaryHeadline}
              </motion.h1>

              {eventDetails.occasionGroup === 'birthdays' && eventDetails.birthdayAge !== undefined && (
                <div
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold border"
                  style={{ borderColor: accentColor, color: palette.primary }}
                >
                  <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  <span>
                    {t.turningAge} {eventDetails.birthdayAge}
                    {eventDetails.birthdayTheme ? ` • ${eventDetails.birthdayTheme}` : ''}
                  </span>
                </div>
              )}

              {eventDetails.occasionGroup === 'anniversaries' && eventDetails.anniversaryYears && (
                <div
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold border"
                  style={{ borderColor: accentColor, color: palette.primary }}
                >
                  <span>
                    {eventDetails.anniversaryYears} {t.yearsTogether}
                  </span>
                </div>
              )}

              {eventDetails.ceremonyName && (
                <p className="text-sm sm:text-base font-semibold tracking-wide" style={{ color: palette.text }}>
                  {eventDetails.ceremonyName}
                </p>
              )}
            </header>

            {/* Primary Portrait / Artwork Showcase Frame */}
            {heroPhoto ? (
              <motion.div
                initial={designConfig.animationEnabled ? { opacity: 0, scale: 0.94 } : false}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.65 }}
                className="mx-auto max-w-sm rounded-2xl overflow-hidden border-2 shadow-xl aspect-[4/3]"
                style={{ borderColor: accentColor }}
              >
                <img
                  src={heroPhoto.url}
                  alt={primaryHeadline}
                  className="w-full h-full object-cover"
                  style={{
                    objectPosition: `${heroPhoto.position.x}% ${heroPhoto.position.y}%`,
                    transform: `scale(${heroPhoto.position.scale || 1})`,
                  }}
                />
              </motion.div>
            ) : (
              template.previewImageUrl && (
                <motion.div
                  initial={designConfig.animationEnabled ? { opacity: 0, scale: 0.96 } : false}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6 }}
                  className="mx-auto max-w-xs rounded-2xl overflow-hidden border shadow-md aspect-[16/9]"
                  style={{ borderColor: palette.border }}
                >
                  <img
                    src={template.previewImageUrl}
                    alt={`${template.name} artwork`}
                    className="w-full h-full object-cover"
                  />
                </motion.div>
              )
            )}

            {eventDetails.description && (
              <p
                className="text-center text-sm sm:text-base leading-relaxed max-w-lg mx-auto"
                style={{ color: palette.mutedText }}
              >
                {eventDetails.description}
              </p>
            )}

            {/* Save the Date + Animated Countdown */}
            <section
              className="rounded-xl border p-5 text-center space-y-4 shadow-xs"
              style={{
                borderColor: palette.border,
                backgroundColor: palette.background,
              }}
            >
              <p className="text-[11px] uppercase tracking-[0.2em] font-bold" style={{ color: accentColor }}>
                {t.saveTheDate}
              </p>

              <div className="space-y-1.5">
                <p className={`${fontHeadingClass} text-xl sm:text-2xl font-bold`} style={{ color: palette.primary }}>
                  {formatLocaleDate(eventDetails.date, langMeta.locale)}
                </p>
                <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm" style={{ color: palette.mutedText }}>
                  <Clock className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  <span>
                    {eventDetails.startTime} – {eventDetails.endTime} ({eventDetails.timeZone})
                  </span>
                </p>
              </div>

              {!countdown.isPast && (
                <div className="pt-2">
                  <p className="text-[10px] uppercase tracking-widest mb-2" style={{ color: palette.mutedText }}>
                    {t.countdownTitle}
                  </p>
                  <div className="grid grid-cols-4 gap-2 max-w-xs mx-auto">
                    {[
                      { val: countdown.days, label: t.days },
                      { val: countdown.hours, label: t.hours },
                      { val: countdown.minutes, label: t.minutes },
                      { val: countdown.seconds, label: t.seconds },
                    ].map((box) => (
                      <motion.div
                        key={box.label}
                        whileHover={designConfig.animationEnabled ? { y: -2, scale: 1.04 } : undefined}
                        className="rounded-lg border py-2 px-1 transition-shadow"
                        style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                      >
                        <div className="text-lg sm:text-xl font-bold" style={{ color: palette.primary }}>
                          {String(box.val).padStart(2, '0')}
                        </div>
                        <div className="text-[10px] uppercase" style={{ color: palette.mutedText }}>
                          {box.label}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Multi-Function Wedding Itinerary */}
            {eventDetails.functions && eventDetails.functions.length > 0 && (
              <section className="space-y-3">
                <h2
                  className={`${fontHeadingClass} text-xl sm:text-2xl font-bold text-center`}
                  style={{ color: palette.primary }}
                >
                  {t.celebrationSchedule}
                </h2>
                <div className="space-y-2.5">
                  {eventDetails.functions.map((fn, idx) => (
                    <motion.div
                      key={fn.id}
                      initial={designConfig.animationEnabled ? { opacity: 0, x: rtl ? 12 : -12 } : false}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: idx * 0.08 }}
                      whileHover={designConfig.animationEnabled ? { scale: 1.01 } : undefined}
                      className="rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      style={{ borderColor: palette.border, backgroundColor: palette.background }}
                    >
                      <div>
                        <h3 className="font-bold text-sm" style={{ color: palette.primary }}>
                          {fn.name}
                        </h3>
                        {fn.description && (
                          <p className="text-xs mt-0.5" style={{ color: palette.mutedText }}>
                            {fn.description}
                          </p>
                        )}
                      </div>
                      <div className="text-xs sm:text-right shrink-0 space-y-0.5">
                        <div className="font-semibold flex items-center sm:justify-end gap-1">
                          <Calendar className="w-3 h-3" style={{ color: accentColor }} />
                          <span>
                            {fn.date} • {fn.startTime} - {fn.endTime}
                          </span>
                        </div>
                        <div className="flex items-center sm:justify-end gap-1" style={{ color: palette.mutedText }}>
                          <MapPin className="w-3 h-3" style={{ color: accentColor }} />
                          <span>{fn.venue}</span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* Venue & Google Maps */}
            <section className="text-center space-y-2 pt-2">
              <div className="inline-flex items-center gap-1.5 font-bold text-sm sm:text-base" style={{ color: palette.primary }}>
                <MapPin className="w-4 h-4" style={{ color: accentColor }} />
                <span>{eventDetails.venueName}</span>
              </div>
              <p className="text-xs sm:text-sm max-w-md mx-auto" style={{ color: palette.mutedText }}>
                {eventDetails.fullAddress}
              </p>
              {isValidSafeExternalUrl(eventDetails.googleMapsLink) && (
                <div className="pt-1">
                  <a
                    href={eventDetails.googleMapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition hover:opacity-85"
                    style={{
                      borderColor: accentColor,
                      color: palette.primary,
                    }}
                  >
                    <MapPin className="w-3.5 h-3.5" style={{ color: accentColor }} />
                    <span>{t.venueDirections}</span>
                  </a>
                </div>
              )}
            </section>

            {/* Gallery Photos */}
            {galleryPhotos.length > 0 && (
              <section className="space-y-3">
                <h2
                  className={`${fontHeadingClass} text-xl font-bold text-center`}
                  style={{ color: palette.primary }}
                >
                  {t.galleryTitle}
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {galleryPhotos.map((photo) => (
                    <motion.div
                      key={photo.id}
                      whileHover={designConfig.animationEnabled ? { scale: 1.03 } : undefined}
                      className="rounded-xl overflow-hidden border aspect-square shadow-xs"
                      style={{ borderColor: palette.border }}
                    >
                      <img
                        src={photo.thumbnailUrl || photo.url}
                        alt="Celebration moment"
                        loading="lazy"
                        className="w-full h-full object-cover"
                        style={{
                          objectPosition: `${photo.position.x}% ${photo.position.y}%`,
                        }}
                      />
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* Dress Code, Notes & RSVP Footer */}
            <footer
              className="pt-5 border-t space-y-3 text-center text-xs"
              style={{ borderColor: palette.border }}
            >
              {eventDetails.dressCode && (
                <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border" style={{ borderColor: palette.border }}>
                  <Shirt className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  <span>
                    <strong>{t.dressCodeLabel}:</strong> {eventDetails.dressCode}
                  </span>
                </p>
              )}

              {eventDetails.specialInstructions && (
                <p className="flex items-center justify-center gap-1.5 max-w-md mx-auto" style={{ color: palette.mutedText }}>
                  <Info className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span>{eventDetails.specialInstructions}</span>
                </p>
              )}

              {eventDetails.customTraditionNotes && (
                <p className="italic max-w-md mx-auto" style={{ color: palette.mutedText }}>
                  {eventDetails.customTraditionNotes}
                </p>
              )}

              {(eventDetails.rsvpPhone || eventDetails.rsvpEmail) && (
                <div className="pt-2 space-y-1">
                  <p className="font-bold uppercase tracking-wider text-[11px]" style={{ color: accentColor }}>
                    {t.rsvpContact}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-4">
                    {eventDetails.rsvpPhone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {eventDetails.rsvpPhone}
                      </span>
                    )}
                    {eventDetails.rsvpEmail && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {eventDetails.rsvpEmail}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <p className="text-[11px] pt-2 opacity-75">
                {t.hostedBy} <strong>{eventDetails.hostName}</strong>
              </p>
            </footer>
          </div>
        </article>
      </InvitationAnimationLayer>
    </div>
  );
}
