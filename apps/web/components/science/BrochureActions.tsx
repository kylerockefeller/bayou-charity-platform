'use client';

import { useState } from 'react';

const BROCHURE_PATH = '/brochures/myrtle-grove-tide-weather-station-brochure.pdf';
const BROCHURE_FILENAME = 'myrtle-grove-tide-weather-station-brochure.pdf';

export function BrochureActions() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  async function shareBrochure() {
    const url = `${window.location.origin}${BROCHURE_PATH}`;
    const shareData = {
      title: 'Myrtle Grove Tide & Weather Station brochure',
      text: 'Bayou Charity two-stage build roadmap for the Myrtle Grove Tide & Weather Station at Camp Innisfree.',
      url,
    };

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        setStatus('idle');
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <a
        href={BROCHURE_PATH}
        download={BROCHURE_FILENAME}
        className="inline-flex items-center justify-center font-serif font-semibold text-green-deep bg-amber rounded-full px-6 py-3 hover:bg-[#d4802e] transition-colors"
      >
        Download the brochure
      </a>
      <button
        type="button"
        onClick={shareBrochure}
        className="inline-flex items-center justify-center font-serif font-semibold text-amber border border-amber rounded-full px-6 py-3 hover:bg-amber hover:text-green-deep transition-colors"
      >
        {status === 'copied' ? 'Brochure link copied' : 'Share the brochure'}
      </button>
      {status === 'error' ? (
        <p className="font-serif text-sm text-text-mid dark:text-cream/70 self-center" role="status">
          Copy this link: {BROCHURE_PATH}
        </p>
      ) : null}
    </div>
  );
}
