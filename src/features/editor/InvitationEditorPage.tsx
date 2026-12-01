import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Monitor,
  Smartphone,
  Maximize2,
  X,
  Plus,
  Trash2,
  Sparkles,
  Lock,
  Save,
  AlertCircle,
} from 'lucide-react';
import type {
  CategoryDefinition,
  InvitationDesignConfig,
  InvitationEventDetails,
  InvitationRecord,
  OccasionGroup,
  PhotoAsset,
  TemplateDefinition,
  WeddingFunction,
} from '@/types/domain';
import { useAuth } from '@/context/AuthContext';
import { platformService } from '@/services/platformService';
import { createSampleEventDetails } from '@/data/seedCatalog';
import { eventDetailsSchema, validateFutureEventDate } from '@/schemas/validation';
import { generateSecureSlug, formatCurrency } from '@/utils/security';
import { SUPPORTED_LANGUAGES, type SupportedLanguageCode } from '@/config/i18n';
import { InvitationRenderer } from '@/features/renderer/InvitationRenderer';
import { PhotoUploaderPanel } from '@/features/uploads/PhotoUploaderPanel';
import { CheckoutModal } from '@/features/payments/CheckoutModal';
import { SharePanel } from '@/features/sharing/SharePanel';
import { TemplateCard } from '@/components/TemplateCard';

const STEPS = [
  'Occasion',
  'Template',
  'Event Details',
  'Photos',
  'Customize',
  'Preview',
  'Publish',
];

