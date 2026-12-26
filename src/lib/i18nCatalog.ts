export type Locale = 'en' | 'es' | 'fr' | 'de' | 'ar'

export interface LocaleOption {
  code: Locale
  label: string
  dir: 'ltr' | 'rtl'
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { code: 'en', label: 'EN', dir: 'ltr' },
  { code: 'es', label: 'ES', dir: 'ltr' },
  { code: 'fr', label: 'FR', dir: 'ltr' },
  { code: 'de', label: 'DE', dir: 'ltr' },
  { code: 'ar', label: 'AR', dir: 'rtl' },
]

export const EN_MESSAGES = {
  'app.name': 'Secure Toolkit',
  'nav.quickJump': 'Quick Jump',
  'nav.desktopApp': 'Desktop App',
  'nav.dark': 'Dark',
  'nav.light': 'Light',
  'nav.language': 'Language',
  'footer.privacy': 'Privacy-first execution • Browser-local cryptography & utilities (network-only tools marked Relay / Desktop)',
  'sidebar.searchPlaceholder': 'Search {count} tools...',
  'sidebar.categories': 'Categories ({count})',
  'sidebar.expandAll': 'Expand All',
  'sidebar.collapseAll': 'Collapse All',
  'sidebar.searchResults': 'Search Results ({count})',
  'sidebar.noMatches': 'No tools match "{query}"',
  'sidebar.desktopMode': 'Tauri Desktop Native Mode',
  'sidebar.browserMode': 'Local-First Browser & Relay',
  'home.badgeBrowser': 'Privacy-First Security & IT Utilities',
  'home.badgeDesktop': 'Tauri Desktop + Native Security Lab',
  'home.title': 'Developer Security & IT-Tools Laboratory',
  'home.subtitle':
    'Complete privacy-first developer toolkit combining security labs (cryptography, JWT, WebAuthn, secret scanning, ReDoS/XSS guards) with everyday IT utilities.',
  'home.searchPlaceholder': 'Search tools or sub-tools (e.g., WiFi QR, bcrypt, YAML, IPv4, Chmod, IBAN)...',
  'home.clear': 'Clear',
  'home.allRuntimes': 'All Runtimes ({count})',
  'home.runtimeBrowser': 'Browser-Only',
  'home.runtimeHardware': 'Hardware / Device API',
  'home.runtimeDesktop': 'Relay / Desktop Only',
  'home.subToolMatches': 'Direct Sub-Tool Shortcuts',
  'home.favorites': 'Pinned Favorites ({count})',
  'home.recent': 'Recently Used',
  'home.clearRecent': 'Clear Recent',
  'home.allUtilities': 'All Utilities ({count})',
  'home.noResults': 'No utilities match "{query}" with the current filter.',
  'palette.placeholder': 'Jump to any tool or sub-tool (e.g. WiFi QR, bcrypt, YAML, IPv6, JWT)...',
  'palette.noMatches': 'No matching tools found for "{query}".',
  'palette.subToolSuffix': 'Sub-tool',
  'palette.favorite': 'Favorite',
  'palette.recent': 'Recently Used',
  'palette.footerHint': 'Navigate • Open • Close',
  'cat.cryptography': 'Cryptography',
  'cat.auth': 'Authentication & Passwords',
  'cat.tokens': 'Token & Identity',
  'cat.pki': 'PKI & Certificates',
  'cat.qr-barcode': 'QR, Barcode & Media',
  'cat.web-security': 'Web & HTTP Security',
  'cat.network': 'Network & SMTP Labs',
  'cat.secrets': 'Secret & Vulnerability Audit',
  'cat.converters': 'Converters & Data Serialization',
  'cat.development': 'Developer & DevOps Tools',
  'cat.text-data': 'Text & String Utilities',
  'cat.math-measurement': 'Math, Units & Timers',
} as const

export type TranslationKey = keyof typeof EN_MESSAGES

