import Link from "next/link";
import type { Meal } from "@/lib/meals";

export function MealCard({ meal }: { meal: Meal }) {
  return (
    <article className="meal-card" data-reveal>
      <Link className="meal-card__image meal-photo" href={`/meals/${meal.slug}`}
        aria-label={`Ver ${meal.name}`} style={{ backgroundImage: `url('${meal.image}')` }} />
      <div className="meal-card__body">
        <div className="label-row">{meal.labels.map(label => <span key={label}>{label}</span>)}</div>
        <h3>{meal.name}</h3>
        <p>{meal.description}</p>
        <div className="macro-row"><span>{meal.calories} Calorías</span><span>{meal.protein} Proteína</span></div>
        <Link className="text-link" href={`/meals/${meal.slug}`}>Ver Comída</Link>
      </div>
    </article>
  );
}
