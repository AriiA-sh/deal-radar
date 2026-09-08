export type Intent = "buy" | "rent";

export type DealStage =
  | "new_lead"
  | "needs_assessment"
  | "file_proposed"
  | "visited"
  | "negotiation"
  | "waiting"
  | "won"
  | "lost";

export type PropertyStatus =
  | "available"
  | "reserved"
  | "sold"
  | "rented"
  | "inactive";

export type InteractionType = "call" | "visit" | "meeting" | "message";

export type InteractionOutcome = "positive" | "neutral" | "negative";

export type Objection =
  | "price"
  | "location"
  | "condition"
  | "legal"
  | "other"
  | "none";

export interface Customer {
  id: string;
  owner_user_id: string;
  name: string;
  phone: string | null;
  intent: Intent;
  budget_min: number;
  budget_max: number;
  areas: string[];
  property_type: string;
  min_area_m2: number | null;
  bedrooms: number | null;
  parking_required: boolean;
  must_haves: string[];
  deal_stage: DealStage;
  score: number;
  last_interaction_at: string | null;
  created_at: string;
}

export interface Property {
  id: string;
  owner_user_id: string;
  title: string;
  area: string;
  neighborhood: string;
  price: number;
  area_m2: number;
  bedrooms: number;
  floor: number | null;
  parking: boolean;
  age_years: number;
  features: string[];
  status: PropertyStatus;
  created_at: string;
}

export interface AiSignals {
  sentiment: "positive" | "neutral" | "negative";
  objection: Objection;
  buying_signal: number;
  next_action: string;
  confidence: number;
}

export interface Interaction {
  id: string;
  user_id: string;
  customer_id: string;
  property_id: string | null;
  type: InteractionType;
  outcome: InteractionOutcome;
  objection: Objection;
  notes: string;
  ai_signals: AiSignals | null;
  created_at: string;
}

export interface MatchScoreResult {
  customer_id: string;
  property_id: string;
  score: number;
  reasons: MatchReason[];
}

export interface MatchReason {
  key: string;
  label: string;
  value: number;
  detail: string;
}

export interface ScoreFactor {
  key: string;
  label: string;
  weight: number;
  value: number;
  detail: string;
}

export interface DealScoreResult {
  customer_id: string;
  score: number;
  factors: ScoreFactor[];
  next_action: string;
  stage_hint: DealStage;
}

export interface TaskRow {
  id: string;
  user_id: string;
  customer_id: string | null;
  property_id: string | null;
  title: string;
  priority: string;
  due_date: string | null;
  status: string;
  source: string;
}

export type TodayCardKind =
  | "near_closing"
  | "burning"
  | "hot_property"
  | "overdue_followup"
  | "open_objection";

export interface TodayCard {
  kind: TodayCardKind;
  title: string;
  customer_id?: string;
  property_id?: string;
  intensity: number;
  reasons: string[];
  next_action: string;
}
