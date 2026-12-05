import { notFound, redirect } from "next/navigation";
import WatchWorkspace from "@/components/WatchWorkspace";
import type { WatchLessonItem } from "@/components/WatchStudyPanel";
import { createClient } from "@/lib/supabase/server";
import { fetchVideoDescription } from "@/lib/youtube";

export const dynamic = "force-dynamic";

const one = <T,>(v: T | T[] | null | undefined): T | null =>
  Array.isArray(v) ? (v[0] ?? null) : (v ?? null);

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string; videoId: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const [{ courseId, videoId }, { t }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: course } = await supabase
    .from("user_courses")
    .select("id, playlist_id, playlist:playlists(title, channel_title)")
    .eq("id", courseId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!course) notFound();

  const [{ data: currentLink }, { data: allLinks }] = await Promise.all([
    supabase
      .from("playlist_videos")
      .select("position, video:videos(id, youtube_video_id, title, duration_seconds, embeddable)")
      .eq("playlist_id", course.playlist_id)
      .eq("video_id", videoId)
      .maybeSingle(),
    supabase
      .from("playlist_videos")
      .select(
        "position, video_id, video:videos(id, youtube_video_id, title, thumbnail_url, duration_seconds)"
      )
      .eq("playlist_id", course.playlist_id)
      .order("position", { ascending: true })
      .limit(1000),
  ]);
  if (!currentLink) notFound();

  const position = (currentLink as any).position as number;
  const video = one<any>((currentLink as any).video);
  if (!video) notFound();

  const allVideoIds = [...new Set((allLinks ?? []).map((l: any) => l.video_id))];

  const [
    { data: previousLink },
    { data: nextLink },
    { data: progress },
    { data: allProgress },
    { data: notes, error: notesError },
    description,
  ] = await Promise.all([
    supabase
      .from("playlist_videos")
      .select("position, video:videos(id, title)")
      .eq("playlist_id", course.playlist_id)
      .lt("position", position)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("playlist_videos")
      .select("position, video:videos(id, title)")
      .eq("playlist_id", course.playlist_id)
      .gt("position", position)
      .order("position", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("video_progress")
      .select("last_position, status")
      .eq("user_id", user.id)
      .eq("video_id", videoId)
      .maybeSingle(),
    allVideoIds.length > 0
      ? supabase
          .from("video_progress")
          .select("video_id, status, last_position")
          .eq("user_id", user.id)
          .in("video_id", allVideoIds)
          .limit(1000)
      : Promise.resolve({ data: [] as any[] }),
    supabase
      .from("video_notes")
      .select("id, timestamp_seconds, content, created_at")
      .eq("user_id", user.id)
      .eq("video_id", videoId)
      .order("timestamp_seconds", { ascending: true }),
    fetchVideoDescription(video.youtube_video_id),
  ]);
  if (notesError) throw new Error(`Could not load lesson notes: ${notesError.message}`);

  const progressMap = new Map<string, { status: string; last_position: number }>();
  for (const p of allProgress ?? []) {
    progressMap.set(p.video_id, {
      status: p.status ?? "not_started",
      last_position: p.last_position ?? 0,
    });
  }

  const lessons: WatchLessonItem[] = ((allLinks ?? []) as any[])
    .map((l) => {
      const v = one<any>(l.video);
      if (!v) return null;
      const p = progressMap.get(v.id);
      return {
        id: v.id,
        youtube_video_id: v.youtube_video_id,
        title: v.title,
        thumbnail_url: v.thumbnail_url,
        duration_seconds: v.duration_seconds ?? 0,
        status: p?.status ?? "not_started",
        last_position: p?.last_position ?? 0,
        position: l.position,
      };
    })
    .filter(Boolean) as WatchLessonItem[];

  const prev = one<any>(previousLink?.video);
  const next = one<any>(nextLink?.video);
  const index = position;

  const requestedStart = t && /^\d+$/.test(t) ? Number(t) : NaN;
  const startAt =
    Number.isSafeInteger(requestedStart) && requestedStart >= 0
      ? Math.min(requestedStart, video.duration_seconds || requestedStart)
      : progress && progress.status !== "completed"
      ? progress.last_position
      : 0;

  const playlistData = one<any>(course?.playlist);

  return (
    <WatchWorkspace
      userId={user.id}
      courseId={courseId}
      courseTitle={playlistData?.title ?? "Course"}
      channelTitle={playlistData?.channel_title}
      video={{
        id: video.id,
        youtube_video_id: video.youtube_video_id,
        title: video.title,
        duration_seconds: video.duration_seconds ?? 0,
        embeddable: video.embeddable !== false,
      }}
      lessonIndex={index}
      totalLessons={lessons.length}
      startAt={startAt ?? 0}
      initialStatus={progress?.status ?? "not_started"}
      description={description}
      notes={notes ?? []}
      lessons={lessons}
      prevVideo={prev ? { id: prev.id, title: prev.title } : null}
      nextVideo={next ? { id: next.id, title: next.title } : null}
    />
  );
}
