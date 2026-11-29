import test from "node:test";
import assert from "node:assert/strict";
import { addPortion, ingredients, MAX_PLATE_PORTIONS, plateAllergens, plateNutrition, recipeIngredients, recipePlate, removePortion, type PlateItem } from "../lib/meal-builder.ts";

test("an empty plate has zero calories and macros", () => {
  assert.deepEqual(plateNutrition([]), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  assert.deepEqual(plateAllergens([]), []);
});

test("150 g rice and 150 g cooked chicken use sourced cooked-weight estimates", () => {
  const items = addPortion(addPortion([], "rice"), "chicken");
  const totals = plateNutrition(items);
  assert.equal(totals.calories, 442.5);
  assert.ok(Math.abs(totals.protein - 50.565) < .0001);
  assert.ok(Math.abs(totals.carbs - 42.255) < .0001);
  assert.ok(Math.abs(totals.fat - 5.775) < .0001);
  const riceOnly = plateNutrition(removePortion(items, "chicken"));
  for (const [key, expected] of Object.entries({ calories: 195, protein: 4.035, carbs: 42.255, fat: .42 })) {
    assert.ok(Math.abs(riceOnly[key as keyof typeof riceOnly] - expected) < .0001);
  }
});

test("repeated portions add nutrition and removal subtracts just one portion", () => {
  let items = addPortion([], "rice");
  items = addPortion(items, "rice");
  assert.equal(plateNutrition(items).calories, 390);
  items = removePortion(items, "rice");
  assert.equal(items.length, 1);
  assert.equal(plateNutrition(items).calories, 195);
  assert.equal(plateNutrition(removePortion(items, "rice")).calories, 0);
});

test("allergens follow current ingredients, deduplicate fish, and clear on removal", () => {
  let items = ["rice", "pasta", "curry", "salmon", "tuna"].reduce((plate, id) => addPortion(plate, id), [] as PlateItem[]);
  assert.deepEqual(plateAllergens(items), ["Gluten", "Leche", "Pescado"]);
  items = removePortion(items, "salmon");
  assert.ok(plateAllergens(items).includes("Pescado"));
  items = removePortion(items, "tuna");
  assert.deepEqual(plateAllergens(items), ["Gluten", "Leche"]);
});

test("recipe presets contain valid portions with unique identities", () => {
  for (const slug of Object.keys(recipeIngredients)) {
    const items = recipePlate(slug);
    assert.equal(new Set(items.map(item => item.key)).size, items.length);
    assert.equal(items.length, recipeIngredients[slug].length);
    assert.ok(plateNutrition(items).calories > 0);
  }
  assert.equal(ingredients.length, 12);
});

test("custom drops keep their position, clamp to the plate, and never mutate presets", () => {
  const preset = recipePlate("pollo-caprese");
  const before = structuredClone(preset);
  const dropped = addPortion(preset, "salmon", { x: 35, y: 65 });
  assert.deepEqual({ x: dropped.at(-1)!.x, y: dropped.at(-1)!.y }, { x: 35, y: 65 });
  const edge = addPortion(dropped, "broccoli", { x: -20, y: 150 });
  assert.equal(edge.at(-1)!.x, 25);
  assert.equal(edge.at(-1)!.y, 75);
  assert.deepEqual(preset, before);
  assert.equal(new Set(edge.map(item => item.key)).size, edge.length);
});

test("full plates and unknown ingredients are ignored without corrupting totals", () => {
  let items: PlateItem[] = [];
  for (let i = 0; i < MAX_PLATE_PORTIONS; i++) items = addPortion(items, "rice");
  assert.equal(addPortion(items, "chicken"), items);
  assert.equal(addPortion([], "unknown").length, 0);
  assert.equal(items.length, MAX_PLATE_PORTIONS);
  assert.equal(plateNutrition(items).calories, 195 * MAX_PLATE_PORTIONS);
});
