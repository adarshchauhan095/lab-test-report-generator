export type SupportedLanguageCode = 'en' | 'hi' | 'pa' | 'ur' | 'ar' | 'fr' | 'es' | 'de';

export interface LanguageOption {
  code: SupportedLanguageCode;
  label: string;
  nativeLabel: string;
  locale: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', locale: 'en-IN', dir: 'ltr' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', locale: 'hi-IN', dir: 'ltr' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', locale: 'pa-IN', dir: 'ltr' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', locale: 'ur-PK', dir: 'rtl' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', locale: 'ar-AE', dir: 'rtl' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', locale: 'fr-FR', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', locale: 'es-ES', dir: 'ltr' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', locale: 'de-DE', dir: 'ltr' },
];

export const RTL_LANGUAGES: SupportedLanguageCode[] = ['ar', 'ur'];

export function isRtlLanguage(lang?: string): boolean {
  return lang === 'ar' || lang === 'ur';
}

export function getLanguageMeta(code: SupportedLanguageCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}

export interface TranslationBundle {
  cordiallyInvite: string;
  saveTheDate: string;
  celebrationSchedule: string;
  venueDirections: string;
  rsvpContact: string;
  countdownTitle: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  galleryTitle: string;
  dressCodeLabel: string;
  specialNotesLabel: string;
  openInvitation: string;
  hostedBy: string;
  yearsTogether: string;
  turningAge: string;
  eventExpiredTitle: string;
  eventExpiredMessage: string;
}

