import type { Event, Invitation, InvitationSection } from '@/types';

/**
 * Starting content for the "create my invitation" wizard, per event type.
 *
 * Section types and data keys follow what the template designs read
 * (`templates/src/designs/<type>/index.jsx`). Fields the API derives from the
 * event row (names, dates) are pre-filled here only so the preview shows them
 * before publishing; the API overwrites them on read.
 */

type SectionSeed = { type: string; enabled: boolean; data: Record<string, unknown> };

export interface Palette {
  id: string;
  label: string;
  theme: Invitation['theme'];
}

export const PALETTES: Palette[] = [
  { id: 'champagne', label: 'Champagne', theme: { bgBase: '#f8f5f1', bgCard: '#ffffff', accent: '#c9a96e', text: '#1a1a1a' } },
  { id: 'rosa', label: 'Rosa palo', theme: { bgBase: '#fdf8f9', bgCard: '#ffffff', accent: '#d4899a', text: '#1a1a1a' } },
  { id: 'salvia', label: 'Verde salvia', theme: { bgBase: '#f4f6f1', bgCard: '#ffffff', accent: '#7d9471', text: '#1f2a1c' } },
  { id: 'noche', label: 'Azul noche', theme: { bgBase: '#f3f5f9', bgCard: '#ffffff', accent: '#2f4a7a', text: '#141b2b' } },
  { id: 'terracota', label: 'Terracota', theme: { bgBase: '#faf4ef', bgCard: '#ffffff', accent: '#b5653f', text: '#2a1a12' } },
];

const COUNTDOWN_LABELS = { days: 'Días', hours: 'Horas', minutes: 'Minutos', seconds: 'Segundos' };

function sharedSections(kind: 'wedding' | 'xv_birth'): Record<string, SectionSeed> {
  const we = kind === 'wedding';
  return {
    hero: {
      type: 'hero',
      enabled: true,
      data: { eventType: we ? 'Boda' : 'XV Años', subtitle: we ? 'Nos casamos' : 'Te invito a celebrar mis XV años' },
    },
    countdown: {
      type: 'countdown',
      enabled: true,
      data: { labels: COUNTDOWN_LABELS, finishedMessage: '¡Hoy es el gran día!' },
    },
    story: {
      type: 'story',
      enabled: false,
      data: {
        title: we ? 'Nuestra historia' : 'Mi historia',
        headline: we ? 'Así empezó todo.' : 'Quince años de sueños y momentos únicos.',
        timelineItems: [{ year: '', title: '', text: '' }],
      },
    },
    quote: {
      type: 'quote',
      enabled: true,
      data: we
        ? { quote: 'El amor no consiste en mirarse el uno al otro, sino en mirar juntos en la misma dirección.', author: 'Antoine de Saint-Exupéry' }
        : { quote: 'La vida es un regalo y los quince años son el lazo que lo envuelve.', author: 'Anónimo' },
    },
    godparents: {
      type: 'godparents',
      enabled: false,
      data: { title: we ? 'Nuestros padrinos' : 'Mis padrinos', godparents: [{ category: '', names: '' }] },
    },
    ceremony: {
      type: 'ceremony',
      enabled: true,
      data: { label: we ? 'Ceremonia' : 'Misa', place: '', address: '', time: '', mapsUrl: '' },
    },
    reception: {
      type: 'reception',
      enabled: true,
      data: { label: 'Recepción', venue: '', address: '', time: '', mapsUrl: '' },
    },
    timeline: {
      type: 'timeline',
      enabled: false,
      data: { title: 'Agenda del gran día', events: [{ hour: '', title: '', description: '' }] },
    },
    dresscode: {
      type: 'dresscode',
      enabled: true,
      data: { mode: 'Formal', colors: [], restrictions: [] },
    },
    gallery: { type: 'gallery', enabled: false, data: { title: 'Galería', layout: 'grid', images: [] } },
    video: { type: 'video', enabled: false, data: { title: 'Video', videoUrl: '', poster: '' } },
    accommodation: { type: 'accommodation', enabled: false, data: { title: 'Hospedaje recomendado', hotels: [] } },
    transportation: { type: 'transportation', enabled: false, data: { parking: '' } },
    giftregistry: {
      type: 'giftregistry',
      enabled: true,
      data: { title: 'Mesa de regalos', message: 'Tu presencia es nuestro mejor regalo.', stores: [] },
    },
    rsvp: {
      type: 'rsvp',
      enabled: true,
      data: {
        enabled: true,
        deadline: '',
        maxGuests: 2,
        whatsappNumber: '',
        message: 'Nos encantaría compartir este momento contigo. Por favor confirma tu asistencia.',
      },
    },
    faq: { type: 'faq', enabled: false, data: { title: 'Preguntas frecuentes', questions: [] } },
    socialwall: { type: 'socialwall', enabled: false, data: { hashtag: '', message: '', instagramHandle: '', instagramFeed: [] } },
    footer: {
      type: 'footer',
      enabled: true,
      data: { thankYouMessage: we ? 'Gracias por ser parte de nuestra historia' : 'Gracias por celebrar conmigo', socialLinks: [] },
    },
  };
}

