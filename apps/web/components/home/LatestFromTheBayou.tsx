'use client';

import { useEffect, useMemo, useReducer, useRef } from 'react';
import Link from 'next/link';
import {
  BAYOU_CHANNEL_URL,
  buildPlayerView,
  isAllowedChannelUrl,
  isAllowedThumbnailUrl,
  pauseCommand,
  reducePlayer,
  safePlaylist,
  shouldPausePlayback,
  type BayouVideo,
} from '@/lib/youtube/feed';

const serif = { fontFamily: "'Lora', serif" } as const;
const display = { fontFamily: "'Playfair Display', serif" } as const;
const handwritten = { fontFamily: "'Caveat', cursive" } as const;

function AlmanacPromo() {
  return (
    <aside
      aria-label="Almanac"
      className="my-8 rounded-2xl border border-amber/40 bg-amber/10 px-5 py-5 md:px-6"
    >
      <p className="text-sm text-gold" style={handwritten}>Almanac</p>
      <h3 className="mt-1 text-2xl text-green-deep dark:text-cream md:text-3xl" style={display}>
        Bayou Charity Fishing Almanac (beta)
      </h3>
      <p className="mt-2 text-base leading-relaxed text-text-dark dark:text-cream/85" style={serif}>
        We&apos;re building a community fishing almanac, made by our members, for our members.
      </p>
      <p className="mt-3 text-sm leading-relaxed md:text-base" style={serif}>
        <Link href="/almanac/ask" className="font-semibold text-amber hover:underline">
          Ask the Bayou Guide
        </Link>
        <span className="text-text-dark dark:text-cream/85">
          {' '}
          — public questions about coastal fishing and Bayou Charity. No sign-in.
        </span>
      </p>
    </aside>
  );
}

function ChannelLink() {
  if (!isAllowedChannelUrl(BAYOU_CHANNEL_URL)) return null;
  return (
    <a
      href={BAYOU_CHANNEL_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-amber hover:underline"
      style={serif}
    >
      @bayoucharity on YouTube
    </a>
  );
}

function VideoThumbnail({
  videoId,
  thumbnailUrl,
  loading = 'lazy',
}: {
  videoId: string;
  thumbnailUrl: string;
  loading?: 'eager' | 'lazy';
}) {
  if (!isAllowedThumbnailUrl(thumbnailUrl, videoId)) return null;
  return (
    <img
      src={thumbnailUrl}
      alt=""
      width={480}
      height={360}
      loading={loading}
      decoding="async"
      referrerPolicy="strict-origin-when-cross-origin"
      className="h-full w-full object-cover"
    />
  );
}

export default function LatestFromTheBayou({ videos }: { videos: BayouVideo[] | null }) {
  const playlist = useMemo(() => safePlaylist(videos ?? []), [videos]);
  const ids = useMemo(() => playlist.map((video) => video.id), [playlist]);
  const [state, dispatch] = useReducer(reducePlayer, { activeId: '', playing: false });
  const origin = typeof window === 'undefined' ? undefined : window.location.origin;
  const view = buildPlayerView(playlist, state, origin);
  const playerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !view.embedUrl) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry || !shouldPausePlayback(entry.isIntersecting)) return;
      const command = pauseCommand();
      iframeRef.current?.contentWindow?.postMessage(command.message, command.targetOrigin);
    }, { threshold: 0 });
    observer.observe(player);
    return () => observer.disconnect();
  }, [view.embedUrl]);

  const active = view.active;

  return (
    <section id="latest-from-the-bayou" className="py-20 md:py-28" aria-labelledby="latest-from-the-bayou-heading">
      <div className="mx-auto max-w-6xl px-6">
        <div className="glass-card p-6 md:p-10 lg:p-14">
          <span className="mb-3 block text-sm uppercase tracking-[0.3em] text-gold" style={handwritten}>
            @bayoucharity
          </span>
          <h2
            id="latest-from-the-bayou-heading"
            className="mb-8 text-3xl font-bold text-green-deep dark:text-cream md:text-5xl"
            style={display}
          >
            Latest from the bayou
          </h2>

          {active ? (
            <div>
              <div
                ref={playerRef}
                data-player={view.embedUrl ? 'embed' : 'facade'}
                data-video-id={active.id}
                aria-current="true"
                className="relative aspect-video w-full overflow-hidden rounded-2xl bg-green-deep shadow-2xl ring-2 ring-amber/80"
              >
                {view.embedUrl ? (
                  <iframe
                    ref={iframeRef}
                    key={active.id}
                    src={view.embedUrl}
                    title={active.title}
                    className="absolute inset-0 h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'play' })}
                    aria-label={`Play ${active.title}`}
                    className="group absolute inset-0"
                  >
                    <VideoThumbnail videoId={active.id} thumbnailUrl={active.thumbnailUrl} loading="eager" />
                    <span className="absolute inset-0 bg-green-deep/25 transition-colors group-hover:bg-green-deep/35" />
                    <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-amber shadow-[0_0_24px_rgba(232,146,58,0.45)] transition-transform group-hover:scale-105 md:h-20 md:w-20">
                      <svg viewBox="0 0 24 24" className="ml-1 h-8 w-8 fill-white" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </span>
                  </button>
                )}
              </div>

              <div className="mt-5">
                <p className="text-xs uppercase tracking-[0.25em] text-amber" style={serif}>Now playing</p>
                <h3
                  className="mt-2 text-2xl font-bold text-green-deep dark:text-cream md:text-3xl"
                  style={display}
                  aria-live="polite"
                >
                  {active.title}
                </h3>
                <p className="mt-3">
                  <ChannelLink />
                </p>
                <div className="mt-4 rounded-xl border border-dashed border-green-water/30 px-4 py-3">
                  <p className="text-sm text-gold" style={handwritten}>Caption</p>
                  <p
                    data-caption-slot="description"
                    aria-live="polite"
                    className="break-words text-text-mid dark:text-cream/70"
                    style={serif}
                  >
                    {view.caption}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-green-water/20 bg-white/40 px-6 py-10 text-center dark:bg-green-deep/40">
              <p className="text-lg text-text-dark dark:text-cream/80" style={serif}>
                Latest videos are temporarily unavailable.
              </p>
              <p className="mt-4">
                <ChannelLink />
              </p>
            </div>
          )}

          <AlmanacPromo />

          {view.thumbnails.length > 0 && (
            <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3" aria-label="Earlier uploads">
              {view.thumbnails.map((video) => (
                <li key={video.id}>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'swap', id: video.id, ids })}
                    aria-current={video.active ? 'true' : undefined}
                    aria-label={video.active ? `Playing ${video.title}` : `Show ${video.title}`}
                    data-video-id={video.id}
                    className={`w-full overflow-hidden rounded-2xl text-left transition-shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber ${
                      video.active ? 'ring-2 ring-amber' : 'ring-1 ring-green-water/20 hover:ring-amber/70'
                    }`}
                  >
                    <span className="relative block aspect-video bg-green-deep">
                      <VideoThumbnail videoId={video.id} thumbnailUrl={video.thumbnailUrl} />
                    </span>
                    <span className="block px-3 py-3">
                      {video.active && (
                        <span className="mb-1 block text-xs uppercase tracking-[0.2em] text-amber" style={serif}>
                          Playing
                        </span>
                      )}
                      <span className="line-clamp-2 text-sm text-green-deep dark:text-cream" style={display}>
                        {video.title}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
