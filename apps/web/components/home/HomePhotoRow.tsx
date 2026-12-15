'use client';

import { useCallback } from 'react';
import { homePhotosNewestFirst } from '@/lib/home/photo-row';

const serif = { fontFamily: "'Lora', serif" } as const;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function formatDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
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

export default function HomePhotoRow() {
  const photos = homePhotosNewestFirst();
  const onKeyDown = useCallback(scrollRow, []);
  if (photos.length === 0) return null;

  return (
    <div className="mt-8" data-home-photo-row="">
      <h3
        id="home-photo-row-heading"
        className="text-xs uppercase tracking-[0.25em] text-amber"
        style={serif}
      >
        Photos
      </h3>
      <p id="home-photo-row-hint" className="sr-only">
        Newest first. Scroll sideways to see each photo. Arrow keys work when this row is focused.
      </p>
      <ul
        aria-labelledby="home-photo-row-heading"
        aria-describedby="home-photo-row-hint"
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-px-1 pb-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber"
      >
        {photos.map((photo) => (
          <li key={photo.src} className="w-[17.5rem] max-w-[82%] shrink-0 snap-start">
            <figure>
              <img
                src={photo.src}
                alt={photo.alt}
                width={1200}
                height={900}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
              <figcaption className="mt-2 text-sm text-text-mid dark:text-cream/70" style={serif}>
                {photo.caption ? <span className="block">{photo.caption}</span> : null}
                <time dateTime={photo.date} className="block text-xs uppercase tracking-[0.14em] text-gold">
                  {formatDate(photo.date)}
                </time>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </div>
  );
}
