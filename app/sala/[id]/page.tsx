import { Suspense } from "react";
import Sala from "@/components/Sala";
import { Esqueleto } from "@/components/ui";

export const metadata = { title: "Sala ao vivo" };

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<Esqueleto linhas={6} />}>
      <Sala id={id} />
    </Suspense>
  );
}
