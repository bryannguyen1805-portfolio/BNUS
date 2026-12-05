export const DRIVE_MINIMAL_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const DEFAULT_DRIVE_FOLDER_NAME = 'BNUS Memories';

export interface PartnerSharePermissionPayload {
  type: 'user';
  role: 'reader';
  emailAddress: string;
}

export function isGoogleDriveConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
}

/**
 * Private 1-to-1 folder sharing payload for Google Drive API v3.
 * Strictly grants access only to the partner's Google email (never public 'anyone').
 */
export function buildPartnerSharePermissionPayload(partnerEmail: string): PartnerSharePermissionPayload {
  return {
    type: 'user',
    role: 'reader',
    emailAddress: partnerEmail.trim().toLowerCase(),
  };
}

export class ByoGoogleDriveAdapter {
  readonly provider = 'byo-google-drive' as const;
  private accessToken: string;
  private folderId: string;

  constructor(accessToken: string, folderId: string) {
    this.accessToken = accessToken;
    this.folderId = folderId;
  }

  /**
   * Uploads the original photo file untouched (preserves original quality & metadata).
   */
  async uploadOriginalImage(file: File): Promise<{ fileId: string; sizeBytes: number; mimeType: string }> {
    const metadata = {
      name: file.name,
      parents: [this.folderId],
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', file);

    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,size,mimeType',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.accessToken}` },
        body: form,
      }
    );

    if (!res.ok) {
      throw new Error(`Google Drive upload failed (${res.status})`);
    }
    const json = (await res.json()) as { id: string; size?: string; mimeType?: string };
    return {
      fileId: json.id,
      sizeBytes: Number(json.size ?? file.size),
      mimeType: json.mimeType ?? file.type,
    };
  }

  async shareFolderWithPartner(partnerEmail: string): Promise<void> {
    const payload = buildPartnerSharePermissionPayload(partnerEmail);
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(this.folderId)}/permissions?sendNotificationEmail=false`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) {
      throw new Error(`Google Drive share failed (${res.status})`);
    }
  }
}