const ES_MESSAGES: Partial<Record<TranslationKey, string>> = {
  'nav.quickJump': 'Ir rápido',
  'nav.desktopApp': 'App de escritorio',
  'nav.dark': 'Oscuro',
  'nav.light': 'Claro',
  'nav.language': 'Idioma',
  'footer.privacy': 'Ejecución centrada en privacidad • Criptografía y utilidades locales en el navegador',
  'sidebar.searchPlaceholder': 'Buscar {count} herramientas...',
  'sidebar.categories': 'Categorías ({count})',
  'sidebar.expandAll': 'Expandir todo',
  'sidebar.collapseAll': 'Contraer todo',
  'sidebar.searchResults': 'Resultados ({count})',
  'sidebar.noMatches': 'Sin resultados para "{query}"',
  'home.badgeBrowser': 'Utilidades TI y Seguridad Local',
  'home.badgeDesktop': 'App de Escritorio Tauri + Laboratorio de Seguridad',
  'home.title': 'Laboratorio de Seguridad y Herramientas TI',
  'home.subtitle':
    'Suite privada para desarrolladores que combina laboratorios de seguridad (criptografía, JWT, WebAuthn, escaneo de secretos, protección ReDoS/XSS) con utilidades diarias.',
  'home.searchPlaceholder': 'Buscar herramientas o subherramientas (ej. WiFi QR, bcrypt, YAML, IPv4, IBAN)...',
  'home.clear': 'Limpiar',
  'home.allRuntimes': 'Todos los entornos ({count})',
  'home.runtimeBrowser': 'Solo navegador',
  'home.runtimeHardware': 'API de Hardware / Dispositivo',
  'home.runtimeDesktop': 'Solo Relay / Escritorio',
  'home.subToolMatches': 'Accesos directos a subherramientas',
  'home.favorites': 'Favoritos fijados ({count})',
  'home.recent': 'Usados recientemente',
  'home.clearRecent': 'Limpiar recientes',
  'home.allUtilities': 'Todas las utilidades ({count})',
  'home.noResults': 'Ninguna utilidad coincide con "{query}".',
  'palette.placeholder': 'Ir a cualquier herramienta o subherramienta...',
  'palette.noMatches': 'No hay coincidencias para "{query}".',
  'palette.subToolSuffix': 'Subherramienta',
  'palette.favorite': 'Favorito',
  'palette.recent': 'Reciente',
  'cat.cryptography': 'Criptografía',
  'cat.auth': 'Autenticación y Contraseñas',
  'cat.tokens': 'Tokens e Identidad',
  'cat.pki': 'PKI y Certificados',
  'cat.qr-barcode': 'QR, Códigos y Media',
  'cat.web-security': 'Seguridad Web y HTTP',
  'cat.network': 'Redes y Laboratorio SMTP',
  'cat.secrets': 'Secretos y Auditoría',
  'cat.converters': 'Conversores y Serialización',
  'cat.development': 'Desarrollo y DevOps',
  'cat.text-data': 'Texto y Cadenas',
  'cat.math-measurement': 'Matemáticas y Tiempo',
}

const FR_MESSAGES: Partial<Record<TranslationKey, string>> = {
  'nav.quickJump': 'Accès rapide',
  'nav.desktopApp': 'App Bureau',
  'nav.dark': 'Sombre',
  'nav.light': 'Clair',
  'nav.language': 'Langue',
  'footer.privacy': 'Exécution axée sur la confidentialité • Cryptographie et outils locaux dans le navigateur',
  'sidebar.searchPlaceholder': 'Rechercher {count} outils...',
  'sidebar.categories': 'Catégories ({count})',
  'sidebar.expandAll': 'Tout déplier',
  'sidebar.collapseAll': 'Tout replier',
  'sidebar.searchResults': 'Résultats ({count})',
  'sidebar.noMatches': 'Aucun outil pour "{query}"',
  'home.badgeBrowser': 'Sécurité et Outils IT Locaux',
  'home.badgeDesktop': 'App Bureau Tauri + Laboratoire Sécurité',
  'home.title': 'Laboratoire Sécurité & Outils IT Développeur',
  'home.subtitle':
    'Boîte à outils développeur respectueuse de la vie privée combinant laboratoires de sécurité (cryptographie, JWT, WebAuthn, détection de secrets, protection ReDoS/XSS) et utilitaires IT.',
  'home.searchPlaceholder': 'Rechercher un outil ou sous-outil (ex. WiFi QR, bcrypt, YAML, IPv4, IBAN)...',
  'home.clear': 'Effacer',
  'home.allRuntimes': 'Tous les modes ({count})',
  'home.runtimeBrowser': 'Navigateur uniquement',
  'home.runtimeHardware': 'API Matérielle / Appareil',
  'home.runtimeDesktop': 'Relais / Bureau uniquement',
  'home.subToolMatches': 'Raccourcis directs sous-outils',
  'home.favorites': 'Favoris épinglés ({count})',
  'home.recent': 'Récemment utilisés',
  'home.clearRecent': 'Effacer',
  'home.allUtilities': 'Tous les outils ({count})',
  'home.noResults': 'Aucun outil ne correspond à "{query}".',
  'palette.placeholder': 'Aller vers un outil ou sous-outil...',
  'palette.noMatches': 'Aucun outil trouvé pour "{query}".',
  'palette.subToolSuffix': 'Sous-outil',
  'palette.favorite': 'Favori',
  'palette.recent': 'Récent',
  'cat.cryptography': 'Cryptographie',
  'cat.auth': 'Authentification & Mots de passe',
  'cat.tokens': 'Jetons & Identité',
  'cat.pki': 'PKI & Certificats',
  'cat.qr-barcode': 'QR, Codes-barres & Média',
  'cat.web-security': 'Sécurité Web & HTTP',
  'cat.network': 'Réseau & Labo SMTP',
  'cat.secrets': 'Secrets & Audit',
  'cat.converters': 'Convertisseurs & Sérialisation',
  'cat.development': 'Outils Dev & DevOps',
  'cat.text-data': 'Texte & Chaînes',
  'cat.math-measurement': 'Maths, Unités & Chronos',
}

