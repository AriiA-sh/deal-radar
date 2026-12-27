import { z } from "zod";

export const customerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().trim().optional().nullable(),
  intent: z.enum(["buy", "rent"]).default("buy"),
  budget_min: z.coerce.number().min(0).default(0),
  budget_max: z.coerce.number().min(0).default(0),
  areas: z.array(z.string().trim().min(1)).default([]),
  property_type: z.string().trim().min(1).default("apartment"),
  min_area_m2: z.coerce.number().int().min(0).optional().nullable(),
  bedrooms: z.coerce.number().int().min(0).optional().nullable(),
  parking_required: z.boolean().default(false),
  must_haves: z.array(z.string().trim().min(1)).default([]),
  deal_stage: z
    .enum([
      "new_lead",
      "needs_assessment",
      "file_proposed",
      "visited",
      "negotiation",
      "waiting",
      "won",
      "lost",
    ])
    .default("new_lead"),
});

export const propertySchema = z.object({
  title: z.string().min(1, "Title is required"),
  area: z.string().trim().default(""),
  neighborhood: z.string().trim().default(""),
  price: z.coerce.number().min(0).default(0),
  area_m2: z.coerce.number().min(0).default(0),
  bedrooms: z.coerce.number().int().min(0).default(0),
  floor: z.coerce.number().int().optional().nullable(),
  parking: z.boolean().default(false),
  age_years: z.coerce.number().min(0).default(0),
  features: z.array(z.string().trim().min(1)).default([]),
  status: z
    .enum(["available", "reserved", "sold", "rented", "inactive"])
    .default("available"),
});

export const interactionSchema = z.object({
  customer_id: z.string().uuid(),
  property_id: z.string().uuid().optional().nullable(),
  type: z.enum(["call", "visit", "meeting", "message"]),
  outcome: z.enum(["positive", "neutral", "negative"]),
  objection: z
    .enum(["price", "location", "condition", "legal", "other", "none"])
    .default("none"),
  notes: z.string().trim().max(2000).default(""),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, "At least 6 characters"),
  name: z.string().trim().optional(),
  mode: z.enum(["login", "signup"]).default("login"),
});
