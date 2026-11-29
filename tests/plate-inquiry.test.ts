import test from "node:test";
import assert from "node:assert/strict";
import { addPortion, formatPlateInquiry, recipePlate, removePortion } from "../lib/meal-builder.ts";
import { appendPlateInquiry, CONTACT_MESSAGE_MAX_LENGTH } from "../lib/contact-message.ts";

test("the contact summary groups portions, totals grams and excludes removed ingredients", () => {
  let plate = recipePlate("pollo-caprese");
  plate = addPortion(plate, "rice");
  plate = removePortion(plate, "caprese");
  const summary = formatPlateInquiry(plate, "Mi plato personalizado");
  assert.ok(summary.startsWith("Me gustaría añadir este plato: Mi plato personalizado\n"));
  assert.ok(summary.includes("- Arroz blanco: 300 g (2 porciones de 150 g)"));
  assert.ok(summary.includes("- Pechuga de pollo: 150 g (1 porción de 150 g)"));
  assert.equal(summary.includes("Tomate y calabacín"), false);
  assert.equal(summary.match(/- Arroz blanco:/g)?.length, 1);
  assert.ok(summary.includes("Cantidades orientativas"));
});

test("adding a plate preserves the visitor's text and allows additional different plates", () => {
  const existing = "Hola, me interesan las entregas los martes.\n";
  const curry = formatPlateInquiry(recipePlate("pollo-al-curry"), "Pollo al curry");
  const salmon = formatPlateInquiry(recipePlate("salmon-y-papas"), "Salmón con papas");
  const first = appendPlateInquiry(existing, curry);
  assert.equal(first.status, "added");
  assert.equal(first.message, existing + "\n" + curry);
  const second = appendPlateInquiry(first.message, salmon);
  assert.equal(second.message, first.message + "\n\n" + salmon);
  assert.ok(second.message.length <= CONTACT_MESSAGE_MAX_LENGTH);
});

test("an empty message is prefilled and duplicate clicks do not duplicate a plate", () => {
  const summary = formatPlateInquiry(recipePlate("pollo-al-curry"), "Pollo al curry");
  const result = appendPlateInquiry("", summary);
  assert.equal(result.message, summary);
  assert.deepEqual(appendPlateInquiry(result.message, summary), { message: summary, status: "unchanged" });
  assert.equal(formatPlateInquiry([], "Plato vacío"), "");
  assert.deepEqual(appendPlateInquiry("Mi mensaje", ""), { message: "Mi mensaje", status: "unchanged" });
});

test("the form length limit never truncates a message or an ingredient list", () => {
  const summary = formatPlateInquiry(recipePlate("pollo-caprese"), "Pollo Caprese");
  const fitting = "a".repeat(CONTACT_MESSAGE_MAX_LENGTH - summary.length - 2);
  assert.equal(appendPlateInquiry(fitting, summary).message.length, CONTACT_MESSAGE_MAX_LENGTH);
  const tooLong = fitting + "b";
  assert.deepEqual(appendPlateInquiry(tooLong, summary), { message: tooLong, status: "full" });
});
