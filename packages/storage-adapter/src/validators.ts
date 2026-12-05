export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per original image
export const MAX_FILES_PER_MEMORY = 5;

export const ALLOWED_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
] as const;

export interface UploadFileDescriptor {
  name: string;
  type: string;
  size: number;
}

export type ImageBatchValidationResult =
  | { valid: true }
  | { valid: false; reason: 'empty' | 'too_many_files' }
  | { valid: false; reason: 'unsupported_type' | 'file_too_large'; filename: string };

export function validateImageBatch(files: UploadFileDescriptor[]): ImageBatchValidationResult {
  if (!files.length) return { valid: false, reason: 'empty' };
  if (files.length > MAX_FILES_PER_MEMORY) return { valid: false, reason: 'too_many_files' };

  for (const f of files) {
    const mime = (f.type || '').toLowerCase();
    const extAllowed = /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name);
    const mimeAllowed = (ALLOWED_IMAGE_MIMES as readonly string[]).includes(mime);
    if (!mimeAllowed && !extAllowed) {
      return { valid: false, reason: 'unsupported_type', filename: f.name };
    }
    if (f.size <= 0 || f.size > MAX_FILE_BYTES) {
      return { valid: false, reason: 'file_too_large', filename: f.name };
    }
  }
  return { valid: true };
}
