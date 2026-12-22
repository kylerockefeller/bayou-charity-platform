'use client';

import { useCallback } from 'react';
import { PUBLIC_STRIP, type PublicStripVideo } from '@/lib/youtube/public-strip';

const serif = { fontFamily: "'Lora', serif" } as const;
const display = { fontFamily: "'Playfair Display', serif" } as const;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function formatPublished(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return '';
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return '';
  return `${month} ${Number(match[3])}, ${match[1]}`;
}

function scrollRow(event: React.KeyboardEvent<HTMLUListElement>) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  const row = event.currentTarget;
  if (row.scrollWidth <= row.clientWidth) return;
  event.preventDefault();
  const direction = event.key === 'ArrowRight' ? 1 : -1;
  row.scrollBy({ left: direction * Math.max(Math.round(row.clientWidth * 0.8), 160), behavior: 'smooth' });
}

function StripCard({ video }: { video: PublicStripVideo }) {
  const published = formatPublished(video.publishedAt);
  return (
    <li className="w-[17.5rem] max-w-[82%] shrink-0 snap-start">
      <a
        href={video.url}
        target="_blank"
        rel="noopener noreferrer"
        data-video-id={video.id}
        className="group block overflow-hidden rounded-2xl ring-1 ring-green-water/20 transition-shadow hover:ring-amber/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
      >
        <span className="relative block aspect-video bg-green-deep">
          <img
            src={video.thumbnailUrl}
            alt=""
            width={480}
            height={360}
            loading="lazy"
            decoding="async"
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full object-cover"
          />
        </span>
        <span className="block px-3 py-3">
          <span className="line-clamp-2 text-sm text-green-deep dark:text-cream" style={display}>
            {video.title}
          </span>
          <span className="sr-only"> (opens in a new tab)</span>
          {published ? (
            <time
              dateTime={video.publishedAt}
              className="mt-1 block text-xs uppercase tracking-[0.14em] text-gold"
              style={serif}
            >
              {published}
            </time>
          ) : null}
        </span>
      </a>
    </li>
  );
}

export default function YouTubeStrip() {
  const onKeyDown = useCallback(scrollRow, []);
  if (PUBLIC_STRIP.length === 0) return null;

  return (
    <div className="mt-8" data-youtube-strip="">
      <h3
        id="youtube-strip-heading"
        className="text-xs uppercase tracking-[0.25em] text-amber"
        style={serif}
      >
        Recent on YouTube
      </h3>
      <p id="youtube-strip-hint" className="sr-only">
        Three most recent public videos, newest first. Each link opens on YouTube. Arrow keys scroll this row when it is focused.
      </p>
      <ul
        aria-labelledby="youtube-strip-heading"
        aria-describedby="youtube-strip-hint"
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-px-1 pb-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber"
      >
        {PUBLIC_STRIP.map((video) => (
          <StripCard key={video.id} video={video} />
        ))}
      </ul>
    </div>
  );
}
