import Link from "next/link";
import { House } from "lucide-react";
import { Mascot } from "@/components/mascot";
import { SkyBackdrop } from "@/components/sky-backdrop";

type EmptyStateProps = {
  title: string;
  description: string;
};

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <main className="screen empty-state">
      <SkyBackdrop />
      <section className="empty-state-card">
        <Mascot mood="talking" className="empty-state-mascot" />
        <h2>{title}</h2>
        <p>{description}</p>
        <Link href="/" className="chunky-button chunky-button--blue">
          <House aria-hidden="true" /> Về trang chủ
        </Link>
      </section>
    </main>
  );
}