const DE_MESSAGES: Partial<Record<TranslationKey, string>> = {
  'nav.quickJump': 'Schnellstart',
  'nav.desktopApp': 'Desktop-App',
  'nav.dark': 'Dunkel',
  'nav.light': 'Hell',
  'nav.language': 'Sprache',
  'footer.privacy': 'Datenschutz zuerst • Lokale Kryptografie & Tools direkt im Browser',
  'sidebar.searchPlaceholder': '{count} Tools durchsuchen...',
  'sidebar.categories': 'Kategorien ({count})',
  'sidebar.expandAll': 'Alle aufklappen',
  'sidebar.collapseAll': 'Alle einklappen',
  'sidebar.searchResults': 'Suchergebnisse ({count})',
  'sidebar.noMatches': 'Keine Treffer für "{query}"',
  'home.badgeBrowser': 'Datenschutzfreundliche Sicherheits- & IT-Tools',
  'home.badgeDesktop': 'Tauri Desktop + Native Security Lab',
  'home.title': 'Entwickler-Sicherheits- & IT-Labor',
  'home.subtitle':
    'Lokale Entwickler-Toolbox mit Sicherheitslaboren (Kryptografie, JWT, WebAuthn, Secret-Scanner, ReDoS/XSS-Schutz) und alltäglichen IT-Werkzeugen.',
  'home.searchPlaceholder': 'Tools oder Unterwerkzeuge suchen (z. B. WiFi QR, bcrypt, YAML, IPv4, IBAN)...',
  'home.clear': 'Leeren',
  'home.allRuntimes': 'Alle Laufzeiten ({count})',
  'home.runtimeBrowser': 'Nur Browser',
  'home.runtimeHardware': 'Hardware- / Geräte-API',
  'home.runtimeDesktop': 'Nur Relay / Desktop',
  'home.subToolMatches': 'Direkte Unterwerkzeug-Links',
  'home.favorites': 'Angepinnte Favoriten ({count})',
  'home.recent': 'Zuletzt verwendet',
  'home.clearRecent': 'Verlauf leeren',
  'home.allUtilities': 'Alle Werkzeuge ({count})',
  'home.noResults': 'Keine Werkzeuge für "{query}" gefunden.',
  'palette.placeholder': 'Zu einem Werkzeug oder Unterwerkzeug springen...',
  'palette.noMatches': 'Keine Treffer für "{query}".',
  'palette.subToolSuffix': 'Unterwerkzeug',
  'palette.favorite': 'Favorit',
  'palette.recent': 'Zuletzt verwendet',
  'cat.cryptography': 'Kryptografie',
  'cat.auth': 'Authentifizierung & Passwörter',
  'cat.tokens': 'Token & Identität',
  'cat.pki': 'PKI & Zertifikate',
  'cat.qr-barcode': 'QR, Barcodes & Medien',
  'cat.web-security': 'Web- & HTTP-Sicherheit',
  'cat.network': 'Netzwerk & SMTP-Labor',
  'cat.secrets': 'Secrets & Sicherheitsaudit',
  'cat.converters': 'Konverter & Datenformate',
  'cat.development': 'Entwicklung & DevOps',
  'cat.text-data': 'Text & Zeichenketten',
  'cat.math-measurement': 'Mathe, Einheiten & Timer',
}

