import assert from "node:assert";

/** Index into an array, failing the test instead of yielding `undefined` when the element is missing. */
export const elementAt = <T>(items: readonly T[], index: number): T => {
  const item = items[index];
  assert.ok(item !== undefined, `expected an element at index ${index} of ${items.length}`);
  return item;
};
