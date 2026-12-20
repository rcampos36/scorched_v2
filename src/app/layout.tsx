import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/contexts/CartContext";
import { ProductSelectionProvider } from "@/contexts/ProductSelectionContext";
import ConsoleSuppressor from "@/components/ConsoleSuppressor";
import ErrorBoundary from "@/components/ErrorBoundary";

export const metadata: Metadata = {
  title: "Scorched Fabrics — Custom T-shirts, Hoodies & Apparel",
  description: "Create your own custom t-shirts, hoodies and crewnecks. Preview artwork, choose your colors and request a print quote from Scorched Fabrics.",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#211911",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ErrorBoundary>
          <ConsoleSuppressor />
          <CartProvider>
            <ProductSelectionProvider>
              {children}
            </ProductSelectionProvider>
          </CartProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
