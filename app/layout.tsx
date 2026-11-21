import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Good Meals | Subscripción semanal de comidas hechas por nuestros chefs",
    template: "%s | Good Meals",
  },
  description: "Good Meals is a premium meal-prep subscription for fresh, chef-made weekly deliveries you can manage as easily as streaming.",
  icons: { icon: "/assets/good-meals-logo-transparent-bg.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
