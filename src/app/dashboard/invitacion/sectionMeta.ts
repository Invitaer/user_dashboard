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
