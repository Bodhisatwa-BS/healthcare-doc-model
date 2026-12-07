import type { Metadata } from "next";
import { Toaster } from "sonner";

import { AppShell } from "@/components/shell/app-shell";
import { StoreProvider } from "@/lib/store";

import "./globals.css";

export const metadata: Metadata = {
  title: "docmodel · Private document model (dummy UI)",
  description: "Walk-through of the healthcare document model POC, end to end, on mock data.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans">
        <StoreProvider>
          <AppShell>{children}</AppShell>
          <Toaster position="bottom-right" richColors closeButton duration={4500} />
        </StoreProvider>
      </body>
    </html>
  );
}
