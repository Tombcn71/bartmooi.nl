import { RolluikCalculator } from "@/app/(offerte)/offerte-app/components/RolluikCalculator";
import { prijzenVoor } from "@/offerte/lib/server-prijzen";

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const prijzen = await prijzenVoor("rolluiken_matrix");
  return <RolluikCalculator startSlug={id} matrix={prijzen} />;
}
