import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Manista Food Bali — Fresh Homemade Culinary",
  description:
    "Pesan pastel ayam sayur, risoles mayo spesial, snack box Bali, dan sambal matah homemade fresh langsung dari HP Anda. Pemesanan minimal H-1.",
  icons: {
    icon: "/images/logo-manista-food.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF7F2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakartaSans.variable}>
      <body className="min-h-screen bg-[#FAF7F2] text-[#231B16] antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}

