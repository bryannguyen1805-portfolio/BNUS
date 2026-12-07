import { getBrowserSupabaseClient, isSupabaseConfigured } from '@bnus/api';

export interface DriveConnectionStatus {
  configured: boolean;
  connected: boolean;
  folderId: string | null;
  folderName: string;
  connectedEmail: string | null;
}

async function getAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const client = getBrowserSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function fetchDriveStatus(spaceId: string | null): Promise<DriveConnectionStatus> {
  if (!spaceId || !isSupabaseConfigured()) {
    return {
      configured: false,
      connected: false,
      folderId: null,
      folderName: 'BNUS Memories',
      connectedEmail: null,
    };
  }
  const token = await getAccessToken();
  if (!token) {
    return {
      configured: false,
      connected: false,
      folderId: null,
      folderName: 'BNUS Memories',
      connectedEmail: null,
    };
  }
  const res = await fetch(`/api/drive/status?spaceId=${encodeURIComponent(spaceId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    return {
      configured: false,
      connected: false,
      folderId: null,
      folderName: 'BNUS Memories',
      connectedEmail: null,
    };
  }
  return (await res.json()) as DriveConnectionStatus;
}

export async function finalizeDriveConnection(payload: string): Promise<{ ok: boolean; error?: string }> {
  const token = await getAccessToken();
  if (!token) return { ok: false, error: 'unauthorized' };
  const res = await fetch('/api/drive/finalize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ payload }),
  });
  const json = (await res.json()) as { ok?: boolean; error?: string };
  return { ok: Boolean(res.ok && json.ok), error: json.error };
}

export async function disconnectDrive(spaceId: string): Promise<boolean> {
  const token = await getAccessToken();
  if (!token) return false;
  const res = await fetch('/api/drive/disconnect', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ spaceId }),
  });
  return res.ok;
}

export async function startDriveConnectRedirect(spaceId: string, partnerEmail?: string): Promise<void> {
  const token = await getAccessToken();
  if (!token || typeof window === 'undefined') return;
  const qs = new URLSearchParams({
    spaceId,
    token,
    ...(partnerEmail ? { partnerEmail } : {}),
  });
  window.location.href = `/api/drive/connect?${qs.toString()}`;
}

export async function uploadImageToDriveOrFallback(params: {
  spaceId: string | null;
  filename: string;
  dataUrl?: string;
  file?: File;
  category?: 'locket' | 'booth' | 'memory' | 'cover' | 'avatar';
  albumTitle?: string;
}): Promise<{ url: string | undefined; storedInDrive: boolean; fileId?: string }> {
  if (!params.spaceId || !isSupabaseConfigured()) {
    return { url: params.dataUrl, storedInDrive: false };
  }
  const token = await getAccessToken();
  if (!token) {
    return { url: params.dataUrl, storedInDrive: false };
  }

  try {
    let res: Response;
    if (params.file) {
      const form = new FormData();
      form.append('spaceId', params.spaceId);
      form.append('filename', params.filename);
      if (params.category) form.append('category', params.category);
      if (params.albumTitle) form.append('albumTitle', params.albumTitle);
      form.append('file', params.file);
      res = await fetch('/api/drive/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
    } else if (params.dataUrl) {
      res = await fetch('/api/drive/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          spaceId: params.spaceId,
          filename: params.filename,
          dataUrl: params.dataUrl,
          category: params.category,
          albumTitle: params.albumTitle,
        }),
      });
    } else {
      return { url: undefined, storedInDrive: false };
    }

    if (!res.ok) {
      return { url: params.dataUrl, storedInDrive: false };
    }
    const json = (await res.json()) as { ok?: boolean; fileId?: string; imageUrl?: string };
    if (json.ok && json.imageUrl) {
      return { url: json.imageUrl, storedInDrive: true, fileId: json.fileId };
    }
  } catch {
    // Fallback to dataUrl when Drive isn't connected yet
  }
  return { url: params.dataUrl, storedInDrive: false };
}
