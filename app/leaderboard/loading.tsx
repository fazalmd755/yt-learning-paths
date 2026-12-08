import LogoLoader from "@/components/LogoLoader";

export default function LeaderboardLoading() {
  return (
    <LogoLoader
      text="Loading global study rankings..."
      size={64}
      className="min-h-[70vh]"
    />
  );
}
