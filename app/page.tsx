import type { Metadata } from "next";
import HomeScrollExperience from "@/components/home/HomeScrollExperience";

export const metadata: Metadata = {
  title: "Watchlify — YouTube Playlists into Structured Courses",
  description:
    "Turn YouTube playlists into distraction-free courses. Track progress, take timestamped notes, build daily study streaks, and finish what you start.",
  alternates: {
    canonical: "/",
  },
};

const highlights = [
  {
    number: "01",
    title: "Zero-Distraction Player",
    subtitle: "No clickbait sidebars, no infinite shorts",
    description:
      "YouTube is built to distract you with recommendations. Watchlify strips away comments, ads, and suggested feeds — leaving only you, your video, and your course syllabus.",
  },
  {
    number: "02",
    title: "Timestamped Notes & AI Tutor",
    subtitle: "Synced to the exact second of the lesson",
    description:
      "Take rich notes tied to video timestamps. Click any timestamp to jump right back to that concept. Stuck on a difficult topic? Ask the AI tutor for an instant explanation.",
  },
  {
    number: "03",
    title: "Curated Paths & Tree Explorer",
    subtitle: "Playlists organized as collapsible folders",
    description:
      "Combine multiple playlists and single videos into custom learning paths. Uses a VS Code-style tree explorer so you can collapse 50-video playlists and sequence your study roadmap.",
  },
  {
    number: "04",
    title: "Auto-Resume & Daily Streaks",
    subtitle: "Never wonder where you left off",
    description:
      "Your exact second is saved per video across devices. Set a daily goal (15–60 min), watch your streak fire grow on the GitHub-style heatmap, and stay consistent with email reminders.",
  },
];

const faqs = [
  {
    q: "Is Watchlify really 100% free?",
    a: "Yes, Watchlify is completely free to use. There are no paywalls, hidden fees, or credit cards required. Just sign in with your Google account and start organizing your learning.",
  },
  {
    q: "Does this replace my YouTube account?",
    a: "No. Watchlify uses YouTube's official embed player. The creators still get their video views, but you get a clean, focused environment free from toxic comments, shorts, and algorithmic rabbit holes.",
  },
  {
    q: "What happens to my study notes?",
    a: "All your notes are tied to the exact second of the video and securely saved in the cloud. You can revisit them anytime, click timestamps to jump back to that moment, or export all notes to Markdown/text for offline revision.",
  },
  {
    q: "Can I combine multiple playlists and standalone videos?",
    a: "Yes! Watchlify's Learning Paths feature lets you create custom sequences. Playlists appear as clean collapsible folders (like folders in VS Code) alongside individual videos, so you can build complete curriculum roadmaps.",
  },
  {
    q: "How does the study streak and daily goal work?",
    a: "You set a daily target (e.g. 15 or 30 minutes). Every time you watch lessons on Watchlify, your active study time is automatically logged. Reach your goal each day to build your streak on the contribution heatmap.",
  },
];

export default function Home() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  };

  return (
    <main className="home-shell">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <HomeScrollExperience highlights={highlights} faqs={faqs} />
    </main>
  );
}