export const TRANSLATIONS: Record<SupportedLanguageCode, TranslationBundle> = {
  en: {
    cordiallyInvite: 'Cordially invite you to celebrate',
    saveTheDate: 'Save the Date',
    celebrationSchedule: 'Celebration Schedule',
    venueDirections: 'Open in Google Maps',
    rsvpContact: 'RSVP & Inquiries',
    countdownTitle: 'Counting Down to the Celebration',
    days: 'Days',
    hours: 'Hours',
    minutes: 'Mins',
    seconds: 'Secs',
    galleryTitle: 'Moments Together',
    dressCodeLabel: 'Attire / Dress Code',
    specialNotesLabel: 'Warm Note for Guests',
    openInvitation: 'Open Invitation',
    hostedBy: 'Hosted with warmth by',
    yearsTogether: 'Years Together',
    turningAge: 'Celebrating Year',
    eventExpiredTitle: 'This Invitation Has Expired',
    eventExpiredMessage: 'Thank you for celebrating with us. In accordance with guest privacy policies, event details and uploaded photos have been securely archived and removed.',
  },
  hi: {
    cordiallyInvite: 'आपको स्नेहपूर्वक आमंत्रित करते हैं',
    saveTheDate: 'शुभ तिथि सुरक्षित करें',
    celebrationSchedule: 'कार्यक्रम विवरण',
    venueDirections: 'मैप पर स्थान देखें',
    rsvpContact: 'संपर्क एवं आरएसवीपी',
    countdownTitle: 'शुभ अवसर की उलटी गिनती',
    days: 'दिन',
    hours: 'घंटे',
    minutes: 'मिनट',
    seconds: 'सेकंड',
    galleryTitle: 'सुखद स्मृतियाँ',
    dressCodeLabel: 'परिधान कोड',
    specialNotesLabel: 'विशेष संदेश',
    openInvitation: 'निमंत्रण खोलें',
    hostedBy: 'स्वागतकर्ता',
    yearsTogether: 'वर्षों का साथ',
    turningAge: 'जन्मदिन वर्ष',
    eventExpiredTitle: 'यह निमंत्रण समाप्त हो चुका है',
    eventExpiredMessage: 'इस समारोह में शामिल होने के लिए धन्यवाद। गोपनीयता नीति के अनुसार कार्यक्रम के विवरण और फ़ोटो सुरक्षित रूप से हटा दिए गए हैं।',
  },
  pa: {
    cordiallyInvite: 'ਤੁਹਾਨੂੰ ਖ਼ੁਸ਼ੀਆਂ ਵਿੱਚ ਸ਼ਾਮਲ ਹੋਣ ਦਾ ਸੱਦਾ ਦਿੰਦੇ ਹਾਂ',
    saveTheDate: 'ਤਾਰੀਖ਼ ਸਾਂਭੋ',
    celebrationSchedule: 'ਸਮਾਗਮਾਂ ਦਾ ਵੇਰਵਾ',
    venueDirections: 'ਗੂਗਲ ਮੈਪਸ ਵੇਖੋ',
    rsvpContact: 'ਸੰਪਰਕ ਕਰੋ',
    countdownTitle: 'ਸਮਾਗਮ ਦੀ ਉਲਟੀ ਗਿਣਤੀ',
    days: 'ਦਿਨ',
    hours: 'ਘੰਟੇ',
    minutes: 'ਮਿੰਟ',
    seconds: 'ਸਕਿੰਟ',
    galleryTitle: 'ਖ਼ੂਬਸੂਰਤ ਯਾਦਾਂ',
    dressCodeLabel: 'ਪਹਿਰਾਵਾ',
    specialNotesLabel: 'ਖ਼ਾਸ ਸੁਨੇਹਾ',
    openInvitation: 'ਸੱਦਾ ਪੱਤਰ ਖੋਲ੍ਹੋ',
    hostedBy: 'ਮੇਜ਼ਬਾਨ',
    yearsTogether: 'ਸਾਲਾਂ ਦਾ ਸਾਥ',
    turningAge: 'ਜਨਮਦਿਨ',
    eventExpiredTitle: 'ਇਹ ਸੱਦਾ ਪੱਤਰ ਸਮਾਪਤ ਹੋ ਗਿਆ ਹੈ',
    eventExpiredMessage: 'ਸਾਡੇ ਜਸ਼ਨ ਵਿੱਚ ਸ਼ਾਮਲ ਹੋਣ ਲਈ ਧੰਨਵਾਦ। ਗੋਪਨੀਯਤਾ ਨਿਯਮਾਂ ਅਨੁਸਾਰ ਤਸਵੀਰਾਂ ਅਤੇ ਵੇਰਵੇ ਹਟਾ ਦਿੱਤੇ ਗਏ ਹਨ।',
  },
  ur: {
    cordiallyInvite: 'آپ کو پُرخلوص شرکت کی دعوت دی جاتی ہے',
    saveTheDate: 'تاریخ محفوظ رکھیں',
    celebrationSchedule: 'تقریبات کا شیڈول',
    venueDirections: 'گوگل میپس پر دیکھیں',
    rsvpContact: 'رابطہ برائے شرکت',
    countdownTitle: 'تقریب کا الٹی گنتی',
    days: 'دن',
    hours: 'گھنٹے',
    minutes: 'منٹ',
    seconds: 'سیکنڈ',
    galleryTitle: 'خوبصورت لمحات',
    dressCodeLabel: 'لباس',
    specialNotesLabel: 'مہمانوں کے لیے پیغام',
    openInvitation: 'دعوت نامہ کھولیں',
    hostedBy: 'میزبان',
    yearsTogether: 'سالوں کا ساتھ',
    turningAge: 'سالگرہ',
    eventExpiredTitle: 'یہ دعوت نامہ ختم ہو چکا ہے',
    eventExpiredMessage: 'تقریب میں شرکت کا شکریہ۔ پرائیویسی پالیسی کے مطابق تمام تصاویر اور تفصیلات حذف کر دی گئی ہیں۔',
  },
  ar: {
    cordiallyInvite: 'يتشرفون بدعوتكم لحضور حفلنا السعيد',
    saveTheDate: 'احفظ التاريخ',
    celebrationSchedule: 'جدول الاحتفالات',
    venueDirections: 'عرض الموقع على الخريطة',
    rsvpContact: 'تأكيد الحضور والاستفسار',
    countdownTitle: 'العد التنازلي للاحتفال',
    days: 'أيام',
    hours: 'ساعات',
    minutes: 'دقائق',
    seconds: 'ثواني',
    galleryTitle: 'ذكريات جميلة',
    dressCodeLabel: 'قواعد اللباس',
    specialNotesLabel: 'ملاحظة خاصة للضيوف',
    openInvitation: 'افتح الدعوة',
    hostedBy: 'بدعوة كريمة من',
    yearsTogether: 'سنوات معاً',
    turningAge: 'عيد ميلاد',
    eventExpiredTitle: 'انتهت صلاحية هذه الدعوة',
    eventExpiredMessage: 'شكراً لمشاركتكم فرحتنا. تم أرشفة تفاصيل الحدث وحذف الصور المرفوعة لحماية الخصوصية.',
  },
  fr: {
    cordiallyInvite: 'Vous invitent chaleureusement à célébrer',
    saveTheDate: 'Réservez la date',
    celebrationSchedule: 'Programme de la célébration',
    venueDirections: 'Ouvrir dans Google Maps',
    rsvpContact: 'RSVP et Contacts',
    countdownTitle: 'Compte à rebours',
    days: 'Jours',
    hours: 'Heures',
    minutes: 'Min',
    seconds: 'Sec',
    galleryTitle: 'Nos Moments',
    dressCodeLabel: 'Code vestimentaire',
    specialNotesLabel: 'Note pour les invités',
    openInvitation: 'Ouvrir l’invitation',
    hostedBy: 'Organisé par',
    yearsTogether: 'Ans ensemble',
    turningAge: 'Anniversaire',
    eventExpiredTitle: 'Cette invitation a expiré',
    eventExpiredMessage: 'Merci d’avoir célébré avec nous. Conformément à notre politique de confidentialité, les photos ont été supprimées.',
  },
  es: {
    cordiallyInvite: 'Te invitan cordialmente a celebrar',
    saveTheDate: 'Reserva la fecha',
    celebrationSchedule: 'Programa del evento',
    venueDirections: 'Ver en Google Maps',
    rsvpContact: 'Confirmación y Contacto',
    countdownTitle: 'Cuenta regresiva',
    days: 'Días',
    hours: 'Horas',
    minutes: 'Min',
    seconds: 'Seg',
    galleryTitle: 'Nuestros Momentos',
    dressCodeLabel: 'Código de vestimenta',
    specialNotesLabel: 'Nota para invitados',
    openInvitation: 'Abrir invitación',
    hostedBy: 'Anfitriones',
    yearsTogether: 'Años juntos',
    turningAge: 'Cumpleaños',
    eventExpiredTitle: 'Esta invitación ha expirado',
    eventExpiredMessage: 'Gracias por acompañarnos. Por privacidad, los datos y fotos del evento han sido eliminados automáticamente.',
  },
  de: {
    cordiallyInvite: 'Laden Sie herzlich ein, gemeinsam zu feiern',
    saveTheDate: 'Termin vormerken',
    celebrationSchedule: 'Programmübersicht',
    venueDirections: 'In Google Maps öffnen',
    rsvpContact: 'Rückmeldung & Kontakt',
    countdownTitle: 'Countdown bis zur Feier',
    days: 'Tage',
    hours: 'Std',
    minutes: 'Min',
    seconds: 'Sek',
    galleryTitle: 'Besondere Momente',
    dressCodeLabel: 'Dresscode',
    specialNotesLabel: 'Hinweis für Gäste',
    openInvitation: 'Einladung öffnen',
    hostedBy: 'Eingeladen von',
    yearsTogether: 'Jahre zusammen',
    turningAge: 'Geburtstag',
    eventExpiredTitle: 'Diese Einladung ist abgelaufen',
    eventExpiredMessage: 'Vielen Dank für das gemeinsame Feiern. Gemäß unseren Datenschutzrichtlinien wurden alle Fotos gelöscht.',
  },
};

export function getTranslation(lang?: string): TranslationBundle {
  const code = (lang as SupportedLanguageCode) || 'en';
  return TRANSLATIONS[code] || TRANSLATIONS.en;
}
