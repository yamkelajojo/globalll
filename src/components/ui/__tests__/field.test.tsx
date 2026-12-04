import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TextField } from '../field';

describe('TextField', () => {
  it('associates the label with the input', () => {
    render(<TextField label="Email address" name="email" />);
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
  });

  it('links the error message and marks the field invalid', () => {
    render(<TextField label="Email address" name="email" error="Enter a valid email address." />);
    const input = screen.getByLabelText('Email address');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const describedBy = input.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(screen.getByText('Enter a valid email address.')).toHaveAttribute('id', describedBy);
  });

  it('announces help text through aria-describedby', () => {
    render(<TextField label="Amount" name="amount" hint="Up to 2 decimal places." />);
    const input = screen.getByLabelText('Amount');
    expect(screen.getByText('Up to 2 decimal places.')).toHaveAttribute(
      'id',
      input.getAttribute('aria-describedby'),
    );
  });

  it('toggles password visibility with an accessible button', async () => {
    const user = userEvent.setup();
    render(<TextField label="Password" name="password" type="password" defaultValue="demo1234" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('omits the toggle for non-password fields', () => {
    render(<TextField label="Full name" name="fullName" />);
    expect(screen.queryByRole('button', { name: /password/i })).not.toBeInTheDocument();
  });

  it('supports typing through a controlled value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TextField label="Recipient" name="recipient" value="" onChange={onChange} />);
    await user.type(screen.getByLabelText('Recipient'), 'a');
    expect(onChange).toHaveBeenCalled();
  });
});
