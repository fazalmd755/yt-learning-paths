-- ============================================================================
-- Public Study Leaderboard Performance Indexes (Optional / Recommended)
-- Run this in your Supabase SQL Editor for faster aggregation at scale.
-- Note: The app already works out of the box via server-side aggregation.
-- ============================================================================

create index if not exists idx_daily_activity_user_date_seconds
  on public.daily_activity (user_id, activity_date desc, seconds_learned);

create index if not exists idx_video_progress_user_status
  on public.video_progress (user_id, status);

create index if not exists idx_user_courses_user
  on public.user_courses (user_id);
