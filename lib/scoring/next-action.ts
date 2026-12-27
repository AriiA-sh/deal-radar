import type { DealStage } from "@/types";

export interface StageCadence {
  cadenceDays: number;
  nextAction: string;
}

export const STAGE_RULES: Record<DealStage, StageCadence> = {
  new_lead: { cadenceDays: 3, nextAction: "Initial call to assess needs" },
  needs_assessment: { cadenceDays: 3, nextAction: "Propose a suitable listing and share details" },
  file_proposed: { cadenceDays: 4, nextAction: "Arrange an in-person visit" },
  visited: { cadenceDays: 5, nextAction: "Gather visit feedback and address objections" },
  negotiation: { cadenceDays: 3, nextAction: "Follow up on price negotiation until the deal closes" },
  waiting: { cadenceDays: 5, nextAction: "Follow up on customer/owner response" },
  won: { cadenceDays: 30, nextAction: "Record the outcome and follow up after the sale" },
  lost: { cadenceDays: 60, nextAction: "Archive; review why the deal was lost" },
};

const NEGOTIATION_KEYWORDS = [
  "discount",
  "contract",
  "down payment",
  "installment",
  "negotiate",
  "bargain",
  "final price",
  "trade",
];

export function hasNegotiationSignal(
  notes: string,
  objection: string,
  stage: DealStage
): boolean {
  if (stage === "negotiation") return true;
  if (objection === "price") return true;
  const n = notes.replace(/\u200c/g, " ").toLowerCase();
  return NEGOTIATION_KEYWORDS.some((k) => n.includes(k));
}