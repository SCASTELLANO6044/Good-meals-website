import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return <><SiteHeader /><main className="section-pad"><h1>Página no encontrada</h1><p>No encontramos la página que buscas.</p><Link className="button button--primary" href="/">Volver a Good Meals</Link></main></>;
}
