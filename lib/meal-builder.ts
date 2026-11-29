import reference from "./nutrition-reference.json" with { type: "json" };

export type Nutrition = { calories: number; protein: number; carbs: number; fat: number };
export type IngredientCategory = "Bases" | "Proteínas" | "Verduras";
export type Ingredient = { id: string; name: string; sprite: number; category: IngredientCategory; grams: number; nutrition: Nutrition; allergens: string[] };
export type PlateItem = { key: number; ingredientId: string; x: number; y: number; angle: number; size: number };
type ReferenceId = keyof typeof reference.foods;

// Illustrative cooked portions, not Good Meals' kitchen specifications.
// Components are [USDA SR Legacy FDC ID, grams]; blends include assumed oil.
// Cod is the white-fish proxy for hake. Existing recipe totals are untouched.
function portion(components: [ReferenceId, number][]) {
  return components.reduce((result, [id, grams]) => {
    const food = reference.foods[id];
    result.grams += grams;
    for (const key of ["calories", "protein", "carbs", "fat"] as const) result.nutrition[key] += food[key] * grams / 100;
    return result;
  }, { grams: 0, nutrition: { calories: 0, protein: 0, carbs: 0, fat: 0 } });
}

function ingredient(id: string, name: string, sprite: number, category: IngredientCategory, components: [ReferenceId, number][], allergens: string[] = []): Ingredient {
  return { id, name, sprite, category, ...portion(components), allergens };
}

export const ingredients: Ingredient[] = [
  ingredient("rice", "Arroz blanco", 0, "Bases", [["168878", 150]]),
  ingredient("potatoes", "Papas al horno", 1, "Bases", [["170093", 145], ["171413", 5]]),
  ingredient("pasta", "Pasta penne", 2, "Bases", [["169737", 150]], ["Gluten"]),
  ingredient("chicken", "Pechuga de pollo", 3, "Proteínas", [["171477", 150]]),
  ingredient("salmon", "Salmón", 4, "Proteínas", [["175168", 150]], ["Pescado"]),
  ingredient("hake", "Merluza al horno", 5, "Proteínas", [["171956", 145], ["171413", 5]], ["Pescado"]),
  ingredient("beef", "Ternera molida", 6, "Proteínas", [["171794", 150]]),
  ingredient("broccoli", "Brócoli asado", 7, "Verduras", [["169967", 95], ["171413", 5]]),
  ingredient("vegetables", "Verduras salteadas", 8, "Verduras", [["170110", 40], ["170001", 25], ["170394", 30], ["171413", 5]]),
  ingredient("caprese", "Tomate y calabacín", 9, "Verduras", [["169292", 55], ["170457", 40], ["171413", 5]]),
  ingredient("curry", "Pollo con salsa curry", 10, "Proteínas", [["171477", 120], ["170859", 35], ["170001", 25], ["171265", 15], ["171413", 5]], ["Leche"]),
  ingredient("tuna", "Boloñesa de atún", 11, "Proteínas", [["173709", 100], ["170054", 65], ["170001", 15], ["170394", 15], ["171413", 5]], ["Pescado"]),
];
export const ingredientById: Record<string, Ingredient> = Object.fromEntries(ingredients.map(item => [item.id, item]));
export const recipeIngredients: Record<string, string[]> = {
  "pollo-al-curry": ["rice", "curry"], "salmon-y-papas": ["potatoes", "vegetables", "salmon"],
  "pasta-a-la-bolonesa-de-atun": ["pasta", "tuna"], "merluza-y-brocoli": ["broccoli", "hake"],
  "ternera-molida-y-verduras": ["rice", "vegetables", "beef"], "pollo-caprese": ["rice", "caprese", "chicken"],
};
const recipePositions: Record<string, [number, number, number, number]> = {
  rice: [43, 57, 76, -12], potatoes: [37, 61, 65, -16], pasta: [47, 53, 90, -12],
  vegetables: [35, 41, 52, -24], caprese: [35, 39, 58, -18], broccoli: [35, 54, 65, -20],
  chicken: [62, 45, 62, 20], salmon: [61, 43, 64, 20], hake: [61, 46, 67, 18],
  beef: [63, 44, 64, 14], curry: [62, 42, 66, 12], tuna: [53, 47, 66, 8],
};
export const MAX_PLATE_PORTIONS = 12;

export function recipePlate(slug: string): PlateItem[] {
  return (recipeIngredients[slug] ?? []).map((ingredientId, key) => {
    const [x, y, size, angle] = recipePositions[ingredientId];
    return { key, ingredientId, x, y, size, angle };
  });
}

export function plateNutrition(items: PlateItem[]): Nutrition {
  return items.reduce((totals, item) => {
    const food = ingredientById[item.ingredientId];
    if (food) for (const key of ["calories", "protein", "carbs", "fat"] as const) totals[key] += food.nutrition[key];
    return totals;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
}

export function plateAllergens(items: PlateItem[]): string[] {
  return [...new Set(items.flatMap(item => ingredientById[item.ingredientId]?.allergens ?? []))].sort();
}

export function addPortion(items: PlateItem[], ingredientId: string, position?: { x: number; y: number }): PlateItem[] {
  if (!ingredientById[ingredientId] || items.length >= MAX_PLATE_PORTIONS) return items;
  const key = Math.max(-1, ...items.map(item => item.key)) + 1;
  const [defaultX, defaultY, defaultSize, angle] = recipePositions[ingredientId];
  const repeat = items.filter(item => item.ingredientId === ingredientId).length;
  const x = position?.x ?? defaultX + (repeat % 3 - 1) * 8;
  const y = position?.y ?? defaultY + (repeat % 2 ? 8 : -5);
  return [...items, { key, ingredientId, x: Math.max(25, Math.min(75, x)), y: Math.max(25, Math.min(75, y)), size: Math.min(defaultSize, 55), angle: angle + repeat * 12 }];
}

export function removePortion(items: PlateItem[], ingredientId: string): PlateItem[] {
  const index = items.findLastIndex(item => item.ingredientId === ingredientId);
  return index < 0 ? items : items.filter((_, itemIndex) => itemIndex !== index);
}

export function formatPlateInquiry(items: PlateItem[], title: string): string {
  const groups = ingredients.map(ingredient => ({ ingredient, count: items.filter(item => item.ingredientId === ingredient.id).length })).filter(group => group.count);
  if (!groups.length) return "";
  return [
    `Me gustaría añadir este plato: ${title}`,
    "Ingredientes y cantidades:",
    ...groups.map(({ ingredient, count }) => `- ${ingredient.name}: ${ingredient.grams * count} g (${count} ${count === 1 ? "porción" : "porciones"} de ${ingredient.grams} g)`),
    "Cantidades orientativas del configurador.",
  ].join("\n");
}
