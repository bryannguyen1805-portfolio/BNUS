'use client';

import React, { useEffect, useState } from 'react';
import { getBrowserSupabaseClient } from '@bnus/api';

export interface DriveAwareImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

/**
 * Automatically refreshes the Drive auth cookie (`bnus_sb_at`) and retries once
 * if an image fails to load due to an expired JWT cookie on cold PWA resume.
 */
export function DriveAwareImage({ src, alt, onError, ...props }: DriveAwareImageProps) {
  const [retryCount, setRetryCount] = useState(0);
  const [resolvedSrc, setResolvedSrc] = useState(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setResolvedSrc(src);
    setRetryCount(0);
    setFailed(false);
  }, [src]);

  async function handleImageError(e: React.SyntheticEvent<HTMLImageElement>) {
    if (retryCount < 2 && resolvedSrc.includes('/api/drive/image/')) {
      const nextRetry = retryCount + 1;
      setRetryCount(nextRetry);
      try {
        const client = getBrowserSupabaseClient();
        const { data } = (await client?.auth.getSession()) ?? { data: { session: null } };
        const token = data.session?.access_token;
        const url = new URL(resolvedSrc, window.location.origin);
        const spaceId = url.searchParams.get('spaceId') || '';
        if (token && spaceId) {
          await fetch(`/api/drive/status?spaceId=${encodeURIComponent(spaceId)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
        }
        url.searchParams.set('r', String(Date.now()));
        setResolvedSrc(url.pathname + url.search);
        return;
      } catch {
        // fall through to user onError
      }
    }
    setFailed(true);
    onError?.(e);
  }

  if (failed) return null;

  return <img {...props} src={resolvedSrc} alt={alt} onError={(e) => void handleImageError(e)} />;
}
