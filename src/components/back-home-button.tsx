import Link from "next/link";
import { House } from "lucide-react";

export function BackHomeButton() {
  return (
    <Link href="/" aria-label="Về trang chủ" className="round-button home-button">
      <House aria-hidden="true" />
    </Link>
  );
}
