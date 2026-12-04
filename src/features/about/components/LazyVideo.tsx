import { Play } from '@/components/ui/icons';
import { useState } from 'react';
import type { MediaContent } from '@/db/schema';
import { Badge } from '@/components/ui/badge';
import { motion } from '@/design/motion';
import { useReducedMotion } from '@/motion/useReducedMotion';

const YOUTUBE_PATTERNS = [/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/, /youtube\.com\/embed\/([\w-]{6,})/];
const VIMEO_PATTERN = /vimeo\.com\/(?:video\/)?(\d+)/;

export const toEmbedUrl = (url: string): string | null => {
  for (const pattern of YOUTUBE_PATTERNS) {
    const match = pattern.exec(url);
    if (match?.[1] !== undefined) {
      return `https://www.youtube-nocookie.com/embed/${match[1]}`;
    }
  }
  const vimeo = VIMEO_PATTERN.exec(url);
  if (vimeo?.[1] !== undefined) {
    return `https://player.vimeo.com/video/${vimeo[1]}`;
  }
  return null;
};

export const formatDuration = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
};

const categoryLabels: Readonly<Record<MediaContent['category'], string>> = {
  humanities: 'Humanities',
  finance: 'Finance',
  global: 'Global',
  impact: 'Impact',
};

export interface LazyVideoProps {
  media: MediaContent;
}

export const LazyVideo = ({ media }: LazyVideoProps) => {
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();

  const activate = (): void => {
    const embedUrl = toEmbedUrl(media.videoUrl);
    if (embedUrl === null) {
      setError('This video cannot be embedded. Open it on the original host instead.');
      return;
    }
    setError(null);
    setSrc(embedUrl);
  };

  return (
    <article className="flex flex-col gap-3">
      <div
        data-video-frame=""
        data-video-state={src === null ? 'poster' : 'playing'}
        className="relative aspect-video w-full overflow-hidden rounded-[var(--r-card)] border border-[var(--color-hairline)] bg-[var(--color-surface-sunken)]"
      >
        {src === null ? (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,var(--color-surface),transparent_60%),radial-gradient(circle_at_80%_90%,var(--color-accent-soft),transparent_55%)]"
            />
            <div className="relative flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <button
                type="button"
                onClick={activate}
                className="inline-flex items-center gap-2 rounded-[var(--r-pill)] bg-[var(--color-surface)] px-5 py-3 text-sm font-medium text-[var(--color-text-primary)] shadow-[var(--shadow-card)]"
              >
                <span className="grid size-7 place-items-center rounded-[var(--r-pill)] bg-[var(--color-accent)] text-[var(--color-text-inverse)]">
                  <Play aria-hidden="true" className="size-3.5 translate-x-px" weight="fill" />
                </span>
                Play “{media.title}”
              </button>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Loads from {media.videoUrl.includes('vimeo') ? 'Vimeo' : 'YouTube'} only after you press play.
              </p>
            </div>
          </>
        ) : (
          <div
            data-media-enter=""
            data-motion={reducedMotion ? 'reduced' : 'motion'}
            className="motion-media-enter absolute inset-0"
            style={{
              ['--media-duration' as string]: `${motion.enter.durationMs}ms`,
              ['--media-easing' as string]: motion.enter.easing,
            }}
          >
            <iframe
              src={src}
              title={media.title}
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="size-full border-0"
            />
          </div>
        )}
      </div>

      {error !== null ? (
        <p role="alert" className="text-xs text-[var(--color-error)]">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Badge>{categoryLabels[media.category]}</Badge>
        <Badge>{formatDuration(media.durationSeconds)}</Badge>
      </div>
      <h3 className="font-display text-lg font-semibold">{media.title}</h3>
      <p className="text-sm text-[var(--color-text-secondary)]">{media.description}</p>
    </article>
  );
};
