import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "CargoShare — Ship Smarter, Share Space",
  description: "The logistics marketplace for shared container booking. Small exporters discover and book unused cargo space in real-time.",
  keywords: "logistics, cargo, container, shipping, export, import, marketplace, freight",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#132D3B',
                color: '#F0F2F5',
                border: '1px solid #2B2F33',
                borderRadius: '2px',
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
