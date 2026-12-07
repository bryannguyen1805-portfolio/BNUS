-- Migration 0015: Couple Push Notifications, Heart Combo Milestones, and Scheduled Digests (09:00, 17:00, +5m, 20:30)

ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_kind_check;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_kind_check
  CHECK (
    kind = ANY (
      ARRAY[
        'connection_request'::text,
        'invite_accepted'::text,
        'date_proposal'::text,
        'memory_shared'::text,
        'anniversary_reminder'::text,
        'location_status'::text,
        'heart_pulse'::text,
        'frame_reminder'::text,
        'daily_question'::text
      ]
    )
  );

CREATE TABLE IF NOT EXISTS public.couple_notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES public.spaces(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  notif_key text NOT NULL,
  sent_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (space_id, recipient_id, notif_key, sent_date)
);

ALTER TABLE public.couple_notification_logs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.send_couple_notification(
  target_space_id uuid,
  p_recipient_id uuid,
  p_kind text,
  p_title text,
  p_body text
)
RETURNS TABLE (
  notification_id uuid,
  push_subscription jsonb,
  web_push_enabled boolean,
  hide_lockscreen_details boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_notif_id uuid;
BEGIN
  IF NOT public.is_space_member(target_space_id) THEN
    RAISE EXCEPTION 'Not a member of this couple space';
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body)
  VALUES (p_recipient_id, p_kind, p_title, p_body)
  RETURNING id INTO v_notif_id;

  RETURN QUERY
  SELECT
    v_notif_id,
    np.push_subscription,
    coalesce(np.web_push_enabled, true),
    coalesce(np.hide_lockscreen_details, true)
  FROM public.profiles p
  LEFT JOIN public.notification_preferences np ON np.user_id = p.id
  WHERE p.id = p_recipient_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.run_couple_scheduled_notifications()
