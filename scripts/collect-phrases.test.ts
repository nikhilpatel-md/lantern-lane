import { expect, test } from "vitest";
import { writePhrases } from "./collect-phrases";

test("writes voice-phrases.json", () => {
  expect(writePhrases()).toBeGreaterThan(50);
});
