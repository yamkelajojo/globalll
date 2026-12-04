import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { AboutPage } from '../AboutPage';

const renderAbout = () =>
  render(
    <MemoryRouter>
      <AboutPage />
    </MemoryRouter>,
  );

describe('AboutPage', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('has a single h1 and a mission section', () => {
    renderAbout();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /our mission/i })).toBeInTheDocument();
  });

  it('renders exactly three lazy videos after loading', async () => {
    const { container } = renderAbout();
    expect(await screen.findByRole('heading', { name: /how culture shapes everyday economics/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(container.querySelectorAll('[data-video-frame]')).toHaveLength(3);
    });
  });

  it('still shows no iframe until a video is activated', async () => {
    const { container } = renderAbout();
    await screen.findByRole('heading', { name: /how community finance works/i });
    expect(container.querySelectorAll('iframe')).toHaveLength(0);
  });

  it('loads a single iframe when one video is played', async () => {
    const user = userEvent.setup();
    const { container } = renderAbout();
    const playButtons = await screen.findAllByRole('button', { name: /^Play/ });
    await user.click(playButtons[0] as HTMLElement);
    expect(container.querySelectorAll('iframe')).toHaveLength(1);
  });

  it('lists the organisation values', () => {
    renderAbout();
    const list = screen.getByRole('list', { name: /our values/i });
    expect(list.querySelectorAll('li').length).toBeGreaterThanOrEqual(4);
  });

  it('describes mock leadership with roles', () => {
    renderAbout();
    expect(screen.getByText('Nafula Wekesa')).toBeInTheDocument();
    expect(screen.getByText(/chief executive/i)).toBeInTheDocument();
  });

  it('shows regional reach statistics', async () => {
    renderAbout();
    expect(await screen.findByText('Sub-Saharan Africa')).toBeInTheDocument();
    expect(await screen.findByText('Southeast Asia')).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderAbout();
    await screen.findByRole('heading', { name: /global impact/i });
    expect(await axe(container)).toHaveNoViolations();
  });
});
