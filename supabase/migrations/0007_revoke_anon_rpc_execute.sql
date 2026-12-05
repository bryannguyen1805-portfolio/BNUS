-- ============================================================================
-- BNUS Phase 07 Live — Harden RPC Execute Privileges (Revoke from anon)
-- ============================================================================

revoke execute on function public.search_profile_by_username(text) from anon;
revoke execute on function public.create_username_request(uuid) from anon;
revoke execute on function public.create_invite_code() from anon;
revoke execute on function public.revoke_invitation(uuid) from anon;
revoke execute on function public.decline_invitation(uuid) from anon;
revoke execute on function public.accept_invitation(text) from anon;
revoke execute on function public.leave_couple_space(uuid) from anon;
revoke execute on function public.request_account_deletion() from anon;
revoke execute on function public.cancel_account_deletion() from anon;
revoke execute on function public.propose_start_date(uuid, date) from anon;
revoke execute on function public.respond_start_date_proposal(uuid, text) from anon;
revoke execute on function public.set_location_sharing(uuid, text, double precision, double precision) from anon;
revoke execute on function public.is_space_member(uuid) from anon;
revoke execute on function public.handle_new_user() from anon, authenticated;
