import type {
  Customer,
  MatchReason,
  MatchScoreResult,
  Property,
} from "@/types";

interface FactorSpec {
  key: string;
  label: string;
  weight: number;
}

const FACTORS: FactorSpec[] = [
  { key: "budget", label: "Budget", weight: 30 },
  { key: "area", label: "Area", weight: 25 },
  { key: "size", label: "Size", weight: 15 },
  { key: "bedrooms", label: "Bedrooms", weight: 10 },
  { key: "parking", label: "Parking", weight: 10 },
  { key: "features", label: "Requirements", weight: 10 },
];

function budgetValue(customer: Customer, property: Property): [number, string] {
  const min = customer.budget_min;
  const max = customer.budget_max;
  if (!max && !min) return [0.6, "Budget not specified"];
  const price = property.price;
  if (price >= min && price <= max) return [1, "Within budget"];
  if (min > 0 && price < min && price >= min * 0.9)
    return [0.5, "Slightly below expected range"];
  if (max > 0 && price > max && price <= max * 1.1)
    return [0.6, "Slightly above budget"];
  return [0.15, "Out of budget"];
}

function areaValue(customer: Customer, property: Property): [number, string] {
  const wanted = customer.areas.map((a) => a.trim()).filter(Boolean);
  if (wanted.length === 0) return [0.6, "No preferred area specified"];
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");
  const hit = wanted.find(
    (w) => norm(w) === norm(property.area) || norm(w) === norm(property.neighborhood)
  );
  if (hit) return [1, `Matching area (${hit})`];
  const partial = wanted.find(
    (w) => norm(property.area).includes(norm(w)) || norm(property.neighborhood).includes(norm(w))
  );
  if (partial) return [0.8, `Near the requested area (${partial})`];
  return [0, `Outside the requested areas`];
}

function sizeValue(customer: Customer, property: Property): [number, string] {
  const wantMin = customer.min_area_m2;
  if (!wantMin) return [0.6, "No minimum size specified"];
  if (property.area_m2 >= wantMin) return [1, `${property.area_m2} m2 (>= ${wantMin})`];
  if (property.area_m2 >= wantMin * 0.9)
    return [0.7, `${property.area_m2} m2, slightly below requested`];
  return [0.2, `${property.area_m2} m2, below requested (${wantMin})`];
}

function bedroomsValue(customer: Customer, property: Property): [number, string] {
  const want = customer.bedrooms;
  if (!want) return [0.6, "Bedrooms not specified"];
  if (property.bedrooms >= want) return [1, `${property.bedrooms} bedroom${property.bedrooms === 1 ? "" : "s"}`];
  return [0, `${property.bedrooms} bedroom${property.bedrooms === 1 ? "" : "s"} instead of ${want}`];
}

function parkingValue(customer: Customer, property: Property): [number, string] {
  if (!customer.parking_required) return [1, "Parking not required"];
  return property.parking ? [1, "Has parking"] : [0, "No parking (required)"];
}

function featuresValue(customer: Customer, property: Property): [number, string] {
  const musts = customer.must_haves.map((m) => m.trim()).filter(Boolean);
  if (musts.length === 0) return [1, "No specific requirements"];
  const norm = (s: string) => s.replace(/\s+/g, "");
  const feats = property.features.map(norm);
  const hit = musts.filter((m) => feats.includes(norm(m)));
  const ratio = hit.length / musts.length;
  const detail =
    ratio === 1
      ? "All requirements met"
      : hit.length > 0
        ? `Requirements met: ${hit.join(", ")}`
        : "No requirements met";
  return [ratio, detail];
}

export function computeMatchScore(
  customer: Customer,
  property: Property
): MatchScoreResult {
  const reasons: MatchReason[] = [];
  let weighted = 0;

  for (const f of FACTORS) {
    let pair: [number, string];
    switch (f.key) {
      case "budget":
        pair = budgetValue(customer, property);
        break;
      case "area":
        pair = areaValue(customer, property);
        break;
      case "size":
        pair = sizeValue(customer, property);
        break;
      case "bedrooms":
        pair = bedroomsValue(customer, property);
        break;
      case "parking":
        pair = parkingValue(customer, property);
        break;
      default:
        pair = featuresValue(customer, property);
    }
    weighted += f.weight * pair[0];
    reasons.push({ key: f.key, label: f.label, value: pair[0], detail: pair[1] });
  }

  return {
    customer_id: customer.id,
    property_id: property.id,
    score: Math.round(weighted),
    reasons,
  };
}

export function rankProperties(
  customer: Customer,
  properties: Property[]
): MatchScoreResult[] {
  return properties
    .map((p) => computeMatchScore(customer, p))
    .sort((a, b) => b.score - a.score);
}