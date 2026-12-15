const SECTION_LABELS: Record<string, string> = {
  hero: 'Portada',
  countdown: 'Cuenta regresiva',
  quote: 'Frase',
  story: 'Nuestra historia',
  parents: 'Padres',
  godparents: 'Padrinos',
  court: 'Corte de honor',
  ceremony: 'Ceremonia',
  reception: 'Recepción',
  party: 'Fiesta',
  itinerary: 'Itinerario',
  timeline: 'Itinerario',
  dresscode: 'Código de vestimenta',
  gallery: 'Galería',
  video: 'Video',
  giftregistry: 'Mesa de regalos',
  gifts: 'Mesa de regalos',
  accommodation: 'Hospedaje',
  transportation: 'Transporte',
  faq: 'Preguntas frecuentes',
  socialwall: 'Redes sociales',
  rsvp: 'Confirmación de asistencia',
  footer: 'Pie de página',
};

export function sectionLabel(type: string): string {
  return SECTION_LABELS[type] ?? type;
}

/** Keys are the field names the template designs read from a section's `data`. */
const FIELD_LABELS: Record<string, string> = {
  title: 'Título',
  subtitle: 'Subtítulo',
  headline: 'Encabezado',
  intro: 'Introducción',
  message: 'Mensaje',
  celebrantNames: 'Nombres de los festejados',
  eventType: 'Tipo de evento',
  eventDate: 'Fecha del evento',
  sideLabel: 'Texto lateral',
  backgroundImage: 'Imagen de fondo (URL)',
  targetDate: 'Fecha y hora del evento',
  labels: 'Etiquetas',
  days: 'Días',
  hours: 'Horas',
  minutes: 'Minutos',
  seconds: 'Segundos',
  finishedMessage: 'Mensaje al terminar la cuenta',
  timelineItems: 'Momentos',
  year: 'Año',
  text: 'Texto',
  bride: 'Novia',
  groom: 'Novio',
  mother: 'Madre',
  father: 'Padre',
  name: 'Nombre',
  godparents: 'Padrinos',
  category: 'Categoría',
  names: 'Nombres',
  quote: 'Frase',
  author: 'Autor',
  place: 'Lugar',
  address: 'Dirección',
  time: 'Hora',
  date: 'Fecha',
  mapsUrl: 'Google Maps (URL)',
  image: 'Imagen (URL)',
  label: 'Etiqueta',
  venue: 'Salón',
  parking: 'Estacionamiento',
  note: 'Nota',
  location: 'Ubicación',
  DJ: 'DJ',
  startTime: 'Hora de inicio',
  endTime: 'Hora de cierre',
  events: 'Actividades',
  hour: 'Hora',
  description: 'Descripción',
  mode: 'Estilo',
  colors: 'Colores',
  hex: 'Color',
  restrictions: 'Restricciones',
  layout: 'Diseño',
  images: 'Imágenes',
  src: 'Imagen (URL)',
  alt: 'Descripción de la imagen',
  videoUrl: 'Video (URL)',
  poster: 'Portada del video (URL)',
  hotels: 'Hoteles',
  stars: 'Estrellas',
  distance: 'Distancia',
  phone: 'Teléfono',
  discounts: 'Descuentos',
  hotel: 'Hotel',
  discount: 'Descuento',
  code: 'Código',
  shuttleInfo: 'Transporte compartido',
  enabled: 'Activo',
  departure: 'Salida',
  return: 'Regreso',
  uberCode: 'Código de Uber',
  stores: 'Tiendas',
  detail: 'Detalle',
  url: 'Enlace (URL)',
  bankAccount: 'Cuenta bancaria',
  bank: 'Banco',
  beneficiary: 'Beneficiario',
  clabe: 'CLABE',
  deadline: 'Fecha límite',
  maxGuests: 'Máximo de invitados',
  whatsappNumber: 'WhatsApp',
  questions: 'Preguntas',
  q: 'Pregunta',
  a: 'Respuesta',
  hashtag: 'Hashtag',
  instagramHandle: 'Usuario de Instagram',
  instagramFeed: 'Fotos de Instagram',
  thankYouMessage: 'Mensaje de agradecimiento',
  coupleNames: 'Nombres',
  socialLinks: 'Redes sociales',
  platform: 'Red social',
  damas: 'Damas',
  chambelanes: 'Chambelanes',
  role: 'Papel',
  waltzSong: 'Canción del vals',
};

export function fieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

/** Name of one item of a list field: "Agregar tienda", "Tienda 1". */
const ITEM_LABELS: Record<string, string> = {
  timelineItems: 'Momento',
  godparents: 'Padrinos',
  events: 'Actividad',
  colors: 'Color',
  restrictions: 'Restricción',
  images: 'Imagen',
  hotels: 'Hotel',
  discounts: 'Descuento',
  stores: 'Tienda',
  questions: 'Pregunta',
  instagramFeed: 'Foto (URL)',
  socialLinks: 'Red social',
  damas: 'Dama',
  chambelanes: 'Chambelán',
};

export function itemLabel(listKey: string): string {
  return ITEM_LABELS[listKey] ?? 'Elemento';
}

/**
 * Shape of a new item, mirroring what the template designs read. Needed for
 * lists that start empty, where there is no existing item to copy.
 */
const NEW_ITEMS: Record<string, unknown> = {
  timelineItems: { year: '', title: '', text: '' },
  godparents: { category: '', names: '' },
  events: { hour: '', title: '', description: '' },
  colors: { name: '', hex: '#000000' },
  restrictions: '',
  images: { src: '', alt: '' },
  hotels: { name: '', stars: 3, distance: '', phone: '', address: '' },
  discounts: { hotel: '', discount: '', code: '' },
  stores: { name: '', detail: '', url: '' },
  questions: { q: '', a: '' },
  instagramFeed: '',
  socialLinks: { platform: 'Instagram', url: '' },
  damas: { name: '', role: 'Dama' },
  chambelanes: { name: '', role: 'Chambelán' },
};

/** A blank copy of `sample`: same keys, empty values. */
function blank(sample: unknown): unknown {
  if (typeof sample === 'string') return '';
  if (typeof sample === 'number') return 0;
  if (typeof sample === 'boolean') return false;
  if (Array.isArray(sample)) return [];
  if (sample && typeof sample === 'object') {
    return Object.fromEntries(Object.keys(sample).map((k) => [k, blank((sample as Record<string, unknown>)[k])]));
  }
  return '';
}

export function newListItem(listKey: string, items: unknown[]): unknown {
  if (listKey in NEW_ITEMS) return JSON.parse(JSON.stringify(NEW_ITEMS[listKey]));
  return items.length > 0 ? blank(items[0]) : '';
}

export const SOCIAL_PLATFORMS = ['Instagram', 'Facebook', 'TikTok', 'X', 'YouTube', 'WhatsApp'];

export const HOTEL_STARS = [1, 2, 3, 4, 5];

/**
 * Fields the API re-derives from the event row on every read
 * (invitae_api `invitation.projection.ts`); whatever is typed here is
 * overwritten, so the editor shows them read-only.
 */
const EVENT_DERIVED_FIELDS: Record<string, readonly string[]> = {
  hero: ['celebrantNames', 'eventDate', 'sideLabel'],
  countdown: ['targetDate'],
  ceremony: ['date'],
  reception: ['date'],
  footer: ['coupleNames', 'year'],
};

export function isEventDerived(type: string, field: string): boolean {
  return EVENT_DERIVED_FIELDS[type]?.includes(field) ?? false;
}
