import {
  PALETTES,
  applyPalette,
  buildStarterInvitation,
  canCreateInvitation,
  sectionData,
  setContact,
  setSectionEnabled,
  setStyleAssets,
  updateSectionData,
} from '@/lib/invitationStarter';
import type { Event } from '@/types';

const karen: Event = {
  id: 'event-karen',
  name: 'Karen y Elias',
  slug: 'boda-karen-y-elias-31-01-2027',
  date: '2027-01-31T00:00:00.000Z',
  eventType: 'wedding',
  design: 'rustic',
  location: null,
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const xv: Event = { ...karen, id: 'event-xv', name: 'Areli Guzman', eventType: 'xv_birth', design: 'classic' };

describe('canCreateInvitation', () => {
  it('is true for types with a starter and false otherwise', () => {
    expect(canCreateInvitation('wedding')).toBe(true);
    expect(canCreateInvitation('xv_birth')).toBe(true);
    expect(canCreateInvitation('birthday')).toBe(false);
    expect(canCreateInvitation('general')).toBe(false);
    expect(canCreateInvitation('toString')).toBe(false);
  });
});

describe('buildStarterInvitation', () => {
  it('returns null for a type without a starter', () => {
    expect(buildStarterInvitation({ ...karen, eventType: 'birthday' })).toBeNull();
  });

  it('carries the event slug, type and design in metadata', () => {
    const invitation = buildStarterInvitation(karen)!;

    expect(invitation.metadata).toEqual({
      slug: 'boda-karen-y-elias-31-01-2027',
      eventType: 'wedding',
      design: 'rustic',
      language: 'es',
    });
  });

  it('omits design when the event has none', () => {
    const invitation = buildStarterInvitation({ ...karen, design: null })!;
    expect(invitation.metadata).not.toHaveProperty('design');
  });

  it('lists every wedding section once, numbered in order, with the typical ones enabled', () => {
    const { sections } = buildStarterInvitation(karen)!;
    const types = sections.map((s) => s.type);

    expect(new Set(types).size).toBe(types.length);
    expect(types).toEqual(expect.arrayContaining(['hero', 'ceremony', 'reception', 'party', 'rsvp', 'footer']));
    expect(types).not.toContain('court');
    expect(sections.map((s) => s.order)).toEqual(sections.map((_, i) => i + 1));

    const enabled = (type: string) => sections.find((s) => s.type === type)?.enabled;
    expect(enabled('hero')).toBe(true);
    expect(enabled('rsvp')).toBe(true);
    expect(enabled('ceremony')).toBe(true);
    expect(enabled('gallery')).toBe(false);
    expect(enabled('story')).toBe(false);
  });

  it('uses the xv sections: court instead of party', () => {
    const types = buildStarterInvitation(xv)!.sections.map((s) => s.type);
    expect(types).toContain('court');
    expect(types).not.toContain('party');
  });

  it('pre-fills event-derived fields so the preview shows them before publishing', () => {
    const invitation = buildStarterInvitation(karen)!;

    expect(sectionData(invitation, 'hero').celebrantNames).toBe('Karen y Elias');
    expect(sectionData(invitation, 'countdown').targetDate).toBe('2027-01-31T00:00:00');
    expect(sectionData(invitation, 'footer').year).toBe('2027');
  });

  it('starts with no contact data and the first palette', () => {
    const invitation = buildStarterInvitation(karen)!;

    expect(invitation.settings).toEqual({ whatsappNumber: '', mapsUrl: '', musicAutoplay: false });
    expect(invitation.theme).toEqual(PALETTES[0].theme);
    expect(invitation.assets).toEqual({ heroImage: null, music: null });
  });

  it('returns independent copies', () => {
    const a = buildStarterInvitation(karen)!;
    const b = buildStarterInvitation(karen)!;
    a.sections[0].data.subtitle = 'changed';
    expect(b.sections[0].data.subtitle).not.toBe('changed');
  });
});

describe('draft updates', () => {
  it('setContact stores settings and mirrors the WhatsApp number into the RSVP section', () => {
    const next = setContact(buildStarterInvitation(karen)!, {
      whatsappNumber: '5215512345678',
      mapsUrl: 'https://maps.app.goo.gl/x',
    });

    expect(next.settings.whatsappNumber).toBe('5215512345678');
    expect(next.settings.mapsUrl).toBe('https://maps.app.goo.gl/x');
    expect(sectionData(next, 'rsvp').whatsappNumber).toBe('5215512345678');
  });

  it('updateSectionData merges into one section without mutating the input', () => {
    const start = buildStarterInvitation(karen)!;
    const next = updateSectionData(start, 'ceremony', { place: 'Parroquia San Juan', time: '5:00 PM' });

    expect(sectionData(next, 'ceremony')).toMatchObject({ place: 'Parroquia San Juan', time: '5:00 PM' });
    expect(sectionData(start, 'ceremony').place).not.toBe('Parroquia San Juan');
  });

  it('setSectionEnabled toggles one section', () => {
    const next = setSectionEnabled(buildStarterInvitation(karen)!, 'gallery', true);
    expect(next.sections.find((s) => s.type === 'gallery')?.enabled).toBe(true);
  });

  it('applyPalette replaces the theme colors', () => {
    const next = applyPalette(buildStarterInvitation(karen)!, PALETTES[2].id);
    expect(next.theme).toEqual(PALETTES[2].theme);
  });

  it('setStyleAssets sets the cover on assets and the hero background, and the music', () => {
    const next = setStyleAssets(buildStarterInvitation(karen)!, {
      heroImage: 'https://img/cover.jpg',
      music: 'https://audio/song.mp3',
    });

    expect(next.assets).toEqual({ heroImage: 'https://img/cover.jpg', music: 'https://audio/song.mp3' });
    expect(sectionData(next, 'hero').backgroundImage).toBe('https://img/cover.jpg');
  });

  it('setStyleAssets stores null for empty values', () => {
    const next = setStyleAssets(buildStarterInvitation(karen)!, { heroImage: '  ', music: '' });
    expect(next.assets).toEqual({ heroImage: null, music: null });
  });
});
