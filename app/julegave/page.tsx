import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Julegavekort",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#7d0d1c" };

/**
 * /julegave: a private Christmas gift card film, printed as a QR code on a poster, so the address must never change.
 * Open to everyone, also while the pre-launch gate is on (PUBLIC_PAGES in proxy.ts). No autoplay: phones block video
 * with sound until it is tapped.
 */
export default function JulegavePage() {
  return (
    <div style={{ position: "fixed", inset: 0, background: "#7d0d1c", display: "grid", placeItems: "center" }}>
      <video
        src="/julegave/julegavekort.mp4"
        controls
        playsInline
        preload="metadata"
        style={{ display: "block", height: "100dvh", maxWidth: "100%", background: "#7d0d1c" }}
      />
    </div>
  );
}
