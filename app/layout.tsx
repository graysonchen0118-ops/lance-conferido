import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import "./globals.css";
import { Provedor } from "@/lib/loja";
import Casca from "@/components/Casca";
import { Toasts } from "@/components/ui";

const lexend = Lexend({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Lance Conferido: robô de pregão eletrônico", template: "%s · Lance Conferido" },
  description: "Entra na sala de disputa, lê itens, melhor lance, posição, tempo e fase, dá o lance que o sistema decidir e só marca aceito quando o portal registrou.",
};

export const viewport: Viewport = { themeColor: "#0b1020" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={lexend.className}>
        <Provedor>
          <Casca>{children}</Casca>
          <Toasts />
        </Provedor>
      </body>
    </html>
  );
}
