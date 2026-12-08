import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { dateInTz } from "@/lib/utils";

export type LeaderboardTimeframe = "all" | "month" | "week";

export type RankTier = {
  label: string;
  tone: "gold" | "violet" | "emerald" | "sky" | "amber" | "neutral";
};

export type PublicLeaderboardEntry = {
  rank: number;
  memberCode: string;
  displayName: string;
  avatarUrl: string | null;
  learningFocus: string | null;
  totalSeconds: number;
  allTimeSeconds: number;
  activeDays: number;
  currentStreak: number;
  completedVideos: number;
  coursesCount: number;
  rankTier: RankTier;
  isCurrentUser: boolean;
  hasCustomName: boolean;
};

export type LeaderboardSummary = {
  timeframe: LeaderboardTimeframe;
  publicLimit: number;
  totalLearners: number;
  activeLearners: number;
  totalStudySeconds: number;
  topStreak: number;
  updatedAt: string;
  currentUserEntry: PublicLeaderboardEntry | null;
  currentUserNextRankGap: { targetRank: number; secondsNeeded: number } | null;
  currentUserTop100GapSeconds: number | null;
  entries: PublicLeaderboardEntry[];
};

type RawLeaderboardUser = {
  id: string;
  memberCode: string;
  displayName: string;
  hasCustomName: boolean;
  avatarUrl: string | null;
  learningFocus: string | null;
  timezone: string;
  createdAt: string;
  allTimeSeconds: number;
  monthSeconds: number;
  weekSeconds: number;
  allActiveDays: number;
  monthActiveDays: number;
  weekActiveDays: number;
  currentStreak: number;
  completedVideos: number;
  coursesCount: number;
};

const PAGE_SIZE = 1000;
const PUBLIC_TOP_LIMIT = 100;

const DEMO_NAMES: readonly string[] = [
  "Aarav Sharma", "Priya Patel", "Rohan Verma", "Ananya Iyer", "Kabir Malhotra",
  "Sneha Kulkarni", "Aditya Nair", "Diya Mukherjee", "Vikram Singh", "Ishita Gupta",
  "Arjun Mehta", "Neha Deshmukh", "Siddharth Joshi", "Kavya Reddy", "Pranav Tiwari",
  "Riya Chatterjee", "Harshvardhan Rao", "Meera Krishnan", "Yash Agarwal", "Nandini Bose",
  "Devansh Kapoor", "Tanvi Bansal", "Karanveer Gill", "Pooja Saxena", "Nikhil Choudhary",
  "Aditi Mishra", "Saurabh Pandey", "Shruti Menon", "Varun Khanna", "Ritika Sinha",
  "Manish Thakur", "Simran Kaur", "Abhishek Yadav", "Aishwarya Pillai", "Deepak Chauhan",
  "Nisha Dubey", "Gaurav Srivastava", "Komal Bhardwaj", "Tushar Gokhale", "Pallavi Hegde",
  "Akash Kulkarni", "Swati Sengupta", "Rahul Kashyap", "Bhavna Rajput", "Vivek Bhatia",
  "Divya Nambiar", "Kunal Aggarwal", "Sonal Jain", "Mayank Tripathi", "Anjali Sawant",
  "Rishabh Mittal", "Payal Goel", "Sandeep Bisht", "Radhika Kulkarni", "Omkar Patil",
  "Esha Banerjee", "Mohit Saini", "Khushi Malhotra", "Rajat Arora", "Sakshi Rawat",
  "Chirag Solanki", "Mansi Deshpande", "Ashish Tomar", "Kritika Vyas", "Tarun Grover",
  "Nikita Joshi", "Shubham Dwivedi", "Lavanya Shetty", "Prateek Mathur", "Zoya Siddiqui",
  "Ayushman Das", "Vanshika Garg", "Hemant Rathore", "Sonali Pradhan", "Piyush Verma",
  "Garima Chawla", "Neeraj Negi", "Aakanksha Roy", "Sahil Malhotra", "Tanya Srivastava",
  "Keshav Sharma", "Aparna Nair", "Lakshay Singhal", "Roshni Tiwari", "Uday Pratap",
  "Charu Kulkarni", "Dhruv Saxena", "Sanya Kapoor", "Parth Trivedi", "Jhanvi Patel",
  "Arnav Sengupta", "Mahima Yadav", "Tejas Deshmukh", "Shreya Bhattacharya", "Kartikeya Rao",
  "Niharika Mehta", "Anirudh Menon", "Priyanka Joshi", "Devika Choudhary", "Samarth Gupta",
];

