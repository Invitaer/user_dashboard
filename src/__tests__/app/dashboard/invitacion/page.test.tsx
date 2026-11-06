/**
 * Invitation editor — the member edits content and section visibility of the
 * invitation of one of their events, previewed through the public site.
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import InvitacionPage from '@/app/dashboard/invitacion/page';
import { SelectedEventProvider, useSelectedEvent } from '@/contexts/SelectedEventContext';
import type { Event, Invitation } from '@/types';

jest.mock('@/lib/api', () => ({
  eventsApi: { findAll: jest.fn() },
  invitationApi: { get: jest.fn(), save: jest.fn() },
}));

import { eventsApi, invitationApi } from '@/lib/api';

const mockFindAll = eventsApi.findAll as jest.MockedFunction<typeof eventsApi.findAll>;
const mockGet = invitationApi.get as jest.MockedFunction<typeof invitationApi.get>;
const mockSave = invitationApi.save as jest.MockedFunction<typeof invitationApi.save>;

const wedding: Event = {
  id: 'event-wedding',
  name: 'Susan Y Nacho',
  slug: 'boda-susan-y-nacho-24-10-2027',
  date: '2027-10-24T00:00:00.000Z',
  eventType: 'wedding',
  location: null,
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const xv: Event = {
  ...wedding,
  id: 'event-xv',
  name: 'Areli Guzman',
  slug: 'xv-anos-areli-guzman-17-10-2029',
  eventType: 'xv_birth',
};

function invitationFor(event: Event): Invitation {
  return {
    metadata: { slug: event.slug, eventType: event.eventType, language: 'es' },
    theme: { bgBase: '#f8f5f1', bgCard: '#ffffff', accent: '#c9a96e', text: '#1a1a1a' },
    assets: { heroImage: null, music: null },
    settings: { whatsappNumber: '5215555555555', mapsUrl: '', musicAutoplay: false },
    sections: [
      { type: 'gallery', enabled: true, order: 2, data: { title: 'Galería' } },
      {
        type: 'hero',
        enabled: true,
        order: 1,
        data: { subtitle: 'Nos casamos', celebrantNames: 'Susan & Nacho' },
      },
    ],
  };
}

function CheckoutXv() {
  const { selectEvent } = useSelectedEvent();
  return (
    <button type="button" onClick={() => selectEvent(xv.id)}>
      checkout xv
    </button>
  );
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SelectedEventProvider>
        <CheckoutXv />
        <InvitacionPage />
      </SelectedEventProvider>
    </QueryClientProvider>,
  );
}

describe('InvitacionPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindAll.mockResolvedValue([wedding, xv]);
    mockGet.mockImplementation(async (id) => invitationFor(id === xv.id ? xv : wedding));
    mockSave.mockImplementation(async (_id, invitation) => invitation);
  });

  it('lists the sections in order with their visibility and previews the public page', async () => {
    renderPage();

    const toggles = await screen.findAllByRole('checkbox', { name: /^Mostrar sección/ });
    expect(toggles.map((t) => t.getAttribute('aria-label'))).toEqual([
      'Mostrar sección Portada',
      'Mostrar sección Galería',
    ]);
    expect(toggles.every((t) => (t as HTMLInputElement).checked)).toBe(true);
    expect(mockGet).toHaveBeenCalledWith(wedding.id);
    expect(screen.getByTitle('Vista previa de la invitación')).toHaveAttribute(
      'src',
      expect.stringContaining('/boda-susan-y-nacho-24-10-2027'),
    );
  });

  it('saves a hidden section as disabled without dropping it', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Mostrar sección Galería' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    const [eventId, saved] = mockSave.mock.calls[0];
    expect(eventId).toBe(wedding.id);
    expect(saved.sections).toEqual([
      expect.objectContaining({ type: 'hero', enabled: true, order: 1 }),
      expect.objectContaining({ type: 'gallery', enabled: false, order: 2 }),
    ]);
  });

  it('saves edited section content', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Editar contenido de Portada' }));
    const subtitle = screen.getByLabelText('Subtítulo');
    await user.clear(subtitle);
    await user.type(subtitle, 'Nos vamos a casar');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    const hero = mockSave.mock.calls[0][1].sections.find((s) => s.type === 'hero');
    expect(hero?.data.subtitle).toBe('Nos vamos a casar');
  });

  it('moves a section up and renumbers the order', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Subir Galería' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect(mockSave.mock.calls[0][1].sections.map((s) => [s.type, s.order])).toEqual([
      ['gallery', 1],
      ['hero', 2],
    ]);
  });

  it('marks the fields the event itself provides as read-only', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Editar contenido de Portada' }));
    expect(screen.getByLabelText('Nombres de los festejados')).toHaveAttribute('readonly');
  });

  it('follows the event checked out in "Mis Eventos"', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findAllByRole('checkbox', { name: /^Mostrar sección/ });
    await user.click(screen.getByRole('button', { name: 'checkout xv' }));

    await waitFor(() => expect(mockGet).toHaveBeenCalledWith(xv.id));
    await waitFor(() =>
      expect(screen.getByTitle('Vista previa de la invitación')).toHaveAttribute(
        'src',
        expect.stringContaining('/xv-anos-areli-guzman-17-10-2029'),
      ),
    );
  });

  it('explains when the invitation has no published content yet', async () => {
    mockGet.mockRejectedValue(Object.assign(new Error('not found'), { status: 404 }));
    renderPage();

    expect(
      await screen.findByText('Esta invitación aún no tiene contenido publicado.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
  });

  it('shows the save error instead of failing silently', async () => {
    mockSave.mockRejectedValue(new Error('sections.0.enabled must be a boolean value'));
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Guardar cambios' }));

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText(/must be a boolean/)).toBeInTheDocument();
  });
});
