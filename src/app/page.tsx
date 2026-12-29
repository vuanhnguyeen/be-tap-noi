import { Heart } from "lucide-react";
import { HomeHeaderActions } from "@/components/home-header-actions";
import { HomeMascot } from "@/components/home-mascot";
import { MusicPill } from "@/components/music-switch";
import { SkyBackdrop } from "@/components/sky-backdrop";
import { TopicGrid } from "@/components/topic-grid";
import { TOPICS } from "@/data/topics";

const TITLE = "Ken Tập Nói";

export default function HomePage() {
  return (
    <main className="screen home">
      <SkyBackdrop />

      <header className="topbar">
        <h1 className="rainbow-title" aria-label={TITLE}>
          {TITLE.split("").map((letter, index) => (
            <span key={index} aria-hidden="true" style={{ animationDelay: `${index * 90}ms` }}>
              {letter === " " ? " " : letter}
            </span>
          ))}
        </h1>
        <HomeHeaderActions />
      </header>

      <section className="home-body" aria-label="Chọn chủ đề">
        <HomeMascot />
        <TopicGrid topics={TOPICS} />
      </section>

      <footer className="home-footer">
        <MusicPill />
        <span><Heart size={15} aria-hidden="true" /> Cùng ba mẹ, Ken học thật vui.</span>
      </footer>
    </main>
  );
}