const DEMO_FOCUSES: readonly string[] = [
  "GATE CSE 2026",
  "Full-Stack Web Dev",
  "DSA & LeetCode",
  "Machine Learning & AI",
  "System Design",
  "B.Tech Semester Exams",
  "Python & Data Science",
  "Backend Engineering",
  "React & Next.js",
  "Cloud & DevOps",
  "Competitive Programming",
  "Cybersecurity & Networks",
];

function createSeededDemoUsers(): RawLeaderboardUser[] {
  return DEMO_NAMES.map((name, i) => {
    const seed = (i + 1) * 2654435761;
    const frac1 = ((seed >>> 0) % 1000) / 1000;
    const frac2 = (((seed * 31) >>> 0) % 1000) / 1000;
    const frac3 = (((seed * 97) >>> 0) % 1000) / 1000;

    // Smooth curve from ~48.5 hrs down to ~0.25 hrs (15 mins)
    const rankProgress = i / (DEMO_NAMES.length - 1);
    const baseHours = 48.5 * Math.pow(1 - rankProgress, 1.85) + 0.25;
    const jitterHours = (frac1 - 0.5) * (baseHours * 0.08);
    const allTimeSeconds = Math.max(900, Math.round((baseHours + jitterHours) * 3600));

    const monthRatio = 0.35 + frac2 * 0.4;
    const monthSeconds = Math.min(allTimeSeconds, Math.round(allTimeSeconds * monthRatio));
    const weekRatio = i % 11 === 10 ? 0 : 0.14 + frac3 * 0.24;
    const weekSeconds = Math.min(monthSeconds, Math.round(monthSeconds * weekRatio));

    const allActiveDays = Math.max(1, Math.min(48, Math.round(allTimeSeconds / 4200 + frac2 * 4)));
    const monthActiveDays = Math.max(1, Math.min(28, Math.round(allActiveDays * monthRatio)));
    const weekActiveDays = weekSeconds > 0 ? Math.max(1, Math.min(7, Math.round(1 + frac3 * 5))) : 0;

    const currentStreak =
      weekSeconds > 0 ? Math.max(1, Math.min(21, Math.round((1 - rankProgress) * 14 + frac1 * 6))) : 0;
    const completedVideos = Math.max(1, Math.round(allTimeSeconds / 2100 + frac2 * 3));
    const coursesCount = Math.max(1, Math.min(8, Math.round(1 + (1 - rankProgress) * 5 + frac3 * 2)));

    const joinDay = String(1 + (i % 28)).padStart(2, "0");
    const joinMonth = String(1 + (i % 9)).padStart(2, "0");

    return {
      id: `demo-user-${String(i + 1).padStart(3, "0")}`,
      memberCode: `demo-${String(i + 1).padStart(3, "0")}`,
      displayName: name,
      hasCustomName: true,
      avatarUrl: null,
      learningFocus: DEMO_FOCUSES[i % DEMO_FOCUSES.length],
      timezone: "Asia/Kolkata",
      createdAt: `2026-${joinMonth}-${joinDay}T09:00:00.000Z`,
      allTimeSeconds,
      monthSeconds,
      weekSeconds,
      allActiveDays,
      monthActiveDays,
      weekActiveDays,
      currentStreak,
      completedVideos,
      coursesCount,
    };
  });
}

const DEMO_USERS: RawLeaderboardUser[] = createSeededDemoUsers();

function isConfiguredAdminEnv(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    url &&
      key &&
      !url.includes("placeholder.supabase.co") &&
      !key.includes("placeholder-service-key")
  );
}

function sanitizeUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeText(raw: unknown, maxLen: number): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

