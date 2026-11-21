import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Good Meals home">
        <img className="brand__logo" src="/assets/good-meals-logo-transparent-bg.png" alt="Good Meals" />
      </Link>
      <nav className="nav" aria-label="Primary navigation">
        <Link href="/#meals">Popular Meals</Link>
        <Link href="/#menu">Menú</Link>
        <Link href="/#plans">Planes</Link>
        <Link href="/#faq">Preguntas Frecuentes</Link>
        <Link href="/#contact">Contacto</Link>
      </nav>
      <Link className="nav-cta" href="/#plans">Empieza Ahora</Link>
    </header>
  );
}
