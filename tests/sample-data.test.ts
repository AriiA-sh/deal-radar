import { describe, expect, it } from "vitest";
import sampleData from "@/lib/sample-data.json";

describe("sample-data", () => {
  it("has unique property and customer keys", () => {
    const propertyKeys = sampleData.properties.map((property) => property.key);
    const customerKeys = sampleData.customers.map((customer) => customer.key);
    expect(new Set(propertyKeys).size).toBe(propertyKeys.length);
    expect(new Set(customerKeys).size).toBe(customerKeys.length);
  });

  it("references only existing customers and properties from interactions", () => {
    const propertyKeys = new Set(sampleData.properties.map((property) => property.key));
    const customerKeys = new Set(sampleData.customers.map((customer) => customer.key));

    for (const interaction of sampleData.interactions) {
      expect(customerKeys.has(interaction.customer)).toBe(true);
      if (interaction.property !== null) {
        expect(propertyKeys.has(interaction.property)).toBe(true);
      }
      expect(interaction.daysAgo).toBeGreaterThanOrEqual(0);
    }
  });

  it("keeps USD demo prices in a realistic range", () => {
    const prices = sampleData.properties.map((property) => property.price);
    expect(Math.min(...prices)).toBeGreaterThan(100_000);
    expect(Math.max(...prices)).toBeLessThan(5_000_000);
    for (const customer of sampleData.customers) {
      expect(customer.budget_max).toBeGreaterThanOrEqual(customer.budget_min);
    }
  });
});
