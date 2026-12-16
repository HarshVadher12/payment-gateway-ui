import { describe, expect, it } from "vitest";
import { buildSampleTransactions, getDemoExamples } from "./demoData";
import { validateForm } from "./validation";

describe("demo data", () => {
  it("every example fills a fully valid form", () => {
    const now = new Date();
    for (const example of getDemoExamples(now)) {
      expect(validateForm(example.values, now), example.id).toEqual({});
    }
  });

  it("sample history stores no full card numbers", () => {
    const json = JSON.stringify(buildSampleTransactions());
    expect(json).not.toMatch(/\d{12,}/);
  });
});