RETURNS TABLE (
  notification_id uuid,
  recipient_id uuid,
  kind text,
  title text,
  body text,
  push_subscription jsonb,
  web_push_enabled boolean,
  hide_lockscreen_details boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now_vn timestamp := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh');
  v_today date := v_now_vn::date;
  v_minutes int := extract(hour FROM v_now_vn)::int * 60 + extract(minute FROM v_now_vn)::int;
  v_space record;
  v_rec record;
  v_partner record;
  v_rec_framed boolean;
  v_partner_frame_at timestamptz;
  v_rec_answered boolean;
  v_partner_answered boolean;
  v_recent_5m boolean;
  v_title text;
  v_body text;
  v_notif_id uuid;
BEGIN
  FOR v_space IN
    SELECT s.id
    FROM public.spaces s
    WHERE s.status = 'active'
  LOOP
    FOR v_rec IN
      SELECT sm.user_id, p.display_name
      FROM public.space_members sm
      JOIN public.profiles p ON p.id = sm.user_id
      WHERE sm.space_id = v_space.id
    LOOP
      SELECT sm.user_id, p.display_name INTO v_partner
      FROM public.space_members sm
      JOIN public.profiles p ON p.id = sm.user_id
      WHERE sm.space_id = v_space.id AND sm.user_id <> v_rec.user_id
      LIMIT 1;

      IF v_partner.user_id IS NULL THEN
        CONTINUE;
      END IF;

      SELECT EXISTS (
        SELECT 1 FROM public.daily_frames df
        WHERE df.space_id = v_space.id AND df.frame_date = v_today AND df.user_id = v_rec.user_id
      ) INTO v_rec_framed;

      SELECT df.created_at INTO v_partner_frame_at
      FROM public.daily_frames df
      WHERE df.space_id = v_space.id AND df.frame_date = v_today AND df.user_id = v_partner.user_id
      LIMIT 1;

      -- 1) +5 min after partner snapped Today's Frame (and recipient hasn't snapped yet)
      IF NOT v_rec_framed AND v_partner_frame_at IS NOT NULL AND (now() - v_partner_frame_at) >= interval '5 minutes' THEN
        IF NOT EXISTS (
          SELECT 1 FROM public.couple_notification_logs l
          WHERE l.space_id = v_space.id AND l.recipient_id = v_rec.user_id AND l.notif_key = 'frame_5min' AND l.sent_date = v_today
        ) THEN
          INSERT INTO public.couple_notification_logs (space_id, recipient_id, notif_key, sent_date)
          VALUES (v_space.id, v_rec.user_id, 'frame_5min', v_today);

          v_title := v_partner.display_name || ' vừa gửi ảnh cho ' || v_rec.display_name || ' đó';
          v_body := 'Đáp lại 1 tấm nha';

          INSERT INTO public.notifications (user_id, kind, title, body)
          VALUES (v_rec.user_id, 'frame_reminder', v_title, v_body)
          RETURNING id INTO v_notif_id;

          RETURN QUERY
          SELECT v_notif_id, v_rec.user_id, 'frame_reminder'::text, v_title, v_body,
                 np.push_subscription, coalesce(np.web_push_enabled, true), coalesce(np.hide_lockscreen_details, true)
          FROM public.profiles p
          LEFT JOIN public.notification_preferences np ON np.user_id = p.id
          WHERE p.id = v_rec.user_id;
        END IF;
      END IF;

      -- 2) 09:00 - 09:15 Morning Today's Frame reminder (only if recipient hasn't snapped today)
      IF NOT v_rec_framed AND v_minutes >= 540 AND v_minutes < 555 THEN
        IF NOT EXISTS (
          SELECT 1 FROM public.couple_notification_logs l
          WHERE l.space_id = v_space.id AND l.recipient_id = v_rec.user_id AND l.notif_key = 'frame_0900' AND l.sent_date = v_today
        ) THEN
          INSERT INTO public.couple_notification_logs (space_id, recipient_id, notif_key, sent_date)
          VALUES (v_space.id, v_rec.user_id, 'frame_0900', v_today);

          v_title := 'Sáng nay ' || v_rec.display_name || ' thế nào?';
          v_body := 'Chụp 1 tấm cho ' || v_partner.display_name || ' xem với nhé';

          INSERT INTO public.notifications (user_id, kind, title, body)
          VALUES (v_rec.user_id, 'frame_reminder', v_title, v_body)
          RETURNING id INTO v_notif_id;

          RETURN QUERY
          SELECT v_notif_id, v_rec.user_id, 'frame_reminder'::text, v_title, v_body,
                 np.push_subscription, coalesce(np.web_push_enabled, true), coalesce(np.hide_lockscreen_details, true)
          FROM public.profiles p
          LEFT JOIN public.notification_preferences np ON np.user_id = p.id
          WHERE p.id = v_rec.user_id;
        END IF;
      END IF;

      -- 3) 17:00 - 17:15 Afternoon Today's Frame reminder (skip if frame_5min sent within last 60 min)
      SELECT EXISTS (
        SELECT 1 FROM public.couple_notification_logs l
        WHERE l.space_id = v_space.id AND l.recipient_id = v_rec.user_id
          AND l.notif_key = 'frame_5min' AND l.sent_date = v_today
          AND (now() - l.created_at) < interval '60 minutes'
      ) INTO v_recent_5m;

      IF NOT v_rec_framed AND NOT v_recent_5m AND v_minutes >= 1020 AND v_minutes < 1035 THEN
        IF NOT EXISTS (
          SELECT 1 FROM public.couple_notification_logs l
          WHERE l.space_id = v_space.id AND l.recipient_id = v_rec.user_id AND l.notif_key = 'frame_1700' AND l.sent_date = v_today
        ) THEN
          INSERT INTO public.couple_notification_logs (space_id, recipient_id, notif_key, sent_date)
          VALUES (v_space.id, v_rec.user_id, 'frame_1700', v_today);

          v_title := 'Hôm nay của ' || v_rec.display_name || ' sao rồi?';
          v_body := 'Chia sẻ 1 tấm với ' || v_partner.display_name || ' nha';

          INSERT INTO public.notifications (user_id, kind, title, body)
          VALUES (v_rec.user_id, 'frame_reminder', v_title, v_body)
          RETURNING id INTO v_notif_id;

          RETURN QUERY
          SELECT v_notif_id, v_rec.user_id, 'frame_reminder'::text, v_title, v_body,
                 np.push_subscription, coalesce(np.web_push_enabled, true), coalesce(np.hide_lockscreen_details, true)
          FROM public.profiles p
          LEFT JOIN public.notification_preferences np ON np.user_id = p.id
          WHERE p.id = v_rec.user_id;
        END IF;
      END IF;

      -- 4) 20:30 - 20:45 Daily Question reminder (Q2)
      IF v_minutes >= 1230 AND v_minutes < 1245 THEN
        SELECT EXISTS (
          SELECT 1 FROM public.daily_answers da
          WHERE da.space_id = v_space.id AND da.prompt_date = v_today AND da.user_id = v_rec.user_id
        ) INTO v_rec_answered;

        IF NOT v_rec_answered AND NOT EXISTS (
          SELECT 1 FROM public.couple_notification_logs l
          WHERE l.space_id = v_space.id AND l.recipient_id = v_rec.user_id AND l.notif_key = 'question_2030' AND l.sent_date = v_today
        ) THEN
          SELECT EXISTS (
            SELECT 1 FROM public.daily_answers da
            WHERE da.space_id = v_space.id AND da.prompt_date = v_today AND da.user_id = v_partner.user_id
          ) INTO v_partner_answered;

          INSERT INTO public.couple_notification_logs (space_id, recipient_id, notif_key, sent_date)
          VALUES (v_space.id, v_rec.user_id, 'question_2030', v_today);

          IF v_partner_answered THEN
            v_title := 'Câu hỏi hôm nay';
            v_body := v_partner.display_name || ' đang đợi ' || v_rec.display_name || ' mở khóa câu hỏi hôm nay nè';
          ELSE
            v_title := 'Câu hỏi hôm nay';
            v_body := 'Trước khi ngủ, cùng ' || v_partner.display_name || ' trả lời 1 câu hỏi nhỏ hôm nay nhé';
          END IF;

          INSERT INTO public.notifications (user_id, kind, title, body)
          VALUES (v_rec.user_id, 'daily_question', v_title, v_body)
          RETURNING id INTO v_notif_id;

          RETURN QUERY
          SELECT v_notif_id, v_rec.user_id, 'daily_question'::text, v_title, v_body,
                 np.push_subscription, coalesce(np.web_push_enabled, true), coalesce(np.hide_lockscreen_details, true)
          FROM public.profiles p
          LEFT JOIN public.notification_preferences np ON np.user_id = p.id
          WHERE p.id = v_rec.user_id;
        END IF;
      END IF;
    END LOOP;
  END LOOP;
END;
$$;
