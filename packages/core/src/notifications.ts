import { daysUntilNextOccurrence } from './date';

export type NotificationKind =
  | 'connection_request'
  | 'invite_accepted'
  | 'date_proposal'
  | 'memory_shared'
  | 'anniversary_reminder'
  | 'location_status'
  | 'heart_pulse'
  | 'frame_reminder'
  | 'daily_question';

export interface NotificationInput {
  kind: NotificationKind;
  title: string;
  body: string;
}

export interface FormattedNotification {
  title: string;
  body: string;
}

const GENERIC_LOCKSCREEN_BODY: Record<'vi' | 'en', Record<NotificationKind, string>> = {
  vi: {
    connection_request: 'Bạn có một lời mời kết nối mới trên bnus.',
    invite_accepted: 'Couple Space của bạn đã được cập nhật.',
    date_proposal: 'Có một cập nhật cột mốc mới trên bnus.',
    memory_shared: 'Bạn có một khoảnh khắc mới trên bnus.',
    anniversary_reminder: 'Sắp đến một ngày đặc biệt của hai bạn trên bnus.',
    location_status: 'Trạng thái chia sẻ vị trí đã thay đổi.',
    heart_pulse: 'Có một nhịp nhớ mới gửi đến bạn trên bnus.',
    frame_reminder: 'Có một nhắc nhở khoảnh khắc hôm nay trên bnus.',
    daily_question: 'Câu hỏi hôm nay của hai bạn đang chờ trên bnus.',
  },
  en: {
    connection_request: 'You have a new connection request on bnus.',
    invite_accepted: 'Your Couple Space has been updated.',
    date_proposal: 'You have a new milestone update on bnus.',
    memory_shared: 'You have a new moment on bnus.',
    anniversary_reminder: 'A special day for the two of you is coming up on bnus.',
    location_status: 'Location sharing status was updated.',
    heart_pulse: 'A new heartbeat pulse was sent to you on bnus.',
    frame_reminder: 'Today’s Frame reminder is waiting for you on bnus.',
    daily_question: 'Today’s question is ready on bnus.',
  },
};

export function formatNotificationPayload(
  input: NotificationInput,
  options: { hideLockscreenDetails: boolean; locale: 'vi' | 'en' }
): FormattedNotification {
  if (!options.hideLockscreenDetails) {
    return { title: input.title, body: input.body };
  }
  return {
    title: 'bnus.',
    body: GENERIC_LOCKSCREEN_BODY[options.locale][input.kind],
  };
}

export interface ReminderCandidate {
  id: string;
  title: string;
  date: string;
  recurring: boolean;
}

export interface DueAnniversaryReminder extends ReminderCandidate {
  daysLeft: 0 | 1 | 7;
}

const DUE_DAYS = new Set([0, 1, 7]);

export function getDueAnniversaryReminders(
  items: ReminderCandidate[],
  todayIso?: string
): DueAnniversaryReminder[] {
  return items
    .map((item) => ({
      ...item,
      daysLeft: daysUntilNextOccurrence(item.date, item.recurring, todayIso),
    }))
    .filter((item): item is DueAnniversaryReminder => DUE_DAYS.has(item.daysLeft))
    .sort((a, b) => a.daysLeft - b.daysLeft);
}
