import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SheetSpring } from '../SheetSpring';

const Harness = ({ onAfterClose }: { onAfterClose?: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Add funds
      </button>
      <SheetSpring open={open} onOpenChange={setOpen} title="Add funds" onAfterClose={onAfterClose}>
        <p>Body</p>
      </SheetSpring>
    </>
  );
};

describe('SheetSpring', () => {
  it('stays closed until triggered', () => {
    render(<Harness />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens with an accessible name', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Add funds' }));
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Add funds');
  });

  it('marks the opening state on the panel for the spring', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Add funds' }));
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(dialog).toHaveAttribute('data-motion', expect.stringMatching(/motion|reduced/));
    });
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Add funds' }));
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('calls onAfterClose once dismissed', async () => {
    const user = userEvent.setup();
    const onAfterClose = vi.fn();
    render(<Harness onAfterClose={onAfterClose} />);
    await user.click(screen.getByRole('button', { name: 'Add funds' }));
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(onAfterClose).toHaveBeenCalled();
    });
  });

  it('renders a close control', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Add funds' }));
    expect(await screen.findByRole('button', { name: 'Close' })).toBeInTheDocument();
  });
});