// Section order per type, matching each design's registry.
const STARTERS: Record<string, () => SectionSeed[]> = {
  wedding: () => {
    const s = sharedSections('wedding');
    const parents: SectionSeed = {
      type: 'parents',
      enabled: false,
      data: {
        title: 'Con la bendición de nuestros padres',
        bride: { mother: '', father: '' },
        groom: { mother: '', father: '' },
        message: '',
      },
    };
    const party: SectionSeed = {
      type: 'party',
      enabled: true,
      data: { title: '¡A bailar toda la noche!', location: '', startTime: '', endTime: '', note: '' },
    };
    return [
      s.hero, s.countdown, s.story, parents, s.godparents, s.quote, s.ceremony, s.reception, party,
      s.timeline, s.dresscode, s.gallery, s.video, s.accommodation, s.transportation, s.giftregistry,
      s.rsvp, s.faq, s.socialwall, s.footer,
    ];
  },
  xv_birth: () => {
    const s = sharedSections('xv_birth');
    const parents: SectionSeed = {
      type: 'parents',
      enabled: false,
      data: { title: 'Con el amor de mis padres', mother: { name: '', message: '' }, father: { name: '', message: '' }, message: '' },
    };
    const court: SectionSeed = { type: 'court', enabled: false, data: { title: 'Mi corte de honor', damas: [], chambelanes: [] } };
    return [
      s.hero, s.countdown, s.story, parents, s.godparents, s.quote, s.ceremony, s.reception, court,
      s.timeline, s.dresscode, s.gallery, s.video, s.accommodation, s.transportation, s.giftregistry,
      s.rsvp, s.faq, s.socialwall, s.footer,
    ];
  },
};

export function canCreateInvitation(eventType: string): boolean {
  return Object.prototype.hasOwnProperty.call(STARTERS, eventType);
}

// "2027-01-31T00:00:00.000Z" → "2027-01-31T00:00:00", the countdown's local ISO.
function localIso(date: string): string {
  return date.slice(0, 19);
}

function longDate(date: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(date));
}

const DERIVED: Record<string, (event: Event) => Record<string, string>> = {
  hero: (e) => ({ celebrantNames: e.name, eventDate: longDate(e.date) }),
  countdown: (e) => ({ targetDate: localIso(e.date) }),
  footer: (e) => ({ coupleNames: e.name, year: e.date.slice(0, 4) }),
};

export function buildStarterInvitation(event: Event): Invitation | null {
  if (!canCreateInvitation(event.eventType)) return null;

  const sections: InvitationSection[] = STARTERS[event.eventType]().map((seed, i) => ({
    type: seed.type,
    enabled: seed.enabled,
    order: i + 1,
    // Deep copy (plain JSON data): seeds share nested objects such as labels.
    data: { ...(JSON.parse(JSON.stringify(seed.data)) as Record<string, unknown>), ...(DERIVED[seed.type]?.(event) ?? {}) },
  }));

  return {
    metadata: {
      slug: event.slug,
      eventType: event.eventType,
      ...(event.design ? { design: event.design } : {}),
      language: 'es',
    },
    theme: { ...PALETTES[0].theme },
    assets: { heroImage: null, music: null },
    settings: { whatsappNumber: '', mapsUrl: '', musicAutoplay: false },
    sections,
  };
}

export function sectionData(invitation: Invitation, type: string): Record<string, any> {
  return invitation.sections.find((s) => s.type === type)?.data ?? {};
}

export function updateSectionData(
  invitation: Invitation,
  type: string,
  patch: Record<string, unknown>,
): Invitation {
  return {
    ...invitation,
    sections: invitation.sections.map((s) => (s.type === type ? { ...s, data: { ...s.data, ...patch } } : s)),
  };
}

export function setSectionEnabled(invitation: Invitation, type: string, enabled: boolean): Invitation {
  return {
    ...invitation,
    sections: invitation.sections.map((s) => (s.type === type ? { ...s, enabled } : s)),
  };
}

export function setContact(
  invitation: Invitation,
  contact: { whatsappNumber: string; mapsUrl: string },
): Invitation {
  // RSVP confirms over WhatsApp, so it uses the same number.
  return updateSectionData(
    { ...invitation, settings: { ...invitation.settings, ...contact } },
    'rsvp',
    { whatsappNumber: contact.whatsappNumber },
  );
}

export function applyPalette(invitation: Invitation, paletteId: string): Invitation {
  const palette = PALETTES.find((p) => p.id === paletteId);
  return palette ? { ...invitation, theme: { ...palette.theme } } : invitation;
}

export function setStyleAssets(
  invitation: Invitation,
  assets: { heroImage: string; music: string },
): Invitation {
  const heroImage = assets.heroImage.trim() || null;
  const music = assets.music.trim() || null;
  // The hero design reads its own backgroundImage; keep it in step with the cover.
  return updateSectionData(
    { ...invitation, assets: { heroImage, music } },
    'hero',
    { backgroundImage: heroImage ?? '' },
  );
}
