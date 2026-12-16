/**
 * Invitation editor — the member edits content and section visibility of the
 * invitation of one of their events, previewed through the public site.
 */

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import InvitacionPage from '@/app/dashboard/invitacion/page';
import { SelectedEventProvider, useSelectedEvent } from '@/contexts/SelectedEventContext';
import type { Event, Invitation } from '@/types';

jest.mock('@/lib/api', () => ({
  eventsApi: { findAll: jest.fn() },
  invitationApi: { get: jest.fn(), save: jest.fn(), getOriginal: jest.fn() },
}));

import { eventsApi, invitationApi } from '@/lib/api';

const mockFindAll = eventsApi.findAll as jest.MockedFunction<typeof eventsApi.findAll>;
const mockGet = invitationApi.get as jest.MockedFunction<typeof invitationApi.get>;
const mockSave = invitationApi.save as jest.MockedFunction<typeof invitationApi.save>;
const mockGetOriginal = invitationApi.getOriginal as jest.MockedFunction<
  typeof invitationApi.getOriginal
>;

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
    mockGetOriginal.mockImplementation(async (id) => invitationFor(id === xv.id ? xv : wedding));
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

  it('shows a section in the preview from its "Ver" link', async () => {
    const user = userEvent.setup();
    renderPage();

    const view = await screen.findByRole('button', { name: 'Ver Galería en la vista previa' });
    expect(view).toHaveTextContent('Ver');
    const preview = screen.getByTitle('Vista previa de la invitación') as HTMLIFrameElement;
    const postMessage = jest.spyOn(preview.contentWindow!, 'postMessage').mockImplementation(() => {});
    preview.scrollIntoView = jest.fn();

    await user.click(view);

    expect(preview.scrollIntoView).toHaveBeenCalled();
    expect(postMessage).toHaveBeenCalledWith(
      { type: 'invitae:show-section', anchor: 'section-gallery-0' },
      expect.any(String),
    );
  });

  it('disables "Ver" for a hidden section, which the preview does not render', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Mostrar sección Galería' }));

    expect(screen.getByRole('button', { name: 'Ver Galería en la vista previa' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Ver Portada en la vista previa' })).toBeEnabled();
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

  it('previews unsaved edits as they are made', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Editar contenido de Portada' }));
    const preview = screen.getByTitle('Vista previa de la invitación') as HTMLIFrameElement;
    const postMessage = jest.spyOn(preview.contentWindow!, 'postMessage').mockImplementation(() => {});
    const subtitle = screen.getByLabelText('Subtítulo');
    await user.clear(subtitle);
    await user.type(subtitle, 'Nos vamos a casar');

    const [message] = postMessage.mock.calls.at(-1)!;
    expect(message).toEqual({ type: 'invitae:preview-draft', invitation: expect.any(Object) });
    const hero = (message as { invitation: Invitation }).invitation.sections.find((s) => s.type === 'hero');
    expect(hero?.data.subtitle).toBe('Nos vamos a casar');
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('sends the current draft once the preview reports it loaded', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Mostrar sección Galería' }));
    const preview = screen.getByTitle('Vista previa de la invitación') as HTMLIFrameElement;
    const postMessage = jest.spyOn(preview.contentWindow!, 'postMessage').mockImplementation(() => {});

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', { data: { type: 'invitae:preview-ready' }, source: preview.contentWindow }),
      );
    });

    expect(postMessage).toHaveBeenCalledWith(
      {
        type: 'invitae:preview-draft',
        invitation: expect.objectContaining({
          sections: expect.arrayContaining([expect.objectContaining({ type: 'gallery', enabled: false })]),
        }),
      },
      expect.any(String),
    );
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

  it('drags a whole row and shows an animated slot where it will land', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findAllByRole('checkbox', { name: /^Mostrar sección/ });
    const row = (name: string) => screen.getByText(name).closest('[draggable="true"]')!;
    const dataTransfer = { setData: jest.fn(), setDragImage: jest.fn(), effectAllowed: '', dropEffect: '' };

    fireEvent.dragStart(row('Galería'), { dataTransfer });
    fireEvent.dragOver(row('Portada'), { dataTransfer });

    const slot = screen.getByTestId('drop-slot');
    expect(slot).toHaveClass('animate-drop-slot');
    expect(slot.nextElementSibling).toHaveTextContent('Portada');

    fireEvent.drop(slot, { dataTransfer });
    fireEvent.dragEnd(row('Galería'), { dataTransfer });
    expect(screen.queryByTestId('drop-slot')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect(mockSave.mock.calls[0][1].sections.map((s) => [s.type, s.order])).toEqual([
      ['gallery', 1],
      ['hero', 2],
    ]);
  });

  it('shows no slot when the row is dropped back on its own place', async () => {
    renderPage();

    await screen.findAllByRole('checkbox', { name: /^Mostrar sección/ });
    const gallery = screen.getByText('Galería').closest('[draggable="true"]')!;
    const dataTransfer = { setData: jest.fn(), setDragImage: jest.fn(), effectAllowed: '', dropEffect: '' };
    fireEvent.dragStart(gallery, { dataTransfer });
    fireEvent.dragOver(gallery, { dataTransfer });

    expect(screen.queryByTestId('drop-slot')).not.toBeInTheDocument();
  });

  it('cancels every unsaved change back to the saved invitation', async () => {
    const user = userEvent.setup();
    renderPage();

    const cancel = await screen.findByRole('button', { name: 'Cancelar' });
    expect(cancel).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: 'Mostrar sección Galería' }));
    await user.click(screen.getByRole('button', { name: 'Subir Galería' }));
    await user.click(screen.getByRole('button', { name: 'Editar contenido de Portada' }));
    const subtitle = screen.getByLabelText('Subtítulo');
    await user.clear(subtitle);
    await user.type(subtitle, 'Otro texto');
    expect(cancel).toBeEnabled();

    await user.click(cancel);

    const toggles = screen.getAllByRole('checkbox', { name: /^Mostrar sección/ });
    expect(toggles.map((t) => t.getAttribute('aria-label'))).toEqual([
      'Mostrar sección Portada',
      'Mostrar sección Galería',
    ]);
    expect(toggles.every((t) => (t as HTMLInputElement).checked)).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Editar contenido de Portada' }));
    expect(screen.getByLabelText('Subtítulo')).toHaveValue('Nos casamos');
    expect(cancel).toBeDisabled();
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('resets the draft to the original invitation and warns before saving it', async () => {
    const original = invitationFor(wedding);
    original.theme = { ...original.theme, accent: '#123456' };
    original.sections = [
      { type: 'hero', enabled: true, order: 1, data: { subtitle: 'Texto original' } },
      { type: 'gallery', enabled: false, order: 2, data: { title: 'Galería' } },
    ];
    mockGetOriginal.mockResolvedValue(original);
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Subir Galería' }));
    await user.click(screen.getByRole('button', { name: 'Reiniciar' }));

    await waitFor(() =>
      expect(
        screen.getAllByRole('checkbox', { name: /^Mostrar sección/ }).map((t) => t.getAttribute('aria-label')),
      ).toEqual(['Mostrar sección Portada', 'Mostrar sección Galería']),
    );
    expect(mockGetOriginal).toHaveBeenCalledWith(wedding.id);
    expect(screen.getByRole('checkbox', { name: 'Mostrar sección Galería' })).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    const dialog = screen.getByRole('dialog', { name: '¿Restaurar el diseño por defecto?' });
    expect(dialog).toHaveTextContent(
      'La invitación regresará al diseño por defecto de la plantilla y se perderán los cambios que hayas hecho.',
    );
    expect(mockSave).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockSave).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await user.click(screen.getByRole('button', { name: 'Restaurar y guardar' }));

    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    const saved = mockSave.mock.calls[0][1];
    expect(saved.theme.accent).toBe('#123456');
    expect(saved.sections).toEqual(original.sections);
  });

  it('stops warning once the reset is cancelled', async () => {
    mockGetOriginal.mockResolvedValue(invitationFor(wedding));
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Subir Galería' }));
    await user.click(screen.getByRole('button', { name: 'Reiniciar' }));
    await waitFor(() => expect(mockGetOriginal).toHaveBeenCalled());
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.click(screen.getByRole('button', { name: 'Subir Galería' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
  });

  it('shows "Cambios guardados." on success and hides it after 3 seconds', async () => {
    jest.useFakeTimers();
    try {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      renderPage();

      await user.click(await screen.findByRole('button', { name: 'Guardar cambios' }));
      expect(await screen.findByText('Cambios guardados.')).toBeInTheDocument();

      act(() => jest.advanceTimersByTime(2900));
      expect(screen.getByText('Cambios guardados.')).toBeInTheDocument();

      act(() => jest.advanceTimersByTime(100));
      expect(screen.queryByText('Cambios guardados.')).not.toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  it('disables Reiniciar while the design is in its default state', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findAllByRole('checkbox', { name: /^Mostrar sección/ });
    const reset = await screen.findByRole('button', { name: 'Reiniciar' });
    await waitFor(() => expect(mockGetOriginal).toHaveBeenCalledWith(wedding.id));
    expect(reset).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Subir Galería' }));
    expect(reset).toBeEnabled();

    await user.click(reset);
    await waitFor(() => expect(reset).toBeDisabled());
  });

  it('treats the same content with a different key order as the default state', async () => {
    const original = invitationFor(wedding);
    mockGetOriginal.mockResolvedValue({
      sections: original.sections.map(({ data, order, enabled, type }) => ({ data, order, enabled, type })),
      settings: original.settings,
      assets: original.assets,
      theme: original.theme,
      metadata: original.metadata,
    });
    renderPage();

    await screen.findAllByRole('checkbox', { name: /^Mostrar sección/ });
    await waitFor(() => expect(mockGetOriginal).toHaveBeenCalled());
    expect(await screen.findByRole('button', { name: 'Reiniciar' })).toBeDisabled();
  });

  it('disables Reiniciar when the event has no original invitation', async () => {
    mockGetOriginal.mockRejectedValue(Object.assign(new Error('not found'), { status: 404 }));
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Subir Galería' }));
    await waitFor(() => expect(mockGetOriginal).toHaveBeenCalled());
    const reset = screen.getByRole('button', { name: 'Reiniciar' });
    expect(reset).toBeDisabled();
    expect(reset).toHaveAttribute('title', 'Esta invitación no tiene una versión original guardada');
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
    expect(screen.getByRole('button', { name: 'Crear mi invitación' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
  });

  describe('create-invitation wizard', () => {
    const notFound = () => Object.assign(new Error('not found'), { status: 404 });

    // Only the wedding, so an event selected by an earlier test cannot leak in.
    beforeEach(() => mockFindAll.mockResolvedValue([wedding]));

    it('walks the five steps and publishes the built invitation, then opens the editor', async () => {
      let published: Invitation | null = null;
      mockGet.mockImplementation(async () => {
        if (!published) throw notFound();
        return published;
      });
      mockSave.mockImplementation(async (_id, invitation) => {
        published = invitation;
        return invitation;
      });
      renderPage();

      await userEvent.click(await screen.findByRole('button', { name: 'Crear mi invitación' }));
      expect(screen.getByRole('heading', { name: 'Contacto' })).toBeInTheDocument();

      // Step 1 requires a WhatsApp number.
      await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
      expect(screen.getByRole('alert')).toHaveTextContent(/número de WhatsApp/);
      await userEvent.type(screen.getByLabelText('WhatsApp para confirmaciones'), '+52 1 55 1234 5678');
      await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

      // Step 2
      expect(screen.getByRole('heading', { name: 'Ceremonia y recepción' })).toBeInTheDocument();
      await userEvent.type(screen.getByLabelText('Lugar'), 'Parroquia San Juan');
      await userEvent.type(screen.getByLabelText('Salón'), 'Hacienda El Roble');
      await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

      // Step 3
      expect(screen.getByRole('heading', { name: 'Secciones' })).toBeInTheDocument();
      await userEvent.click(screen.getByLabelText('Galería'));
      await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

      // Step 4
      expect(screen.getByRole('heading', { name: 'Estilo' })).toBeInTheDocument();
      await userEvent.click(screen.getByText('Verde salvia'));
      await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

      // Step 5
      expect(screen.getByRole('heading', { name: 'Revisar y publicar' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Publicar invitación' }));

      await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
      const [eventId, sent] = mockSave.mock.calls[0];
      expect(eventId).toBe(wedding.id);
      expect(sent.metadata).toMatchObject({ slug: wedding.slug, eventType: 'wedding' });
      expect(sent.settings.whatsappNumber).toBe('5215512345678');
      expect(sent.theme.accent).toBe('#7d9471');
      const data = (type: string) => sent.sections.find((x) => x.type === type);
      expect(data('ceremony')?.data.place).toBe('Parroquia San Juan');
      expect(data('reception')?.data.venue).toBe('Hacienda El Roble');
      expect(data('rsvp')?.data.whatsappNumber).toBe('5215512345678');
      expect(data('gallery')?.enabled).toBe(true);

      // Published: the regular editor takes over.
      expect(await screen.findByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();
    });

    it('sends the draft to the preview before anything is published', async () => {
      mockGet.mockRejectedValue(notFound());
      renderPage();

      const iframe = (await screen.findByTitle('Vista previa de la invitación')) as HTMLIFrameElement;
      const postMessage = jest.fn();
      Object.defineProperty(iframe, 'contentWindow', { value: { postMessage }, configurable: true });

      await userEvent.click(await screen.findByRole('button', { name: 'Crear mi invitación' }));

      await waitFor(() =>
        expect(postMessage).toHaveBeenCalledWith(
          expect.objectContaining({
            invitation: expect.objectContaining({ metadata: expect.objectContaining({ slug: wedding.slug }) }),
          }),
          expect.any(String),
        ),
      );
      expect(mockSave).not.toHaveBeenCalled();
    });

    it('offers no wizard for an event type without a design', async () => {
      mockFindAll.mockResolvedValue([{ ...wedding, eventType: 'birthday' }]);
      mockGet.mockRejectedValue(notFound());
      renderPage();

      expect(
        await screen.findByText(/este tipo de evento todavía no tiene un diseño disponible/),
      ).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Crear mi invitación' })).not.toBeInTheDocument();
    });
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
