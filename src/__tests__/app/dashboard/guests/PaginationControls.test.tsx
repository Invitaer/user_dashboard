/**
 * T4.1 — PaginationControls test (TEST FIRST)
 * Scenarios: prev/next disabled states, page-size selector, total-driven page count
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PaginationControls from '@/app/dashboard/guests/PaginationControls';

describe('PaginationControls', () => {
  it('disables "prev" on the first page', () => {
    render(
      <PaginationControls
        page={1}
        limit={10}
        total={37}
        onPageChange={jest.fn()}
        onLimitChange={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /anterior/i })).toBeDisabled();
  });

  it('enables "prev" when not on the first page', () => {
    render(
      <PaginationControls
        page={2}
        limit={10}
        total={37}
        onPageChange={jest.fn()}
        onLimitChange={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /anterior/i })).toBeEnabled();
  });

  it('disables "next" on the last page', () => {
    render(
      <PaginationControls
        page={4}
        limit={10}
        total={37}
        onPageChange={jest.fn()}
        onLimitChange={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /siguiente/i })).toBeDisabled();
  });

  it('enables "next" when there are more matching guests', () => {
    render(
      <PaginationControls
        page={1}
        limit={10}
        total={37}
        onPageChange={jest.fn()}
        onLimitChange={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /siguiente/i })).toBeEnabled();
  });

  it('disables both prev and next when there are zero matching guests', () => {
    render(
      <PaginationControls
        page={1}
        limit={10}
        total={0}
        onPageChange={jest.fn()}
        onLimitChange={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /anterior/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /siguiente/i })).toBeDisabled();
  });

  it('calls onPageChange with page+1 when "next" is clicked', async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();
    render(
      <PaginationControls
        page={2}
        limit={10}
        total={37}
        onPageChange={onPageChange}
        onLimitChange={jest.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /siguiente/i }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('calls onPageChange with page-1 when "prev" is clicked', async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();
    render(
      <PaginationControls
        page={2}
        limit={10}
        total={37}
        onPageChange={onPageChange}
        onLimitChange={jest.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /anterior/i }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('shows the current range and total, e.g. "11-20 de 37"', () => {
    render(
      <PaginationControls
        page={2}
        limit={10}
        total={37}
        onPageChange={jest.fn()}
        onLimitChange={jest.fn()}
      />,
    );

    expect(screen.getByText(/11.*20.*37/)).toBeInTheDocument();
  });

  it('clamps the displayed range end to total on the last (partial) page', () => {
    render(
      <PaginationControls
        page={4}
        limit={10}
        total={37}
        onPageChange={jest.fn()}
        onLimitChange={jest.fn()}
      />,
    );

    expect(screen.getByText(/31.*37.*37/)).toBeInTheDocument();
  });

  it('renders a page-size selector with 10/25/50 options and calls onLimitChange on change', async () => {
    const user = userEvent.setup();
    const onLimitChange = jest.fn();
    render(
      <PaginationControls
        page={1}
        limit={10}
        total={37}
        onPageChange={jest.fn()}
        onLimitChange={onLimitChange}
      />,
    );

    const select = screen.getByLabelText(/por página/i);
    await user.selectOptions(select, '25');

    expect(onLimitChange).toHaveBeenCalledWith(25);
  });
});
