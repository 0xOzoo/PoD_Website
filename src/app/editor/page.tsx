import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { EditorShell } from "@/components/editor/editor-shell";

export const metadata: Metadata = {
  title: "Éditeur — Créez votre poster | POD Posters",
};

export default function EditorPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen">
        <EditorShell />
      </main>
    </>
  );
}
