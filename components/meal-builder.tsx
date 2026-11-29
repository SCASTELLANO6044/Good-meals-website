"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import Link from "next/link";
import { meals } from "@/lib/meals";
import { addPortion, formatPlateInquiry, ingredientById, ingredients, MAX_PLATE_PORTIONS, plateAllergens, plateNutrition, recipeIngredients, recipePlate, removePortion, type IngredientCategory, type PlateItem } from "@/lib/meal-builder";
import { usePlateInquiry } from "@/components/plate-inquiry-provider";
import "./meal-builder.css";

function spriteStyle(sprite: number): CSSProperties {
  return { backgroundPosition: `${(sprite % 4) * 100 / 3}% ${Math.floor(sprite / 4) * 50}%` };
}
const format = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });
const categories: IngredientCategory[] = ["Bases", "Proteínas", "Verduras"];

export function MealBuilder() {
  const { addPlate } = usePlateInquiry();
  const [inquiryError, setInquiryError] = useState("");
  const [confirmation, setConfirmation] = useState<{ summary: string; key: number } | null>(null);
  const confirmationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirmationSequence = useRef(0);
  const [slug, setSlug] = useState(meals[0].slug);
  const [custom, setCustom] = useState(false);
  const [category, setCategory] = useState<IngredientCategory>("Bases");
  const [items, setItems] = useState<PlateItem[]>(() => recipePlate(meals[0].slug));
  const [replay, setReplay] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const plate = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const drag = useRef<{ ingredientId: string; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const meal = meals.find(item => item.slug === slug)!;
  const recipeIds = recipeIngredients[slug];
  const palette = custom ? ingredients.filter(item => item.category === category) : recipeIds.map(id => ingredientById[id]);
  const groups = ingredients.map(ingredient => ({ ingredient, count: items.filter(item => item.ingredientId === ingredient.id).length })).filter(group => group.count);
  const nutrition = plateNutrition(items);
  const allergens = plateAllergens(items);
  const title = custom ? "Tu plato a medida" : meal.name;
  const full = items.length >= MAX_PLATE_PORTIONS;
  const inquirySummary = formatPlateInquiry(items, title);
  const added = confirmation?.summary === inquirySummary;

  useEffect(() => () => {
    if (confirmationTimer.current) clearTimeout(confirmationTimer.current);
  }, []);

  function addPlateToContact() {
    if (!items.length) return;
    if (!addPlate(inquirySummary)) {
      setConfirmation(null);
      setInquiryError("El mensaje no tiene espacio para este plato. Acorta el texto del formulario y vuelve a añadirlo.");
      return;
    }
    setInquiryError("");
    setAnnouncement("Ingredientes y cantidades añadidos al mensaje de contacto. Revisa el texto antes de enviarlo.");
    setConfirmation({ summary: inquirySummary, key: ++confirmationSequence.current });
    if (confirmationTimer.current) clearTimeout(confirmationTimer.current);
    confirmationTimer.current = setTimeout(() => setConfirmation(null), 3000);
  }

  function chooseRecipe(nextSlug: string) {
    setSlug(nextSlug);
    setCustom(false);
    setItems(recipePlate(nextSlug));
    setReplay(value => value + 1);
    setAnnouncement(`${meals.find(item => item.slug === nextSlug)!.name}. Receta montada.`);
  }

  function addIngredient(ingredientId: string, position?: { x: number; y: number }) {
    if (full) { setAnnouncement(`El plato admite hasta ${MAX_PLATE_PORTIONS} porciones. Retira una para añadir otra.`); return; }
    setItems(current => addPortion(current, ingredientId, position));
    setAnnouncement(`${ingredientById[ingredientId].name}: una porción añadida. Valores nutricionales actualizados.`);
  }

  function removeIngredient(ingredientId: string) {
    setItems(current => removePortion(current, ingredientId));
    setAnnouncement(`${ingredientById[ingredientId].name}: una porción retirada. Valores nutricionales actualizados.`);
  }

  function pickIngredient(ingredientId: string) {
    if (custom || !items.some(item => item.ingredientId === ingredientId)) addIngredient(ingredientId);
    else removeIngredient(ingredientId);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, ingredientId: string) {
    if (event.button !== 0 || drag.current) return;
    suppressClick.current = false;
    drag.current = { ingredientId, x: event.clientX, y: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (ghost.current) ghost.current.style.backgroundPosition = String(spriteStyle(ingredientById[ingredientId].sprite).backgroundPosition);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current) return;
    if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 7) return;
    if (!current.moved) { current.moved = true; setDragging(true); resetPlate(); }
    if (ghost.current) {
      ghost.current.style.display = "block";
      ghost.current.style.transform = `translate(${event.clientX - 44}px, ${event.clientY - 44}px)`;
    }
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    const bounds = plate.current?.getBoundingClientRect();
    if (current?.moved) {
      suppressClick.current = true;
      if (bounds) {
        const x = (event.clientX - bounds.left) / bounds.width * 100;
        const y = (event.clientY - bounds.top) / bounds.height * 100;
        if (Math.hypot(x - 50, y - 50) <= 50) {
          if (custom || !items.some(item => item.ingredientId === current.ingredientId)) addIngredient(current.ingredientId, { x, y });
          else setAnnouncement("Este ingrediente ya está en la receta. Activa Crea tu plato para añadir más porciones.");
        } else setAnnouncement("Suelta el ingrediente dentro del plato para añadirlo.");
      }
    }
    cancelDrag();
  }

  function cancelDrag() {
    drag.current = null;
    setDragging(false);
    if (ghost.current) ghost.current.style.display = "none";
  }

  function movePlate(event: PointerEvent<HTMLDivElement>) {
    if (dragging || event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    plate.current?.style.setProperty("--plate-x", `${-((event.clientY - bounds.top) / bounds.height - .5) * 8}deg`);
    plate.current?.style.setProperty("--plate-y", `${((event.clientX - bounds.left) / bounds.width - .5) * 8}deg`);
  }

  function resetPlate() {
    plate.current?.style.setProperty("--plate-x", "0deg");
    plate.current?.style.setProperty("--plate-y", "0deg");
  }

  function renderPalette() {
    return <div className="meal-builder__ingredients" role="group" aria-label="Añade o retira ingredientes">
      <div className="meal-builder__ingredient-heading"><h3>{custom ? "Elige tus ingredientes" : "Los ingredientes"}</h3><span>{items.length} {items.length === 1 ? "porción" : "porciones"}</span></div>
      {custom && <div className="ingredient-categories" role="group" aria-label="Tipo de ingrediente">{categories.map(item => <button type="button" key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div>}
      <div className="meal-builder__ingredient-options">
        {palette.map(ingredient => {
          const count = items.filter(item => item.ingredientId === ingredient.id).length;
          return <button key={ingredient.id} type="button"
            className={`ingredient-choice${count ? " is-selected" : ""}`}
            aria-label={custom ? `Añadir ${ingredient.name}, ${ingredient.grams} g` : ingredient.name}
            aria-pressed={custom ? undefined : count > 0}
            onPointerDown={event => startDrag(event, ingredient.id)} onPointerMove={moveDrag} onPointerUp={finishDrag}
            onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}
            onClick={() => { if (suppressClick.current) { suppressClick.current = false; return; } pickIngredient(ingredient.id); }}>
            <span className="ingredient-choice__image" aria-hidden="true"><span className="ingredient-sprite" style={spriteStyle(ingredient.sprite)} /></span>
            <span>{ingredient.name}</span><small>{ingredient.grams} g · {Math.round(ingredient.nutrition.calories)} kcal</small>
            <span className="ingredient-choice__mark" aria-hidden="true">{custom ? count ? `×${count}` : "+" : count ? "✓" : "+"}</span>
          </button>;
        })}
      </div>
      <p className="meal-builder__hint">{custom ? "Arrastra al plato o toca para añadir una porción. Ajusta las cantidades en el resumen." : "Toca un ingrediente para añadirlo o retirarlo. También puedes arrastrarlo al plato."}</p>
      {full && <p className="meal-builder__hint">Máximo de {MAX_PLATE_PORTIONS} porciones. Retira una para seguir combinando.</p>}
    </div>;
  }

  return <section className={`meal-builder${custom ? " is-custom" : ""}`} id="kitchen" aria-labelledby="kitchen-heading">
    <div className="meal-builder__heading"><div><p className="eyebrow">La cocina de Good Meals</p><h2 id="kitchen-heading">Dentro de cada plato.</h2></div><p>Elige una receta o crea tu propia combinación. Añade ingredientes y descubre las calorías y los macros de tu plato.</p></div>
    <div className="meal-builder__toolbar">
      <div className="meal-builder__modes" role="group" aria-label="Modo del plato">
        <button type="button" aria-pressed={!custom} onClick={() => chooseRecipe(slug)}>Nuestras recetas</button>
        <button type="button" aria-pressed={custom} onClick={() => { setCustom(true); setAnnouncement("Plato personalizado. Combina ingredientes de todas las recetas."); }}>Crea tu plato</button>
      </div>
      <button className="meal-builder__clear" type="button" disabled={!items.length} onClick={() => { setItems([]); setAnnouncement("Plato vacío. Calorías y macros a cero."); }}>Vaciar plato</button>
    </div>
    <div className="meal-builder__workspace">
      <div className="meal-builder__assembly">
      <div className="meal-builder__recipes" role="group" aria-label={custom ? "Ingredientes disponibles" : "Elige una receta"}>
        {custom ? renderPalette() : <><h3>Nuestras recetas</h3>{meals.map(item => <button key={item.slug} type="button" className={`recipe-choice${slug === item.slug ? " is-selected" : ""}`} aria-pressed={slug === item.slug} onClick={() => chooseRecipe(item.slug)}>
          <img src={item.image} alt="" width={56} height={56} loading="lazy" /><span>{item.name}<small>{item.protein} de proteína</small></span><span className="recipe-choice__mark" aria-hidden="true">{slug === item.slug ? "✓" : "+"}</span>
        </button>)}</>}
      </div>
      <div className="meal-builder__center">
        <div className="meal-builder__scene" onPointerMove={movePlate} onPointerLeave={resetPlate} data-dragging={dragging || undefined}>
          <span className="meal-builder__table-word" aria-hidden="true">BUEN<br />PROVECHO.</span>
          <div className="meal-builder__plate" ref={plate} role="img" aria-label={`Vista ilustrativa de ${title}: ${groups.length ? groups.map(group => `${group.ingredient.name}, ${group.count} ${group.count === 1 ? "porción" : "porciones"}`).join(", ") : "plato vacío"}`}>
            <div className="meal-builder__plate-well" />
            {items.map((item, index) => {
              const ingredient = ingredientById[item.ingredientId];
              return <div key={`${replay}-${item.key}`} className="meal-builder__ingredient is-present" style={{ "--x": `${item.x}%`, "--y": `${item.y}%`, "--size": `${items.length > 5 ? Math.min(item.size, 43) : item.size}%`, "--angle": `${item.angle}deg`, "--delay": `${Math.min(index * 80, 240)}ms`, zIndex: ingredient.category === "Bases" ? 1 : ingredient.category === "Verduras" ? 2 : 3 } as CSSProperties}><span className="ingredient-sprite" style={spriteStyle(ingredient.sprite)} /></div>;
            })}
            {!items.length && <span className="meal-builder__empty">Tu plato empieza<br />con un ingrediente.</span>}
          </div>
          <div className="meal-builder__scene-bottom"><span>{dragging ? "Suelta dentro del plato" : "Hecho con buenos ingredientes."}</span><button type="button" disabled={custom && !items.length} onClick={() => { if (!custom) setItems(recipePlate(slug)); setReplay(value => value + 1); setAnnouncement(`${title}. Plato montado.`); }}><span aria-hidden="true">↻</span> {custom ? "Repetir montaje" : "Montar receta"}</button></div>
        </div>
        <div className="meal-builder__live-macros" aria-label="Nutrición estimada del plato"><strong>{Math.round(nutrition.calories)} <span>kcal estimadas</span></strong><span><b>{format.format(nutrition.protein)} g</b> proteína</span><span><b>{format.format(nutrition.carbs)} g</b> carbohidratos</span><span><b>{format.format(nutrition.fat)} g</b> grasas</span></div>
        {custom ? <p className="meal-builder__hint">Cada ingrediente suma una porción. Las cantidades y los valores son orientativos.</p> : renderPalette()}
      </div>
      </div>
      <aside className="meal-ticket" aria-label="Resumen del plato">
        <div className="meal-ticket__brand">GOOD MEALS<span>De nuestra cocina a tu mesa</span></div>
        <div className="meal-ticket__recipe" key={`${slug}-${custom}`}>
          <p>{custom ? "Tu combinación" : "Tu receta"}</p><h3>{title}</h3><p>{custom ? "Combina tus ingredientes favoritos y ajusta las porciones a tu gusto." : meal.description}</p>
          <div className="meal-ticket__rule" /><h4>En tu plato · {items.length} {items.length === 1 ? "porción" : "porciones"}</h4>
          <ul className="plate-portions">{groups.map(({ ingredient, count }) => <li key={ingredient.id}><div><strong>{ingredient.name}</strong><small>{ingredient.grams * count} g · {count} {count === 1 ? "porción" : "porciones"}</small></div><div className="portion-controls"><button type="button" aria-label={`Retirar una porción de ${ingredient.name}`} onClick={() => removeIngredient(ingredient.id)}>−</button><button type="button" disabled={full || !custom} aria-label={`Añadir una porción de ${ingredient.name}`} onClick={() => addIngredient(ingredient.id)}>+</button></div></li>)}</ul>
          {!items.length && <p>Añade ingredientes para empezar.</p>}
          <div className="meal-ticket__rule" /><h4>Totales estimados del plato</h4>
          <dl className="meal-ticket__nutrition"><div><dt>Energía</dt><dd>{Math.round(nutrition.calories)} kcal</dd></div><div><dt>Proteínas</dt><dd>{format.format(nutrition.protein)} g</dd></div><div><dt>Carbohidratos</dt><dd>{format.format(nutrition.carbs)} g</dd></div><div><dt>Grasas</dt><dd>{format.format(nutrition.fat)} g</dd></div></dl>
          <p className="meal-ticket__allergens">{items.length ? `Alérgenos de los ingredientes: ${allergens.length ? allergens.join(", ") : "ninguno declarado"}.` : "Sin ingredientes seleccionados."} Consulta posibles trazas con nuestro equipo.</p>
        </div>
        <button className="meal-ticket__link" type="button" disabled={!items.length} onClick={addPlateToContact} data-added={added || undefined}>
          <span key={added ? confirmation.key : "idle"} className={`meal-ticket__button-content${added ? " is-confirmed" : ""}`}>
            {added && <svg className="meal-ticket__check" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="m7 12 3 3 7-7" pathLength="1" /></svg>}
            {added ? "Añadido al mensaje" : "Añadir plato al mensaje"}
          </span>
        </button>
        {inquiryError && <p className="meal-ticket__inquiry-error" role="alert">{inquiryError} <a href="#contact">Ir al formulario</a>.</p>}
        {!custom && <Link className="meal-ticket__original" href={`/meals/${slug}`}>Ver receta original</Link>}
        <span className="meal-ticket__footnote">{custom ? "Combinación de prueba; consulta su disponibilidad con nuestro equipo." : "La ficha original conserva los valores de la receta de Good Meals."}</span>
        <details className="nutrition-method"><summary>Sobre estas estimaciones</summary><p>Porciones orientativas de alimentos cocinados, con valores de <a href="https://fdc.nal.usda.gov/download-datasets/" target="_blank" rel="noopener noreferrer">USDA FoodData Central</a>. Salsas, aceite y mezclas de verduras usan cantidades aproximadas. Para la merluza se utiliza una referencia de pescado blanco. No son los valores verificados de nuestras recetas.</p></details>
        <div className="meal-ticket__barcode" aria-hidden="true" />
      </aside>
    </div>
    <div ref={ghost} className="ingredient-sprite meal-builder__drag-ghost" aria-hidden="true" />
    <p className="meal-builder__sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
    <noscript><p>Activa JavaScript para montar los platos, o <a href="#meals">consulta nuestras comidas</a>.</p></noscript>
  </section>;
}
