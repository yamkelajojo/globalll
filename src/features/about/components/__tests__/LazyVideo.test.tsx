import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LazyVideo, toEmbedUrl } from '../LazyVideo';

const youtube = {
  id: 'med_humanities' as const,
  title: 'How Culture Shapes Everyday Economics',
  description: 'Kinship and language decide who gets to build wealth.',
  thumbnailUrl: '/media/humanities.svg',
  videoUrl: 'https://www.youtube.com/watch?v=3P2m6Fk8Y1c',
  category: 'humanities' as const,
  durationSeconds: 742,
};

describe('toEmbedUrl', () => {
  it('converts a YouTube watch URL into a privacy-friendly embed', () => {
    expect(toEmbedUrl('https://www.youtube.com/watch?v=3P2m6Fk8Y1c')).toBe(
      'https://www.youtube-nocookie.com/embed/3P2m6Fk8Y1c',
    );
  });

  it('converts a short YouTube URL', () => {
    expect(toEmbedUrl('https://youtu.be/3P2m6Fk8Y1c')).toBe(
      'https://www.youtube-nocookie.com/embed/3P2m6Fk8Y1c',
    );
  });

  it('converts a Vimeo URL', () => {
    expect(toEmbedUrl('https://vimeo.com/76979871')).toBe(
      'https://player.vimeo.com/video/76979871',
    );
  });

  it('rejects unsupported hosts', () => {
    expect(toEmbedUrl('https://example.com/watch?v=1')).toBeNull();
  });
});

describe('LazyVideo', () => {
  it('loads no iframe until the member asks for it', () => {
    const { container } = render(<LazyVideo media={youtube} />);
    expect(container.querySelector('iframe')).toBeNull();
    expect(screen.getByRole('button', { name: /play/i })).toBeInTheDocument();
  });

  it('shows the title, description and duration before loading', () => {
    render(<LazyVideo media={youtube} />);
    expect(screen.getByRole('heading', { name: youtube.title })).toBeInTheDocument();
    expect(screen.getByText(youtube.description)).toBeInTheDocument();
    expect(screen.getByText('12:22')).toBeInTheDocument();
  });

  it('mounts the iframe on click with an accessible title and no autoplay', async () => {
    const user = userEvent.setup();
    const { container } = render(<LazyVideo media={youtube} />);
    await user.click(screen.getByRole('button', { name: /play/i }));
    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('title')).toBe(youtube.title);
    expect(iframe?.getAttribute('src')).toContain('youtube-nocookie.com/embed/3P2m6Fk8Y1c');
    expect(iframe?.getAttribute('src')).not.toContain('autoplay=1');
    expect(iframe).toHaveAttribute('loading', 'lazy');
    expect(iframe).toHaveAttribute('allowfullscreen');
  });

  it('reserves a 16:9 box to avoid layout shift', () => {
    const { container } = render(<LazyVideo media={youtube} />);
    const frame = container.querySelector('[data-video-frame]');
    expect(frame?.className).toContain('aspect-video');
  });

  it('announces unsupported hosts instead of failing silently', async () => {
    const user = userEvent.setup();
    render(<LazyVideo media={{ ...youtube, videoUrl: 'https://example.com/watch?v=1' }} />);
    await user.click(screen.getByRole('button', { name: /play/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/cannot be embedded/i);
  });

  it('cross-fades the player in without moving the reserved box', async () => {
    const user = userEvent.setup();
    const { container } = render(<LazyVideo media={youtube} />);
    const frame = container.querySelector('[data-video-frame]');
    expect(frame).toHaveAttribute('data-video-state', 'poster');

    await user.click(screen.getByRole('button', { name: /play/i }));

    expect(frame).toHaveAttribute('data-video-state', 'playing');
    const player = container.querySelector('[data-media-enter]');
    expect(player).not.toBeNull();
    expect(player).toHaveAttribute('data-motion', 'motion');
    expect(frame?.className).toContain('aspect-video');
  });

  it('skips the cross-fade when reduced motion is requested', async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: (query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });

    const user = userEvent.setup();
    const { container } = render(<LazyVideo media={youtube} />);
    await user.click(screen.getByRole('button', { name: /play/i }));
    expect(container.querySelector('[data-media-enter]')).toHaveAttribute('data-motion', 'reduced');
  });

  it('loads on keyboard activation', async () => {
    const user = userEvent.setup();
    const { container } = render(<LazyVideo media={youtube} />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(container.querySelector('iframe')).not.toBeNull();
  });
});