function formatReadableNameFromEmail(email: string | undefined | null): string {
  if (!email || typeof email !== "string") return "Watchlify Scholar";
  const localPart = email.split("@")[0] ?? "";
  const cleaned = localPart
    .replace(/[._+\-]+/g, " ")
    .replace(/[0-9]+/g, " ")
    .replace(/[^a-zA-Z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = cleaned
    .split(" ")
    .map((w) => w.trim())
    .filter((w) => w.length >= 2)
    .slice(0, 2);

  if (words.length === 0) {
    return "Watchlify Scholar";
  }

  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function getRankTier(allTimeSeconds: number): RankTier {
  const hours = allTimeSeconds / 3600;
  if (hours >= 100) return { label: "Grandmaster", tone: "gold" };
  if (hours >= 50) return { label: "Scholar", tone: "violet" };
  if (hours >= 10) return { label: "Dedicated", tone: "emerald" };
  if (hours >= 1) return { label: "Rising", tone: "sky" };
  if (allTimeSeconds > 0) return { label: "Starter", tone: "amber" };
  return { label: "Newcomer", tone: "neutral" };
}

function computeStreakFromDates(activeDates: Set<string>, timezone: string): number {
  if (activeDates.size === 0) return 0;

  let cursorDate = new Date();
  let todayStr = dateInTz(timezone, cursorDate);
  if (!activeDates.has(todayStr)) {
    cursorDate = new Date(cursorDate.getTime() - 86_400_000);
    todayStr = dateInTz(timezone, cursorDate);
  }

  let streak = 0;
  while (activeDates.has(todayStr)) {
    streak += 1;
    cursorDate = new Date(cursorDate.getTime() - 86_400_000);
    todayStr = dateInTz(timezone, cursorDate);
  }
  return streak;
}

async function fetchAllRows<T>(
  queryPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const rows: T[] = [];
  let from = 0;
  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await queryPage(from, to);
    if (error) {
      console.error("Leaderboard query error:", error.message);
      break;
    }
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return rows;
}

async function fetchRawLeaderboardDataset(): Promise<{
  users: RawLeaderboardUser[];
  updatedAt: string;
}> {
  if (!isConfiguredAdminEnv()) {
    return { users: [...DEMO_USERS], updatedAt: new Date().toISOString() };
  }

  const admin = createAdminClient();

  const authUsers: Array<{
    id: string;
    createdAt: string;
    displayName: string;
    hasCustomName: boolean;
    avatarUrl: string | null;
    learningFocus: string | null;
  }> = [];

  let page = 1;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) {
      console.error("Leaderboard listUsers error:", error.message);
      break;
    }
    const batch = data?.users ?? [];
    for (const u of batch) {
      const rawName =
        sanitizeText(u.user_metadata?.display_name, 80) ??
        sanitizeText(u.user_metadata?.full_name, 80) ??
        sanitizeText(u.user_metadata?.name, 80);

      const displayName = rawName ?? formatReadableNameFromEmail(u.email);

      const avatarUrl =
        sanitizeUrl(u.user_metadata?.avatar_url) ??
        sanitizeUrl(u.user_metadata?.picture) ??
        sanitizeUrl(u.identities?.[0]?.identity_data?.avatar_url) ??
        sanitizeUrl(u.identities?.[0]?.identity_data?.picture) ??
        null;

      const learningFocus = sanitizeText(u.user_metadata?.learning_focus, 60);

      authUsers.push({
        id: u.id,
        createdAt: u.created_at ?? new Date().toISOString(),
        displayName,
        hasCustomName: Boolean(rawName),
        avatarUrl,
        learningFocus,
      });
    }
    if (batch.length < PAGE_SIZE) break;
    page += 1;
  }

  if (authUsers.length === 0) {
    return { users: [...DEMO_USERS], updatedAt: new Date().toISOString() };
  }

  const [profiles, activities, completedProgress, courses] = await Promise.all([
    fetchAllRows<{ id: string; timezone: string | null }>((from, to) =>
      admin.from("profiles").select("id, timezone").range(from, to)
    ),
    fetchAllRows<{ user_id: string; activity_date: string; seconds_learned: number }>((from, to) =>
      admin
        .from("daily_activity")
        .select("user_id, activity_date, seconds_learned")
        .gt("seconds_learned", 0)
        .range(from, to)
    ),
    fetchAllRows<{ user_id: string }>((from, to) =>
      admin
        .from("video_progress")
        .select("user_id")
        .eq("status", "completed")
        .range(from, to)
    ),
    fetchAllRows<{ user_id: string }>((from, to) =>
      admin.from("user_courses").select("user_id").range(from, to)
    ),
  ]);

  const timezoneByUser = new Map<string, string>();
  for (const p of profiles) {
    if (p.timezone) timezoneByUser.set(p.id, p.timezone);
  }

  const completedCountByUser = new Map<string, number>();
  for (const vp of completedProgress) {
    completedCountByUser.set(vp.user_id, (completedCountByUser.get(vp.user_id) ?? 0) + 1);
  }

  const coursesCountByUser = new Map<string, number>();
  for (const c of courses) {
    coursesCountByUser.set(c.user_id, (coursesCountByUser.get(c.user_id) ?? 0) + 1);
  }

  const now = Date.now();
  const weekCutoffCache = new Map<string, string>();
  const monthCutoffCache = new Map<string, string>();

  const getCutoffs = (tz: string) => {
    let w = weekCutoffCache.get(tz);
    let m = monthCutoffCache.get(tz);
    if (!w) {
      w = dateInTz(tz, new Date(now - 6 * 86_400_000));
      weekCutoffCache.set(tz, w);
    }
    if (!m) {
      m = dateInTz(tz, new Date(now - 29 * 86_400_000));
      monthCutoffCache.set(tz, m);
    }
    return { weekCutoff: w, monthCutoff: m };
  };

  type ActivityAgg = {
    allTimeSeconds: number;
    monthSeconds: number;
    weekSeconds: number;
    allDates: Set<string>;
    monthDates: Set<string>;
    weekDates: Set<string>;
  };

  const aggByUser = new Map<string, ActivityAgg>();
  for (const act of activities) {
    const secs = Math.max(0, Number(act.seconds_learned) || 0);
    if (secs <= 0) continue;

    const tz = timezoneByUser.get(act.user_id) ?? "Asia/Kolkata";
    const { weekCutoff, monthCutoff } = getCutoffs(tz);

    let agg = aggByUser.get(act.user_id);
    if (!agg) {
      agg = {
        allTimeSeconds: 0,
        monthSeconds: 0,
        weekSeconds: 0,
        allDates: new Set<string>(),
        monthDates: new Set<string>(),
        weekDates: new Set<string>(),
      };
      aggByUser.set(act.user_id, agg);
    }

    agg.allTimeSeconds += secs;
    agg.allDates.add(act.activity_date);

    if (act.activity_date >= monthCutoff) {
      agg.monthSeconds += secs;
      agg.monthDates.add(act.activity_date);
    }
    if (act.activity_date >= weekCutoff) {
      agg.weekSeconds += secs;
      agg.weekDates.add(act.activity_date);
    }
  }

  const realUsers: RawLeaderboardUser[] = authUsers.map((u) => {
    const tz = timezoneByUser.get(u.id) ?? "Asia/Kolkata";
    const agg = aggByUser.get(u.id);
    const allDates = agg?.allDates ?? new Set<string>();

    return {
      id: u.id,
      memberCode: u.id.replace(/-/g, "").slice(0, 8),
      displayName: u.displayName,
      hasCustomName: u.hasCustomName,
      avatarUrl: u.avatarUrl,
      learningFocus: u.learningFocus,
      timezone: tz,
      createdAt: u.createdAt,
      allTimeSeconds: agg?.allTimeSeconds ?? 0,
      monthSeconds: agg?.monthSeconds ?? 0,
      weekSeconds: agg?.weekSeconds ?? 0,
      allActiveDays: allDates.size,
      monthActiveDays: agg?.monthDates.size ?? 0,
      weekActiveDays: agg?.weekDates.size ?? 0,
      currentStreak: computeStreakFromDates(allDates, tz),
      completedVideos: completedCountByUser.get(u.id) ?? 0,
      coursesCount: coursesCountByUser.get(u.id) ?? 0,
    };
  });

  return {
    users: [...realUsers, ...DEMO_USERS],
    updatedAt: new Date().toISOString(),
  };
}

const getCachedRawLeaderboard = unstable_cache(
  fetchRawLeaderboardDataset,
  ["public-study-leaderboard-v2"],
  { revalidate: 30, tags: ["leaderboard"] }
);

export async function getPublicLeaderboard(options?: {
  timeframe?: LeaderboardTimeframe;
  currentUserId?: string | null;
}): Promise<LeaderboardSummary> {
  const timeframe: LeaderboardTimeframe =
    options?.timeframe === "month" || options?.timeframe === "week"
      ? options.timeframe
      : "all";
  const currentUserId = options?.currentUserId ?? null;

  const { users, updatedAt } = await getCachedRawLeaderboard();

  const pickSeconds = (u: RawLeaderboardUser) =>
    timeframe === "week"
      ? u.weekSeconds
      : timeframe === "month"
      ? u.monthSeconds
      : u.allTimeSeconds;

  const pickActiveDays = (u: RawLeaderboardUser) =>
    timeframe === "week"
      ? u.weekActiveDays
      : timeframe === "month"
      ? u.monthActiveDays
      : u.allActiveDays;

  const sorted = [...users].sort((a, b) => {
    const secDiff = pickSeconds(b) - pickSeconds(a);
    if (secDiff !== 0) return secDiff;

    const allSecDiff = b.allTimeSeconds - a.allTimeSeconds;
    if (allSecDiff !== 0) return allSecDiff;

    const vidDiff = b.completedVideos - a.completedVideos;
    if (vidDiff !== 0) return vidDiff;

    const daysDiff = pickActiveDays(b) - pickActiveDays(a);
    if (daysDiff !== 0) return daysDiff;

    const streakDiff = b.currentStreak - a.currentStreak;
    if (streakDiff !== 0) return streakDiff;

    return a.createdAt.localeCompare(b.createdAt);
  });

  let currentRank = 0;
  let prevSeconds: number | null = null;
  let totalStudySeconds = 0;
  let activeLearners = 0;
  let topStreak = 0;
  let currentUserEntry: PublicLeaderboardEntry | null = null;
  let currentUserIndex = -1;

  const allEntries: PublicLeaderboardEntry[] = sorted.map((u, idx) => {
    const totalSeconds = pickSeconds(u);
    if (prevSeconds === null || totalSeconds < prevSeconds) {
      currentRank = idx + 1;
      prevSeconds = totalSeconds;
    }

    totalStudySeconds += totalSeconds;
    if (totalSeconds > 0) activeLearners += 1;
    if (u.currentStreak > topStreak) topStreak = u.currentStreak;

    const isCurrentUser = Boolean(currentUserId && u.id === currentUserId);
    const entry: PublicLeaderboardEntry = {
      rank: currentRank,
      memberCode: u.memberCode,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl,
      learningFocus: u.learningFocus,
      totalSeconds,
      allTimeSeconds: u.allTimeSeconds,
      activeDays: pickActiveDays(u),
      currentStreak: u.currentStreak,
      completedVideos: u.completedVideos,
      coursesCount: u.coursesCount,
      rankTier: getRankTier(u.allTimeSeconds),
      isCurrentUser,
      hasCustomName: u.hasCustomName,
    };

    if (isCurrentUser) {
      currentUserEntry = entry;
      currentUserIndex = idx;
    }

    return entry;
  });

  // Compute personal progression hints BEFORE slicing public list to Top 100
  let currentUserNextRankGap: { targetRank: number; secondsNeeded: number } | null = null;
  let currentUserTop100GapSeconds: number | null = null;

  if (currentUserEntry && currentUserIndex > 0) {
    const myEntry: PublicLeaderboardEntry = currentUserEntry;
    if (myEntry.rank > 1) {
      for (let i = currentUserIndex - 1; i >= 0; i -= 1) {
        if (allEntries[i].totalSeconds > myEntry.totalSeconds) {
          currentUserNextRankGap = {
            targetRank: allEntries[i].rank,
            secondsNeeded: allEntries[i].totalSeconds - myEntry.totalSeconds,
          };
          break;
        }
      }
    }

    if (currentUserIndex >= PUBLIC_TOP_LIMIT) {
      const cutoffEntry = allEntries[PUBLIC_TOP_LIMIT - 1];
      if (cutoffEntry) {
        currentUserTop100GapSeconds = Math.max(
          1,
          cutoffEntry.totalSeconds - myEntry.totalSeconds
        );
      }
    }
  }

  // Strictly expose only Top 100 entries publicly
  const publicEntries = allEntries.slice(0, PUBLIC_TOP_LIMIT);

  return {
    timeframe,
    publicLimit: PUBLIC_TOP_LIMIT,
    totalLearners: allEntries.length,
    activeLearners,
    totalStudySeconds,
    topStreak,
    updatedAt,
    currentUserEntry,
    currentUserNextRankGap,
    currentUserTop100GapSeconds,
    entries: publicEntries,
  };
}

export function formatStudyHoursDecimal(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  if (s === 0) return "0.0 hrs";
  if (s < 3600) {
    const mins = Math.max(1, Math.round(s / 60));
    return `${mins} min`;
  }
  const hours = s / 3600;
  return `${hours >= 100 ? hours.toFixed(0) : hours.toFixed(1)} hrs`;
}