export function InvitationEditorPage() {
  const { id: editId } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const initialTemplateId = searchParams.get('template');
  const navigate = useNavigate();
  const { user } = useAuth();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState<TemplateDefinition[]>([]);
  const [categories, setCategories] = useState<CategoryDefinition[]>([]);

  const [invitationId] = useState(() => editId || `inv_${generateSecureSlug(12)}`);
  const [selectedTemplateId, setSelectedTemplateId] = useState(initialTemplateId || 'tpl-free-marigold');
  const [eventDetails, setEventDetails] = useState<InvitationEventDetails>(() =>
    createSampleEventDetails('weddings')
  );
  const [designConfig, setDesignConfig] = useState<InvitationDesignConfig>({
    language: 'en',
    animationEnabled: true,
    musicEnabled: true,
    religiousMotifLabel: '',
    fontStyle: 'editorial-serif',
  });
  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  const [savedRecord, setSavedRecord] = useState<InvitationRecord | null>(null);
  const [allowSearchIndexing, setAllowSearchIndexing] = useState(false);

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [validationError, setValidationError] = useState('');
  const [hasEntitlement, setHasEntitlement] = useState(true);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [fullScreenPreview, setFullScreenPreview] = useState(false);
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const [publishing, setPublishing] = useState(false);

  // Monotonic revision counter prevents stale debounced autosaves from overwriting newer edits
  const revisionRef = useRef(0);
  const hydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const [tpls, cats] = await Promise.all([
        platformService.listTemplates(false),
        platformService.listCategories(false),
      ]);
      if (!active) return;
      setTemplates(tpls);
      setCategories(cats);

      if (editId && user) {
        const existing = await platformService.getInvitationById(editId, user.uid);
        if (existing && active) {
          setSelectedTemplateId(existing.templateId);
          setEventDetails(existing.eventDetails);
          setDesignConfig(existing.designConfig);
          setPhotos(existing.photos);
          setAllowSearchIndexing(existing.allowSearchIndexing);
          setSavedRecord(existing);
          setStep(existing.status === 'published' ? 6 : 2);
        }
      } else if (initialTemplateId) {
        const found = tpls.find((t) => t.id === initialTemplateId);
        if (found) {
          setSelectedTemplateId(found.id);
          setEventDetails(createSampleEventDetails(found.occasionGroup));
          setStep(2);
        }
      }

      hydratedRef.current = true;
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [editId, initialTemplateId, user]);

  const currentTemplate =
    templates.find((t) => t.id === selectedTemplateId) || templates[0] || null;

  // Check entitlement whenever template or user changes
  useEffect(() => {
    if (!user || !currentTemplate) return;
    platformService
      .hasTemplateEntitlement(user.uid, currentTemplate.id)
      .then(setHasEntitlement)
      .catch(() => setHasEntitlement(false));
  }, [user, currentTemplate]);

  // Debounced race-safe autosave
  useEffect(() => {
    if (!hydratedRef.current || !user || !currentTemplate) return;
    const rev = ++revisionRef.current;
    setSaveState('saving');

    const timer = window.setTimeout(async () => {
      try {
        const saved = await platformService.saveDraftInvitation({
          id: invitationId,
          userId: user.uid,
          templateId: currentTemplate.id,
          status: savedRecord?.status || 'draft',
          publicSlug: savedRecord?.publicSlug || null,
          customShareMessage: savedRecord?.customShareMessage || '',
          allowSearchIndexing,
          eventDetails,
          designConfig,
          photos,
          expiresAt: savedRecord?.expiresAt || null,
          expiresAtTimestamp: savedRecord?.expiresAtTimestamp || null,
          cleanupStatus: savedRecord?.cleanupStatus || 'none',
          createdAt: savedRecord?.createdAt,
          publishedAt: savedRecord?.publishedAt,
        });
        if (revisionRef.current === rev) {
          setSavedRecord(saved);
          setSaveState('saved');
        }
      } catch {
        if (revisionRef.current === rev) setSaveState('error');
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [eventDetails, designConfig, photos, selectedTemplateId, allowSearchIndexing, user]);

  const handleOccasionSelect = (occ: OccasionGroup, categorySlug: string) => {
    setEventDetails((prev) => ({
      ...createSampleEventDetails(occ),
      title: prev.title && prev.occasionGroup === occ ? prev.title : createSampleEventDetails(occ).title,
      occasionGroup: occ,
      categorySlug,
    }));
  };

  const handleAddFunction = () => {
    const newFn: WeddingFunction = {
      id: `fn_${generateSecureSlug(6)}`,
      name: 'Reception',
      date: eventDetails.date,
      startTime: '19:00',
      endTime: '23:00',
      venue: eventDetails.venueName || 'Grand Lawn',
      description: '',
    };
    setEventDetails((prev) => ({ ...prev, functions: [...prev.functions, newFn] }));
  };

  const handleUpdateFunction = (id: string, patch: Partial<WeddingFunction>) => {
    setEventDetails((prev) => ({
      ...prev,
      functions: prev.functions.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const handleRemoveFunction = (id: string) => {
    setEventDetails((prev) => ({
      ...prev,
      functions: prev.functions.filter((f) => f.id !== id),
    }));
  };

  const validateDetailsBeforeAdvance = (): boolean => {
    setValidationError('');
    const parsed = eventDetailsSchema.safeParse(eventDetails);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message || 'Please review highlighted event details.');
      return false;
    }
    const dateCheck = validateFutureEventDate(eventDetails.date);
    if (!dateCheck.valid) {
      setValidationError(dateCheck.reason || 'Event date must be valid and in the future.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 2 && !validateDetailsBeforeAdvance()) return;
    setValidationError('');
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handlePublish = async () => {
    if (!user) {
      navigate('/login?redirect=/create');
      return;
    }
    if (!validateDetailsBeforeAdvance() || !currentTemplate) {
      setStep(2);
      return;
    }
    if (!hasEntitlement) {
      setCheckoutOpen(true);
      return;
    }

    setPublishing(true);
    setValidationError('');
    try {
      const saved = await platformService.saveDraftInvitation({
        id: invitationId,
        userId: user.uid,
        templateId: currentTemplate.id,
        status: savedRecord?.status || 'draft',
        publicSlug: savedRecord?.publicSlug || null,
        customShareMessage: savedRecord?.customShareMessage || '',
        allowSearchIndexing,
        eventDetails,
        designConfig,
        photos,
        expiresAt: savedRecord?.expiresAt || null,
        expiresAtTimestamp: savedRecord?.expiresAtTimestamp || null,
        cleanupStatus: savedRecord?.cleanupStatus || 'none',
        createdAt: savedRecord?.createdAt,
        publishedAt: savedRecord?.publishedAt,
      });
      const published = await platformService.publishInvitation(saved.id, user.uid);
      setSavedRecord(published);
    } catch (err: any) {
      setValidationError(err?.message || 'Publishing failed.');
    } finally {
      setPublishing(false);
    }
  };

  if (loading || !currentTemplate) {
    return (
      <div className="max-w-6xl mx-auto p-8 text-center text-sm text-stone-500">
        Loading invitation studio...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Guided Progress Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold text-stone-900">Invitation Studio</h1>
            <p className="text-xs text-stone-500">
              Step {step + 1} of {STEPS.length}: <strong>{STEPS[step]}</strong>
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {user ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 text-stone-700 font-medium">
                <Save className="w-3.5 h-3.5" />
                <span>
                  {saveState === 'saving'
                    ? 'Autosaving...'
                    : saveState === 'saved'
                    ? 'All changes saved'
                    : saveState === 'error'
                    ? 'Save error'
                    : 'Draft ready'}
                </span>
              </span>
            ) : (
              <Link to="/login" className="text-rose-900 font-semibold underline">
                Sign in to save & publish
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (idx > 2 && step === 2 && !validateDetailsBeforeAdvance()) return;
                setStep(idx);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition flex items-center gap-1.5 ${
                idx === step
                  ? 'bg-rose-900 text-white'
                  : idx < step
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {idx < step ? <Check className="w-3 h-3" /> : <span>{idx + 1}.</span>}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {validationError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Workspace Split: Guided Form + Real-Time Unified Renderer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Step Workspace */}
        <div className={`${step === 5 ? 'lg:col-span-4' : 'lg:col-span-7'} bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5 shadow-xs`}>
          {/* STEP 1: SELECT OCCASION */}
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold">1. Choose Your Occasion</h2>
              <p className="text-xs text-stone-500">
                Fields and schedules adapt automatically so you never fill irrelevant boxes.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories.map((cat) => {
                  const active = eventDetails.occasionGroup === cat.occasionGroup;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleOccasionSelect(cat.occasionGroup, cat.slug)}
                      className={`text-left p-4 rounded-xl border transition cursor-pointer ${
                        active
                          ? 'border-rose-900 bg-rose-50/40 ring-2 ring-rose-900/15'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="font-bold text-sm text-stone-900">{cat.name}</div>
                      <p className="text-xs text-stone-500 mt-1">{cat.description}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Specific Ceremony or Event Name (Customizable)
                </label>
                <input
                  type="text"
                  value={eventDetails.ceremonyName}
                  onChange={(e) => setEventDetails((p) => ({ ...p, ceremonyName: e.target.value }))}
                  placeholder="e.g. Anand Karaj, Nikah, Haldi, 1st Birthday, Grah Pravesh"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>
          )}

          {/* STEP 2: SELECT TEMPLATE */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold">2. Select a Template</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {templates.map((tpl) => (
                  <TemplateCard
                    key={tpl.id}
                    template={tpl}
                    selected={tpl.id === selectedTemplateId}
                    onSelect={(t) => setSelectedTemplateId(t.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: EVENT DETAILS (OCCASION ADAPTIVE) */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold">3. Enter Event Details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-semibold text-stone-700">Invitation Title *</label>
                  <input
                    type="text"
                    value={eventDetails.title}
                    onChange={(e) => setEventDetails((p) => ({ ...p, title: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                {(eventDetails.occasionGroup === 'weddings' ||
                  eventDetails.occasionGroup === 'anniversaries') && (
                  <>
                    <div className="space-y-1">
                      <label className="font-semibold text-stone-700">Partner 1 Name *</label>
                      <input
                        type="text"
                        value={eventDetails.coupleNames?.partnerOne || ''}
                        onChange={(e) =>
                          setEventDetails((p) => ({
                            ...p,
                            coupleNames: {
                              partnerOne: e.target.value,
                              partnerTwo: p.coupleNames?.partnerTwo || '',
                            },
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-stone-700">Partner 2 Name *</label>
                      <input
                        type="text"
                        value={eventDetails.coupleNames?.partnerTwo || ''}
                        onChange={(e) =>
                          setEventDetails((p) => ({
                            ...p,
                            coupleNames: {
                              partnerOne: p.coupleNames?.partnerOne || '',
                              partnerTwo: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                      />
                    </div>
                  </>
                )}

                {eventDetails.occasionGroup === 'birthdays' && (
                  <>
                    <div className="space-y-1">
                      <label className="font-semibold text-stone-700">Birthday Person Name *</label>
                      <input
                        type="text"
                        value={eventDetails.birthdayPersonName || ''}
                        onChange={(e) =>
                          setEventDetails((p) => ({ ...p, birthdayPersonName: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-stone-700">Age Milestone</label>
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={eventDetails.birthdayAge ?? ''}
                        onChange={(e) =>
                          setEventDetails((p) => ({
                            ...p,
                            birthdayAge: e.target.value ? Number(e.target.value) : undefined,
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="font-semibold text-stone-700">Party Theme</label>
                      <input
                        type="text"
                        value={eventDetails.birthdayTheme || ''}
                        onChange={(e) =>
                          setEventDetails((p) => ({ ...p, birthdayTheme: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                      />
                    </div>
                  </>
                )}

                {eventDetails.occasionGroup === 'anniversaries' && (
                  <div className="space-y-1">
                    <label className="font-semibold text-stone-700">Years Together</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={eventDetails.anniversaryYears ?? ''}
                      onChange={(e) =>
                        setEventDetails((p) => ({
                          ...p,
                          anniversaryYears: e.target.value ? Number(e.target.value) : undefined,
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">Host Name *</label>
                  <input
                    type="text"
                    value={eventDetails.hostName}
                    onChange={(e) => setEventDetails((p) => ({ ...p, hostName: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="font-semibold text-stone-700">Family Invitation Line</label>
                  <input
                    type="text"
                    value={eventDetails.familyDetails}
                    onChange={(e) => setEventDetails((p) => ({ ...p, familyDetails: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">Main Event Date *</label>
                  <input
                    type="date"
                    value={eventDetails.date}
                    onChange={(e) => setEventDetails((p) => ({ ...p, date: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="font-semibold text-stone-700">Start Time</label>
                    <input
                      type="time"
                      value={eventDetails.startTime}
                      onChange={(e) => setEventDetails((p) => ({ ...p, startTime: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-stone-700">End Time</label>
                    <input
                      type="time"
                      value={eventDetails.endTime}
                      onChange={(e) => setEventDetails((p) => ({ ...p, endTime: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">Venue Name *</label>
                  <input
                    type="text"
                    value={eventDetails.venueName}
                    onChange={(e) => setEventDetails((p) => ({ ...p, venueName: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">Time Zone</label>
                  <select
                    value={eventDetails.timeZone}
                    onChange={(e) => setEventDetails((p) => ({ ...p, timeZone: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                    <option value="Europe/London">Europe/London (GMT/BST)</option>
                    <option value="America/New_York">America/New_York (EST/EDT)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="font-semibold text-stone-700">Full Venue Address *</label>
                  <input
                    type="text"
                    value={eventDetails.fullAddress}
                    onChange={(e) => setEventDetails((p) => ({ ...p, fullAddress: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="font-semibold text-stone-700">Google Maps Link</label>
                  <input
                    type="url"
                    value={eventDetails.googleMapsLink}
                    onChange={(e) => setEventDetails((p) => ({ ...p, googleMapsLink: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">RSVP Phone</label>
                  <input
                    type="text"
                    value={eventDetails.rsvpPhone}
                    onChange={(e) => setEventDetails((p) => ({ ...p, rsvpPhone: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">RSVP Email</label>
                  <input
                    type="email"
                    value={eventDetails.rsvpEmail}
                    onChange={(e) => setEventDetails((p) => ({ ...p, rsvpEmail: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">Dress Code</label>
                  <input
                    type="text"
                    value={eventDetails.dressCode}
                    onChange={(e) => setEventDetails((p) => ({ ...p, dressCode: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">Special Instructions</label>
                  <input
                    type="text"
                    value={eventDetails.specialInstructions}
                    onChange={(e) =>
                      setEventDetails((p) => ({ ...p, specialInstructions: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="font-semibold text-stone-700">Message to Guests</label>
                  <textarea
                    rows={2}
                    value={eventDetails.description}
                    onChange={(e) => setEventDetails((p) => ({ ...p, description: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
              </div>

              {/* Multi-Function Wedding Schedule Builder */}
              {(currentTemplate.supportsMultiFunction || eventDetails.occasionGroup === 'weddings') && (
                <div className="pt-4 border-t border-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-stone-900">
                        Multi-Ceremony / Function Schedule
                      </h3>
                      <p className="text-[11px] text-stone-500">
                        Add Roka, Mehndi, Haldi, Sangeet, Anand Karaj, Nikah, or Reception
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddFunction}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Function</span>
                    </button>
                  </div>

                  {eventDetails.functions.map((fn) => (
                    <div
                      key={fn.id}
                      className="rounded-xl border border-stone-200 bg-stone-50 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs"
                    >
                      <input
                        type="text"
                        value={fn.name}
                        onChange={(e) => handleUpdateFunction(fn.id, { name: e.target.value })}
                        placeholder="Function Name (e.g. Haldi)"
                        className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white font-semibold"
                      />
                      <input
                        type="text"
                        value={fn.venue}
                        onChange={(e) => handleUpdateFunction(fn.id, { venue: e.target.value })}
                        placeholder="Function Venue"
                        className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white"
                      />
                      <input
                        type="date"
                        value={fn.date}
                        onChange={(e) => handleUpdateFunction(fn.id, { date: e.target.value })}
                        className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white"
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          type="time"
                          value={fn.startTime}
                          onChange={(e) => handleUpdateFunction(fn.id, { startTime: e.target.value })}
                          className="flex-1 px-2 py-2 rounded-lg border border-stone-300 bg-white"
                        />
                        <input
                          type="time"
                          value={fn.endTime}
                          onChange={(e) => handleUpdateFunction(fn.id, { endTime: e.target.value })}
                          className="flex-1 px-2 py-2 rounded-lg border border-stone-300 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveFunction(fn.id)}
                          aria-label="Remove function"
                          className="p-2 rounded-lg text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: PHOTO UPLOAD */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold">4. Upload Personal Photos</h2>
              {user ? (
                <PhotoUploaderPanel
                  userId={user.uid}
                  invitationId={invitationId}
                  photos={photos}
                  maxPhotos={currentTemplate.maxPhotos}
                  onChange={setPhotos}
                />
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs space-y-3">
                  <p className="font-semibold text-amber-900">
                    Sign in required to securely upload & store personal photos.
                  </p>
                  <Link
                    to="/login?redirect=/create"
                    className="inline-block px-4 py-2 rounded-full bg-rose-900 text-white font-semibold"
                  >
                    Sign In / Create Account
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* STEP 5: CUSTOMIZE DESIGN & LANGUAGE */}
          {step === 4 && (
            <div className="space-y-4 text-xs">
              <h2 className="font-display text-2xl font-bold">5. Language, Traditions & Motion</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">Invitation Language (Supports RTL)</label>
                  <select
                    value={designConfig.language}
                    onChange={(e) =>
                      setDesignConfig((p) => ({
                        ...p,
                        language: e.target.value as SupportedLanguageCode,
                      }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.nativeLabel} ({l.label}) {l.dir === 'rtl' ? '• RTL' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">Typography Style</label>
                  <select
                    value={designConfig.fontStyle}
                    onChange={(e) =>
                      setDesignConfig((p) => ({
                        ...p,
                        fontStyle: e.target.value as InvitationDesignConfig['fontStyle'],
                      }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
                  >
                    <option value="editorial-serif">Editorial Serif (Classic)</option>
                    <option value="modern-sans">Modern Sans (Clean)</option>
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="font-semibold text-stone-700">
                    Optional Sacred / Blessing Header (Leave blank if not needed)
                  </label>
                  <input
                    type="text"
                    value={designConfig.religiousMotifLabel}
                    onChange={(e) =>
                      setDesignConfig((p) => ({ ...p, religiousMotifLabel: e.target.value }))
                    }
                    placeholder="e.g. || Shri Ganeshaya Namah ||, Ek Onkar, Bismillah, or With Joyful Hearts"
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700">Custom Accent Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={designConfig.customAccentHex || currentTemplate.palette.accent}
                      onChange={(e) =>
                        setDesignConfig((p) => ({ ...p, customAccentHex: e.target.value }))
                      }
                      className="w-10 h-10 rounded-lg border cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setDesignConfig((p) => ({ ...p, customAccentHex: undefined }))}
                      className="px-3 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-100 cursor-pointer"
                    >
                      Reset Default
                    </button>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={designConfig.animationEnabled}
                      onChange={(e) =>
                        setDesignConfig((p) => ({ ...p, animationEnabled: e.target.checked }))
                      }
                    />
                    <span className="font-semibold">Enable Motion & Particle Animations</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={designConfig.musicEnabled}
                      onChange={(e) =>
                        setDesignConfig((p) => ({ ...p, musicEnabled: e.target.checked }))
                      }
                    />
                    <span className="font-semibold">Allow Guest Ambient Chime Control</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowSearchIndexing}
                      onChange={(e) => setAllowSearchIndexing(e.target.checked)}
                    />
                    <span>Allow search engines to index public link (off by default for privacy)</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: PREVIEW CONTROLS */}
          {step === 5 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold">6. Final Preview Check</h2>
              <p className="text-xs text-stone-600 leading-relaxed">
                This preview uses the exact same rendering engine your guests will experience on their mobile phones and desktops.
              </p>
              <button
                type="button"
                onClick={() => setFullScreenPreview(true)}
                className="w-full py-3 rounded-xl border border-stone-300 hover:bg-stone-100 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Open Full-Screen Interactive Preview</span>
              </button>
            </div>
          )}

          {/* STEP 7: PUBLISH & SHARE */}
          {step === 6 && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-bold">7. Publish & Share Invitation</h2>

              {!user ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3 text-xs">
                  <p className="font-bold text-amber-900">Sign in to publish your unique invitation link.</p>
                  <Link
                    to="/login?redirect=/create"
                    className="inline-block px-5 py-2.5 rounded-full bg-rose-900 text-white font-semibold"
                  >
                    Sign In / Register
                  </Link>
                </div>
              ) : !hasEntitlement ? (
                <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-bold text-stone-900">
                        Unlock "{currentTemplate.name}" ({formatCurrency(currentTemplate.priceInr)})
                      </h3>
                      <p className="text-xs text-stone-600 mt-1">
                        Complete verified Razorpay checkout to generate your unique shareable invitation link and PDF.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(true)}
                    className="w-full py-3 rounded-xl bg-rose-900 hover:bg-rose-800 text-white text-sm font-semibold cursor-pointer"
                  >
                    Proceed to Secure Checkout ({formatCurrency(currentTemplate.priceInr)})
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={handlePublish}
                    className="w-full py-3.5 rounded-xl bg-rose-900 hover:bg-rose-800 text-white text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {publishing
                        ? 'Publishing...'
                        : savedRecord?.status === 'published'
                        ? 'Republish Updated Invitation'
                        : 'Publish & Generate Unique Link'}
                    </span>
                  </button>

                  {savedRecord?.status === 'published' && (
                    <SharePanel
                      invitation={savedRecord}
                      template={currentTemplate}
                      onUpdateShareMessage={(msg) =>
                        setSavedRecord((prev) => (prev ? { ...prev, customShareMessage: msg } : prev))
                      }
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step Navigation Footer */}
          <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            {step < STEPS.length - 1 && (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-stone-900 hover:bg-rose-900 text-white text-xs font-semibold cursor-pointer"
              >
                <span>Next: {STEPS[step + 1]}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Real-Time Unified Preview */}
        <div className={`${step === 5 ? 'lg:col-span-8' : 'lg:col-span-5'} space-y-3`}>
          <div className="flex items-center justify-between bg-white rounded-xl border border-stone-200 px-4 py-2.5">
            <span className="text-xs font-bold text-stone-700">Live Real-Time Preview</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewportMode('mobile')}
                aria-label="Mobile viewport"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewportMode === 'mobile' ? 'bg-stone-900 text-white' : 'text-stone-500'
                }`}
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewportMode('desktop')}
                aria-label="Desktop viewport"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewportMode === 'desktop' ? 'bg-stone-900 text-white' : 'text-stone-500'
                }`}
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setFullScreenPreview(true)}
                aria-label="Full screen preview"
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <InvitationRenderer
            template={currentTemplate}
            eventDetails={eventDetails}
            designConfig={designConfig}
            photos={photos}
            interactiveCover={false}
            viewportMode={viewportMode}
          />
        </div>
      </div>

      {/* Full Screen Preview Overlay */}
      {fullScreenPreview && (
        <div className="fixed inset-0 z-50 bg-stone-950/95 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="flex items-center justify-between text-white">
              <span className="text-xs uppercase tracking-widest text-amber-300">
                Full-Screen Guest Experience Preview
              </span>
              <button
                type="button"
                onClick={() => setFullScreenPreview(false)}
                className="p-2 rounded-full bg-stone-800 hover:bg-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <InvitationRenderer
              template={currentTemplate}
              eventDetails={eventDetails}
              designConfig={designConfig}
              photos={photos}
              interactiveCover={true}
              viewportMode="desktop"
            />
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {user && (
        <CheckoutModal
          isOpen={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          user={user}
          template={currentTemplate}
          onSuccess={() => setHasEntitlement(true)}
        />
      )}
    </div>
  );
}