const AR_MESSAGES: Partial<Record<TranslationKey, string>> = {
  'nav.quickJump': 'انتقال سريع',
  'nav.desktopApp': 'تطبيق سطح المكتب',
  'nav.dark': 'داكن',
  'nav.light': 'فاتح',
  'nav.language': 'اللغة',
  'footer.privacy': 'تشغيل يحترم الخصوصية • تشفير وأدوات محلية داخل المتصفح',
  'sidebar.searchPlaceholder': 'ابحث في {count} أداة...',
  'sidebar.categories': 'الفئات ({count})',
  'sidebar.expandAll': 'توسيع الكل',
  'sidebar.collapseAll': 'طي الكل',
  'sidebar.searchResults': 'نتائج البحث ({count})',
  'sidebar.noMatches': 'لا توجد أدوات تطابق "{query}"',
  'home.badgeBrowser': 'أدوات أمان وتقنية معلومات محلية',
  'home.badgeDesktop': 'تطبيق Tauri لسطح المكتب + مختبر الأمان',
  'home.title': 'مختبر أدوات الأمان وتقنية المعلومات للمطورين',
  'home.subtitle':
    'مجموعة أدوات مطورين تحفظ الخصوصية وتجمع بين مختبرات الأمان (التشفير، JWT، WebAuthn، فحص الأسرار، حماية ReDoS/XSS) والأدوات اليومية.',
  'home.searchPlaceholder': 'ابحث عن أداة أو أداة فرعية (مثل WiFi QR، bcrypt، YAML، IPv4)...',
  'home.clear': 'مسح',
  'home.allRuntimes': 'جميع البيئات ({count})',
  'home.runtimeBrowser': 'المتصفح فقط',
  'home.runtimeHardware': 'واجهة الأجهزة',
  'home.runtimeDesktop': 'المرحل / سطح المكتب فقط',
  'home.subToolMatches': 'روابط مباشرة للأدوات الفرعية',
  'home.favorites': 'المفضلة المثبتة ({count})',
  'home.recent': 'المستخدمة مؤخراً',
  'home.clearRecent': 'مسح السجل',
  'home.allUtilities': 'جميع الأدوات ({count})',
  'home.noResults': 'لا توجد أدوات تطابق "{query}".',
  'palette.placeholder': 'انتقل إلى أي أداة أو أداة فرعية...',
  'palette.noMatches': 'لا توجد نتائج لـ "{query}".',
  'palette.subToolSuffix': 'أداة فرعية',
  'palette.favorite': 'مفضل',
  'palette.recent': 'مستخدم مؤخراً',
  'cat.cryptography': 'التشفير',
  'cat.auth': 'المصادقة وكلمات المرور',
  'cat.tokens': 'الرموز والهوية',
  'cat.pki': 'PKI والشهادات',
  'cat.qr-barcode': 'رموز QR والباركود والوسائط',
  'cat.web-security': 'أمان الويب وHTTP',
  'cat.network': 'الشبكات ومختبر SMTP',
  'cat.secrets': 'الأسرار والتدقيق',
  'cat.converters': 'المحولات وتنسيقات البيانات',
  'cat.development': 'التطوير وDevOps',
  'cat.text-data': 'النصوص والسلاسل',
  'cat.math-measurement': 'الرياضيات والوحدات والمؤقتات',
}

const CATALOG: Record<Locale, Partial<Record<TranslationKey, string>>> = {
  en: EN_MESSAGES,
  es: ES_MESSAGES,
  fr: FR_MESSAGES,
  de: DE_MESSAGES,
  ar: AR_MESSAGES,
}

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return LOCALE_OPTIONS.some((opt) => opt.code === value)
}

export function getLocaleDirection(locale: Locale): 'ltr' | 'rtl' {
  return LOCALE_OPTIONS.find((opt) => opt.code === locale)?.dir ?? 'ltr'
}

export function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en'
  try {
    const saved = localStorage.getItem('secure_toolkit_locale')
    if (isSupportedLocale(saved)) return saved
    const navLang = navigator.language.slice(0, 2).toLowerCase()
    if (isSupportedLocale(navLang)) return navLang
  } catch {
    // Ignore storage errors
  }
  return 'en'
}

export function translateMessage(
  locale: Locale,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const template = CATALOG[locale]?.[key] ?? EN_MESSAGES[key]
  if (!vars) return template
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_m, name: string) =>
    name in vars ? String(vars[name]) : `{${name}}`,
  )
}
