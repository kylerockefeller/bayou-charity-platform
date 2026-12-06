'use client';

import { useEffect, useState } from 'react';

// Starts false so the crop controls are absent until the server says admin.
export function useCanCrop(): boolean {
  const [canCrop, setCanCrop] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/can-crop', { credentials: 'same-origin', cache: 'no-store' })
      .then((response) => response.json())
      .then((body: { canCrop?: unknown }) => {
        if (!cancelled) setCanCrop(body.canCrop === true);
      })
      .catch(() => {
        if (!cancelled) setCanCrop(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return canCrop;
}
