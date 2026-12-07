-- Migration 0017: Notify recipient via In-App + Web Push when a Time Capsule letter reaches unlock_at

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
  v_letter record;
  v_letter_key text;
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

      -- 5) Time Capsule letters reaching unlock_at
      FOR v_letter IN
        SELECT ll.id
        FROM public.love_letters ll
        WHERE ll.space_id = v_space.id
          AND ll.sender_id = v_partner.user_id
          AND ll.mode = 'time_capsule'
          AND ll.unlock_at IS NOT NULL
          AND ll.unlock_at <= now()
          AND ll.opened_at IS NULL
      LOOP
        v_letter_key := 'letter_unlock_' || v_letter.id::text;
        IF NOT EXISTS (
          SELECT 1 FROM public.couple_notification_logs l
          WHERE l.space_id = v_space.id AND l.recipient_id = v_rec.user_id AND l.notif_key = v_letter_key
        ) THEN
          INSERT INTO public.couple_notification_logs (space_id, recipient_id, notif_key, sent_date)
          VALUES (v_space.id, v_rec.user_id, v_letter_key, v_today);

          v_title := v_partner.display_name || ' có một lá thư hẹn giờ vừa được mở khóa';
          v_body := 'Mở Hộp thư trên bnus. để đọc ngay nhé';

          INSERT INTO public.notifications (user_id, kind, title, body)
          VALUES (v_rec.user_id, 'memory_shared', v_title, v_body)
          RETURNING id INTO v_notif_id;

          RETURN QUERY
          SELECT v_notif_id, v_rec.user_id, 'memory_shared'::text, v_title, v_body,
                 np.push_subscription, coalesce(np.web_push_enabled, true), coalesce(np.hide_lockscreen_details, true)
          FROM public.profiles p
          LEFT JOIN public.notification_preferences np ON np.user_id = p.id
          WHERE p.id = v_rec.user_id;
        END IF;
      END LOOP;
    END LOOP;
  END LOOP;
END;
$$;
