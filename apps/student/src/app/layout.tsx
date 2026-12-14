import { AppConnectivity } from "@launchpad/ui";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "../components/shell";
import "../index.css";
import "../student-theme.css";
import "../reference-theme.css";
import "../onboarding-theme.css";
import "../student-redesign.css";

import "@launchpad/ui/glass.css";

export const metadata: Metadata = { manifest: "/manifest.webmanifest", icons: { icon: "/launchpad-192.png", apple: "/launchpad-192.png" }, title: "Launchpad - TechSpace", description: "Launchpad — your universe, your events, your community." };
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning><body><AppConnectivity /><AppShell>{children}</AppShell></body></html>;
}
