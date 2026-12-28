import type { Metadata } from "next";
import { AlbumClient } from "@/components/album-client";

export const metadata: Metadata = {
  title: "Album sticker | Ken Tập Nói",
  description: "Ken dán sticker kiếm được vào tranh trang trại và đại dương.",
};

export default function AlbumPage() {
  return <AlbumClient />;
}
