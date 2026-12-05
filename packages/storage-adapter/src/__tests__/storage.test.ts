import { describe, expect, it } from 'vitest';
import {
  DRIVE_MINIMAL_SCOPE,
  MAX_FILE_BYTES,
  MAX_FILES_PER_MEMORY,
  buildPartnerSharePermissionPayload,
  validateImageBatch,
} from '../index';

describe('@bnus/storage-adapter (BYO Google Drive Original Quality)', () => {
  it('locks minimal Google Drive scope to drive.file only', () => {
    expect(DRIVE_MINIMAL_SCOPE).toBe('https://www.googleapis.com/auth/drive.file');
  });

  it('validates allowed image formats, 10MB max per file, and max 5 files per memory', () => {
    expect(
      validateImageBatch([
        { name: 'dalat.jpg', type: 'image/jpeg', size: 4_500_000 },
        { name: 'iphone.heic', type: 'image/heic', size: 6_000_000 },
      ])
    ).toEqual({ valid: true });

    expect(
      validateImageBatch([{ name: 'huge.png', type: 'image/png', size: MAX_FILE_BYTES + 1 }])
    ).toEqual({ valid: false, reason: 'file_too_large', filename: 'huge.png' });

    expect(
      validateImageBatch([{ name: 'doc.pdf', type: 'application/pdf', size: 1000 }])
    ).toEqual({ valid: false, reason: 'unsupported_type', filename: 'doc.pdf' });

    const tooMany = Array.from({ length: MAX_FILES_PER_MEMORY + 1 }, (_, i) => ({
      name: `p${i}.jpg`,
      type: 'image/jpeg',
      size: 100_000,
    }));
    expect(validateImageBatch(tooMany)).toEqual({ valid: false, reason: 'too_many_files' });
  });

  it('builds private 1-to-1 Google Drive folder share payload (never public anyoneWithLink)', () => {
    const payload = buildPartnerSharePermissionPayload('krystal@gmail.com');
    expect(payload).toEqual({
      type: 'user',
      role: 'reader',
      emailAddress: 'krystal@gmail.com',
    });
    expect(payload.type).not.toBe('anyone');
  });
});
