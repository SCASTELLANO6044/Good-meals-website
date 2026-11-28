import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { meals } from "@/lib/meals";
import { SiteHeader } from "@/components/site-header";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() { return meals.map(({ slug }) => ({ slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const meal = meals.find(item => item.slug === slug);
  if (!meal) notFound();
  return { title: meal.name, description: meal.description };
}

export default async function MealPage({ params }: Props) {
  const { slug } = await params;
  const meal = meals.find(item => item.slug === slug);
  if (!meal) notFound();
  const related = meals.filter(item => item.slug !== slug).slice(0, 3);
  return <>
    <SiteHeader />
    <main>
      <section className="meal-detail section-pad">
        <div className="meal-detail__image meal-photo" role="img" aria-label={meal.name} style={{ backgroundImage: `url('${meal.image}')` }} />
        <div>
          <p className="eyebrow">Popular Meals</p>
          <div className="label-row">{meal.labels.map(label => <span key={label}>{label}</span>)}</div>
          <h1>{meal.name}</h1>
          <p className="hero__lede">{meal.description}</p>
          <div className="nutrition-grid">
            {[["Calorías", meal.calories], ["Proteína", meal.protein], ["Carbohidratos", meal.carbs], ["Grasas", meal.fat]].map(([label, value]) =>
              <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
          </div>
          <Link className="button button--primary" href="/#plans">Añadir a mi plan</Link>
        </div>
      </section>
      <section className="section-pad">
        <div className="detail-layout">
          <article className="detail-panel"><h2>Ingredientes</h2><ul>{meal.ingredients.map(item => <li key={item}>{item}</li>)}</ul></article>
          <div className="detail-panel"><h2>Calentado</h2><p>{meal.heating}</p><h3>Alergenos</h3><p>{meal.allergens.length ? meal.allergens.join(", ") : "No hay alérgenos en la lista de ingredientes."}</p></div>
        </div>
      </section>
      <section className="section-pad">
        <div className="section-heading"><p className="eyebrow">Reseñas de clientes</p><h2>Los que lo han probado dicen</h2></div>
        <div className="review-strip">
          <blockquote>&quot;Rico, saciante, y los macros son justo lo que necesitaba.&quot;</blockquote>
          <blockquote>&quot;¡Sabor increible!&quot;</blockquote>
          <blockquote>&quot;La decisión más fácil de agregar a mi plan cada semana.&quot;</blockquote>
        </div>
      </section>
      <section className="section-pad">
        <div className="section-heading"><p className="eyebrow">Comidas relacionadas</p><h2>Construye el resto de tu plan.</h2></div>
        <div className="related-grid">{related.map(item =>
          <Link key={item.slug} className="related-card" href={`/meals/${item.slug}`}>
            <span className="related-card__image meal-photo" style={{ backgroundImage: `url('${item.image}')` }} />
            <strong>{item.name}</strong><small>{item.calories} cal / {item.protein} protein</small>
          </Link>)}
        </div>
      </section>
    </main>
  </>;
}
