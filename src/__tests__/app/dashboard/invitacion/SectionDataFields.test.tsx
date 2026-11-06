/**
 * Section content editor — every field gets a Spanish label and a form control
 * that matches its shape (text, select, checkbox, color, lists, groups); no
 * raw JSON is ever shown.
 */

import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SectionDataFields from '@/app/dashboard/invitacion/SectionDataFields';

let latest: Record<string, unknown> = {};

function Harness({ type, initial }: { type: string; initial: Record<string, unknown> }) {
  const [data, setData] = useState(initial);
  return (
    <SectionDataFields
      sectionType={type}
      data={data}
      onChange={(next) => {
        latest = next;
        setData(next);
      }}
    />
  );
}

function renderFields(type: string, initial: Record<string, unknown>) {
  latest = initial;
  return render(<Harness type={type} initial={initial} />);
}

describe('SectionDataFields', () => {
  it('labels fields in Spanish and keeps event-derived ones read-only', () => {
    renderFields('hero', { celebrantNames: 'Susan & Nacho', subtitle: 'Nos casamos' });

    expect(screen.getByLabelText('Subtítulo')).toHaveValue('Nos casamos');
    expect(screen.getByLabelText('Nombres de los festejados')).toHaveAttribute('readonly');
  });

  it('edits nested objects as labelled groups of fields', async () => {
    const user = userEvent.setup();
    renderFields('parents', { bride: { mother: 'María', father: 'Roberto' } });

    const bride = screen.getByRole('group', { name: 'Novia' });
    const mother = within(bride).getByLabelText('Madre');
    await user.clear(mother);
    await user.type(mother, 'Elena');

    expect(latest).toEqual({ bride: { mother: 'Elena', father: 'Roberto' } });
  });

  it('edits, adds and removes items of a list of objects', async () => {
    const user = userEvent.setup();
    renderFields('godparents', {
      godparents: [
        { category: 'Ceremonia', names: 'Luis & Patricia' },
        { category: 'Anillos', names: 'Jorge & Ana' },
      ],
    });

    const first = screen.getByRole('group', { name: 'Padrinos 1' });
    const names = within(first).getByLabelText('Nombres');
    await user.clear(names);
    await user.type(names, 'Luis Méndez');
    await user.click(screen.getByRole('button', { name: 'Eliminar padrinos 2' }));
    await user.click(screen.getByRole('button', { name: 'Agregar padrinos' }));

    expect(latest).toEqual({
      godparents: [
        { category: 'Ceremonia', names: 'Luis Méndez' },
        { category: '', names: '' },
      ],
    });
  });

  it('adds an item with the known shape to a list that starts empty', async () => {
    const user = userEvent.setup();
    renderFields('giftregistry', { stores: [] });

    await user.click(screen.getByRole('button', { name: 'Agregar tienda' }));

    expect(latest).toEqual({ stores: [{ name: '', detail: '', url: '' }] });
    expect(screen.getByRole('group', { name: 'Tienda 1' })).toBeInTheDocument();
  });

  it('edits a list of plain texts with one input per item', async () => {
    const user = userEvent.setup();
    renderFields('dresscode', { restrictions: ['Evitar blanco'] });

    await user.click(screen.getByRole('button', { name: 'Agregar restricción' }));
    await user.type(screen.getByLabelText('Restricción 2'), 'Sin tenis');

    expect(latest).toEqual({ restrictions: ['Evitar blanco', 'Sin tenis'] });
  });

  it('uses a color picker for hex colors', () => {
    renderFields('dresscode', { colors: [{ name: 'Negro', hex: '#1c1c1c' }] });

    const color = within(screen.getByRole('group', { name: 'Color 1' })).getByLabelText('Color');
    expect(color).toHaveAttribute('type', 'color');
    expect(color).toHaveValue('#1c1c1c');
  });

  it('uses selects for the social network and the hotel stars', async () => {
    const user = userEvent.setup();
    renderFields('footer', {
      socialLinks: [{ platform: 'Instagram', url: '#' }],
    });

    await user.selectOptions(screen.getByLabelText('Red social'), 'TikTok');
    expect(latest).toEqual({ socialLinks: [{ platform: 'TikTok', url: '#' }] });
  });

  it('stores the hotel stars chosen in the select as a number', async () => {
    const user = userEvent.setup();
    renderFields('accommodation', { hotels: [{ name: 'Camino Real', stars: 5 }] });

    await user.selectOptions(screen.getByLabelText('Estrellas'), '4');
    expect(latest).toEqual({ hotels: [{ name: 'Camino Real', stars: 4 }] });
  });

  it('uses a checkbox for nested yes/no fields', async () => {
    const user = userEvent.setup();
    renderFields('transportation', { shuttleInfo: { enabled: true, note: 'Cupo limitado' } });

    await user.click(screen.getByRole('checkbox', { name: 'Activo' }));
    expect(latest).toEqual({ shuttleInfo: { enabled: false, note: 'Cupo limitado' } });
  });

  it('never falls back to a raw JSON editor', () => {
    renderFields('story', {
      timelineItems: [{ year: '2019', title: 'Primer encuentro', text: 'Hola' }],
      labels: { days: 'Días' },
    });

    expect(screen.queryByText(/JSON/)).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue(/[{[]/)).not.toBeInTheDocument();
  });
});
