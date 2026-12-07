export type PlanTier = 'free' | 'plus';
export type SpaceType = 'couple' | 'friends';
export type SpaceStatus = 'solo_draft' | 'active' | 'archived';
export type LocationPrecision = 'off' | 'approximate' | 'exact';
export type PlaceStatus = 'want' | 'tried';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface UserProfile {
  id: string;
  email: string;
  emailVerified: boolean;
  username: string;
  displayName: string;
  avatarUrl?: string;
  locale: 'vi' | 'en';
  theme: 'light' | 'dark' | 'system';
  planTier: PlanTier;
}

export interface CoupleSpace {
  id: string;
  spaceType: SpaceType;
  status: SpaceStatus;
  relationshipStartDate: string;
  timezone: string;
  archivedAt?: string | null;
}

export interface LocationShareState {
  spaceId: string;
  userId: string;
  precision: LocationPrecision;
  coords?: Coordinates | null;
  updatedAt?: string | null;
}

export type PlaceCategory = 'food' | 'drink';

export interface SavedPlace {
  id: string;
  spaceId: string;
  name: string;
  category?: PlaceCategory;
  district: string;
  coords: Coordinates;
  status: PlaceStatus;
  note: string;
  googleMapsUrl?: string;
  createdBy: string;
  createdAt: string;
}

export interface MemoryItem {
  id: string;
  spaceId: string;
  title: string;
  caption: string;
  takenAt: string;
  mediaIds: string[];
  isShared: boolean;
  createdBy: string;
}

export interface StorageAdapter {
  readonly provider: 'byo-google-drive' | 'cloudflare-r2' | 'supabase-storage';
  uploadImage(file: Blob, meta: { spaceId: string; filename: string }): Promise<{ fileId: string; sizeBytes: number }>;
  getSignedViewUrl(fileId: string): Promise<string>;
  deleteImage(fileId: string): Promise<void>;
}

export type MoodOption = 'happy' | 'missing_you' | 'relaxed' | 'focused' | 'excited' | 'need_hug';

export interface CoupleMood {
  userId: string;
  mood: MoodOption;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  spaceId: string;
  title: string;
  date: string; // YYYY-MM-DD
  recurring: boolean;
  isAuto?: boolean;
  createdBy?: string;
}

export interface StartDateProposal {
  id: string;
  spaceId: string;
  proposedBy: string;
  proposedDate: string; // YYYY-MM-DD
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: string;
}
