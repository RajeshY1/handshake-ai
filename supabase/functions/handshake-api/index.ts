import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface SalesTwinConfig {
  id: string;
  company_name: string;
  product_name: string;
  product_description: string;
  value_propositions: string[];
  min_contract_price: number;
  max_discount: number;
  pricing_models: string[];
  min_seat_count: number;
  payment_terms: string;
  contract_duration: string;
  sla_capabilities: string[];
  supported_integrations: string[];
  list_price_per_seat: number;
  compliance_soc2: boolean;
  compliance_net60: boolean;
  compliance_custom_sla: boolean;
  compliance_eu_residency: boolean;
}

interface DealRow {
  id: string;
  deal_id: string;
  customer_company: string;
  requested_seats: number;
  target_budget: number;
  req_soc2: boolean;
  req_net60: boolean;
  req_custom_sla: boolean;
  req_eu_residency: boolean;
  technical_requirements: string;
  status: string;
}

interface RequirementCheck {
  requirement: string;
  requested: boolean;
  result: "VERIFIED" | "NOT SUPPORTED" | "HUMAN REVIEW REQUIRED";
  notes: string;
}

const STAGES = [
  "connection",
  "discovery",
  "requirement_matching",
  "compliance_verification",
  "pricing_proposal",
  "buyer_counteroffer",
  "seller_response",
  "outcome",
] as const;

function genDealId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `HS-${s}`;
}

function fmtMoney(n: number): string {
  return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

/** Server-side pricing validation: enforces min price and max discount. */
function validatePricing(
  listPricePerSeat: number,
  seats: number,
  proposedPrice: number,
  minContractPrice: number,
  maxDiscount: number
): { valid: boolean; discountPct: number; reason?: string } {
  const listTotal = listPricePerSeat * seats;
  const discountPct = listTotal > 0 ? ((listTotal - proposedPrice) / listTotal) * 100 : 0;
  if (proposedPrice < minContractPrice) {
    return { valid: false, discountPct, reason: `Below minimum contract price ${fmtMoney(minContractPrice)}` };
  }
  if (discountPct > maxDiscount) {
    return { valid: false, discountPct, reason: `Discount ${discountPct.toFixed(1)}% exceeds maximum ${maxDiscount}%` };
  }
  return { valid: true, discountPct };
}

/** Verify compliance of buyer requirements against seller capabilities. */
function checkCompliance(cfg: SalesTwinConfig, deal: DealRow): RequirementCheck[] {
  const checks: RequirementCheck[] = [];
  const reqs: { key: keyof SalesTwinConfig; label: string; req: boolean }[] = [
    { key: "compliance_soc2", label: "SOC2 Type II", req: deal.req_soc2 },
    { key: "compliance_net60", label: "Net-60 Payment Terms", req: deal.req_net60 },
    { key: "compliance_custom_sla", label: "Custom SLA", req: deal.req_custom_sla },
    { key: "compliance_eu_residency", label: "EU Data Residency", req: deal.req_eu_residency },
  ];
  for (const r of reqs) {
    if (!r.req) continue;
    const supported = cfg[r.key] as boolean;
    checks.push({
      requirement: r.label,
      requested: true,
      result: supported ? "VERIFIED" : "NOT SUPPORTED",
      notes: supported
        ? `${cfg.company_name} supports ${r.label}.`
        : `${cfg.company_name} does not currently support ${r.label}. Human review required.`,
    });
  }
  return checks;
}

/** Deterministic negotiation simulator: generates buyer & seller agent messages. */
function simulateNegotiation(
  cfg: SalesTwinConfig,
  deal: DealRow,
  compliance: RequirementCheck[]
): { messages: { agent_role: string; stage: string; content: string }[]; proposedPrice: number; discountPct: number; outcome: string; unresolved: string[] } {
  const messages: { agent_role: string; stage: string; content: string }[] = [];
  const listTotal = cfg.list_price_per_seat * deal.requested_seats;
  const unresolved: string[] = [];
  const unsupportedReqs = compliance.filter((c) => c.result === "NOT SUPPORTED");

  // Stage 1: connection
  messages.push({
    agent_role: "buyer",
    stage: "connection",
    content: `[DEMO MODE] Buyer Procurement Agent for ${deal.customer_company} connecting to seller A2A negotiation channel. Agent ID: BUYER-${deal.deal_id}. Ready to begin discovery.`,
  });
  messages.push({
    agent_role: "seller",
    stage: "connection",
    content: `[DEMO MODE] Sales Twin for ${cfg.company_name} connected. Agent ID: SELLER-${deal.deal_id}. Awaiting buyer requirements.`,
  });

  // Stage 2: discovery
  const reqList: string[] = [];
  if (deal.req_soc2) reqList.push("SOC2 Type II compliance");
  if (deal.req_net60) reqList.push("Net-60 payment terms");
  if (deal.req_custom_sla) reqList.push("custom SLA terms");
  if (deal.req_eu_residency) reqList.push("EU data residency");
  messages.push({
    agent_role: "buyer",
    stage: "discovery",
    content: `[DEMO MODE] ${deal.customer_company} requires ${deal.requested_seats} seats. Target budget: ${fmtMoney(deal.target_budget)}. Requirements: ${reqList.join(", ") || "none specified"}.${deal.technical_requirements ? " Technical requirements: " + deal.technical_requirements : ""}`,
  });
  messages.push({
    agent_role: "seller",
    stage: "discovery",
    content: `[DEMO MODE] Received. ${cfg.product_name} is ${cfg.product_description} Evaluating fit for ${deal.requested_seats} seats at a ${fmtMoney(deal.target_budget)} budget envelope.`,
  });

  // Stage 3: requirement matching
  messages.push({
    agent_role: "seller",
    stage: "requirement_matching",
    content: `[DEMO MODE] Requirement match analysis: ${cfg.value_propositions.join("; ")}. Min seats supported: ${cfg.min_seat_count}. Integration support: ${cfg.supported_integrations.join(", ")}.`,
  });
  messages.push({
    agent_role: "buyer",
    stage: "requirement_matching",
    content: `[DEMO MODE] Acknowledged. Proceeding to compliance verification before commercial discussion.`,
  });

  // Stage 4: compliance verification
  const compSummary = compliance.map((c) => `${c.requirement}: ${c.result}`).join("; ");
  messages.push({
    agent_role: "seller",
    stage: "compliance_verification",
    content: `[DEMO MODE] Compliance verification results — ${compSummary || "No specific requirements flagged."}`,
  });
  if (unsupportedReqs.length > 0) {
    for (const u of unsupportedReqs) {
      unresolved.push(`${u.requirement} not supported — requires human review.`);
    }
    messages.push({
      agent_role: "buyer",
      stage: "compliance_verification",
      content: `[DEMO MODE] Note: ${unsupportedReqs.map((u) => u.requirement).join(", ")} not verified. Flagging for human review. Proceeding to pricing under the assumption these may be waived or addressed post-handoff.`,
    });
  } else {
    messages.push({
      agent_role: "buyer",
      stage: "compliance_verification",
      content: `[DEMO MODE] All requested compliance items verified. Proceeding to pricing discussion.`,
    });
  }

  // Stage 5: pricing proposal (seller)
  let proposedPrice = listTotal;
  const validation = validatePricing(cfg.list_price_per_seat, deal.requested_seats, proposedPrice, cfg.min_contract_price, cfg.max_discount);
  // If list price too low vs min, adjust up to min
  if (proposedPrice < cfg.min_contract_price) proposedPrice = cfg.min_contract_price;
  messages.push({
    agent_role: "seller",
    stage: "pricing_proposal",
    content: `[DEMO MODE] Initial proposal: ${deal.requested_seats} seats at list price ${fmtMoney(cfg.list_price_per_seat)}/seat = ${fmtMoney(proposedPrice)}. Contract duration: ${cfg.contract_duration}. Payment terms: ${cfg.payment_terms}.`,
  });

  // Stage 6: buyer counteroffer
  const buyerOffer = Math.min(deal.target_budget, proposedPrice);
  const buyerValidation = validatePricing(cfg.list_price_per_seat, deal.requested_seats, buyerOffer, cfg.min_contract_price, cfg.max_discount);
  messages.push({
    agent_role: "buyer",
    stage: "buyer_counteroffer",
    content: `[DEMO MODE] Counteroffer: ${deal.customer_company} can accept ${fmtMoney(buyerOffer)} (target budget). Requesting alignment to our budget envelope. ${buyerValidation.valid ? "" : "Note: this is below seller minimum — requesting best possible terms."}`,
  });

  // Stage 7: seller response — negotiate toward a price within guardrails
  let finalPrice = proposedPrice;
  const maxAllowedDiscount = (proposedPrice * cfg.max_discount) / 100;
  const floorPrice = proposedPrice - maxAllowedDiscount;
  if (buyerOffer >= floorPrice) {
    finalPrice = Math.max(buyerOffer, cfg.min_contract_price);
  } else if (buyerOffer >= cfg.min_contract_price) {
    // Meet buyer halfway between floor and buyer offer if buyer below floor but above min
    finalPrice = Math.round((floorPrice + buyerOffer) / 2);
    finalPrice = Math.max(finalPrice, cfg.min_contract_price);
  } else {
    // Buyer below min — seller holds at min
    finalPrice = cfg.min_contract_price;
    unresolved.push(`Buyer budget ${fmtMoney(deal.target_budget)} below seller minimum ${fmtMoney(cfg.min_contract_price)}.`);
  }
  const finalValidation = validatePricing(cfg.list_price_per_seat, deal.requested_seats, finalPrice, cfg.min_contract_price, cfg.max_discount);
  // Enforce: never go below min or exceed max discount
  if (!finalValidation.valid) {
    finalPrice = Math.max(cfg.min_contract_price, Math.round(floorPrice));
  }
  const finalDiscount = proposedPrice > 0 ? ((proposedPrice - finalPrice) / proposedPrice) * 100 : 0;

  messages.push({
    agent_role: "seller",
    stage: "seller_response",
    content: `[DEMO MODE] Best and final offer: ${fmtMoney(finalPrice)} (discount ${finalDiscount.toFixed(1)}% off list). This is within authorized pricing boundaries (max discount ${cfg.max_discount}%, min contract ${fmtMoney(cfg.min_contract_price)}).`,
  });

  // Stage 8: outcome
  const withinBudget = finalPrice <= deal.target_budget;
  const outcome = withinBudget ? "pre_agreed" : "budget_exceeded";

  messages.push({
    agent_role: "buyer",
    stage: "outcome",
    content: withinBudget
      ? `[DEMO MODE] Accepted. ${deal.customer_company} agrees to ${fmtMoney(finalPrice)} for ${deal.requested_seats} seats. Proceeding to human handoff for final sales review.`
      : `[DEMO MODE] The proposed price of ${fmtMoney(finalPrice)} exceeds our budget of ${fmtMoney(deal.target_budget)}. We cannot pre-agree at this price. Escalating to human handoff for manual review.`,
  });
  messages.push({
    agent_role: "seller",
    stage: "outcome",
    content: `[DEMO MODE] Negotiation concluded with status: ${outcome}. Final proposed price: ${fmtMoney(finalPrice)}. Unresolved conditions: ${unresolved.length ? unresolved.join(" ") : "none"}. Generating human handoff record.`,
  });

  return { messages, proposedPrice: finalPrice, discountPct: finalDiscount, outcome, unresolved };
}

function generateAISummary(deal: DealRow, cfg: SalesTwinConfig, proposedPrice: number, discountPct: number, compliance: RequirementCheck[], unresolved: string[]): string {
  const verified = compliance.filter((c) => c.result === "VERIFIED").map((c) => c.requirement);
  const notSupported = compliance.filter((c) => c.result === "NOT SUPPORTED").map((c) => c.requirement);
  return `AI Negotiation Summary — Deal ${deal.deal_id}. ${deal.customer_company} requested ${deal.requested_seats} seats with a target budget of ${fmtMoney(deal.target_budget)}. The Sales Twin for ${cfg.company_name} negotiated a final proposed price of ${fmtMoney(proposedPrice)} (${discountPct.toFixed(1)}% discount). Compliance: ${verified.length ? verified.join(", ") + " verified" : "none requested"}${notSupported.length ? "; " + notSupported.join(", ") + " not supported" : ""}. ${unresolved.length ? "Unresolved: " + unresolved.join(" ") : "All conditions resolved."} Human approval required before final commitment.`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/functions\/v1\/handshake-api/, "").replace(/^\/handshake-api/, "");
  const method = req.method;

  try {
    // POST /api/deals  (create deal)
    if (path === "/api/deals" && method === "POST") {
      const body = await req.json();
      const { customer_company, requested_seats, target_budget, req_soc2, req_net60, req_custom_sla, req_eu_residency, technical_requirements } = body;
      if (!customer_company || !requested_seats || !target_budget) {
        return json({ error: "Missing required fields: customer_company, requested_seats, target_budget" }, 400);
      }
      const dealId = genDealId();
      const { data, error } = await supabase.from("deals").insert({
        deal_id: dealId,
        customer_company,
        requested_seats: Number(requested_seats),
        target_budget: Number(target_budget),
        req_soc2: !!req_soc2,
        req_net60: !!req_net60,
        req_custom_sla: !!req_custom_sla,
        req_eu_residency: !!req_eu_residency,
        technical_requirements: technical_requirements || "",
        status: "draft",
      }).select().single();
      if (error) return json({ error: error.message }, 500);
      await supabase.from("audit_logs").insert({ entity_type: "deal", entity_id: dealId, action: "deal_created", details: { customer_company } });
      return json(data);
    }

    // GET /api/deals
    if (path === "/api/deals" && method === "GET") {
      const { data, error } = await supabase.from("deals").select("*").order("created_at", { ascending: false });
      if (error) return json({ error: error.message }, 500);
      return json(data);
    }

    // GET /api/deals/:id
    const dealMatch = path.match(/^\/api\/deals\/(.+)$/);
    if (dealMatch && method === "GET") {
      const id = dealMatch[1];
      const { data, error } = await supabase.from("deals").select("*").or(`id.eq.${id},deal_id.eq.${id}`).maybeSingle();
      if (error) return json({ error: error.message }, 500);
      if (!data) return json({ error: "Deal not found" }, 404);
      return json(data);
    }

    // POST /api/negotiations/start
    if (path === "/api/negotiations/start" && method === "POST") {
      const body = await req.json();
      const { deal_id } = body;
      if (!deal_id) return json({ error: "deal_id required" }, 400);

      const { data: deal, error: dealErr } = await supabase.from("deals").select("*").eq("id", deal_id).maybeSingle();
      if (dealErr || !deal) return json({ error: "Deal not found" }, 404);

      // Prevent duplicate active negotiations
      const { data: existing } = await supabase.from("negotiations").select("*").eq("deal_id", deal_id).eq("status", "active").maybeSingle();
      if (existing) return json({ error: "Active negotiation already exists for this deal", negotiation_id: existing.id }, 409);

      const { data: cfg } = await supabase.from("sales_twin_config").select("*").order("created_at").limit(1).maybeSingle();
      if (!cfg) return json({ error: "Sales Twin not configured" }, 400);

      const compliance = checkCompliance(cfg, deal);
      // Clear old compliance checks and insert fresh
      await supabase.from("compliance_checks").delete().eq("deal_id", deal_id);
      if (compliance.length > 0) {
        await supabase.from("compliance_checks").insert(compliance.map((c) => ({ deal_id, requirement: c.requirement, result: c.result, notes: c.notes })));
      }

      const sim = simulateNegotiation(cfg, deal, compliance);

      const { data: neg, error: negErr } = await supabase.from("negotiations").insert({
        deal_id,
        stage: "outcome",
        status: "completed",
        proposed_price: sim.proposedPrice,
        discount_pct: sim.discountPct,
        outcome: sim.outcome,
        unresolved_conditions: sim.unresolved,
      }).select().single();
      if (negErr) return json({ error: negErr.message }, 500);

      await supabase.from("negotiation_messages").insert(sim.messages.map((m) => ({
        negotiation_id: neg.id,
        agent_role: m.agent_role,
        stage: m.stage,
        content: m.content,
      })));

      // Update deal
      const newStatus = sim.outcome === "pre_agreed" ? "pre_agreed" : "needs_review";
      await supabase.from("deals").update({
        status: newStatus,
        proposed_final_price: sim.proposedPrice,
        discount_pct: sim.discountPct,
        updated_at: new Date().toISOString(),
      }).eq("id", deal_id);

      // Create human handoff
      const aiSummary = generateAISummary(deal, cfg, sim.proposedPrice, sim.discountPct, compliance, sim.unresolved);
      await supabase.from("human_handoffs").insert({
        deal_id,
        ai_summary: aiSummary,
        unresolved_conditions: sim.unresolved,
        status: "pending",
      });

      await supabase.from("audit_logs").insert({ entity_type: "negotiation", entity_id: neg.id, action: "negotiation_started", details: { deal_id, outcome: sim.outcome } });

      return json({ negotiation_id: neg.id, deal_id, outcome: sim.outcome, proposed_price: sim.proposedPrice, discount_pct: sim.discountPct, stage: "outcome" });
    }

    // GET /api/negotiations/:id
    const negMatch = path.match(/^\/api\/negotiations\/(.+)$/);
    if (negMatch && method === "GET") {
      const id = negMatch[1];
      const { data: neg, error } = await supabase.from("negotiations").select("*").eq("id", id).maybeSingle();
      if (error || !neg) return json({ error: "Negotiation not found" }, 404);
      const { data: messages } = await supabase.from("negotiation_messages").select("*").eq("negotiation_id", id).order("created_at");
      return json({ ...neg, messages });
    }

    // POST /api/negotiations/:id/counteroffer
    const counterMatch = path.match(/^\/api\/negotiations\/(.+)\/counteroffer$/);
    if (counterMatch && method === "POST") {
      const id = counterMatch[1];
      const body = await req.json();
      const { buyer_price } = body;
      if (!buyer_price) return json({ error: "buyer_price required" }, 400);
      const { data: neg } = await supabase.from("negotiations").select("*").eq("id", id).maybeSingle();
      if (!neg) return json({ error: "Negotiation not found" }, 404);
      const { data: deal } = await supabase.from("deals").select("*").eq("id", neg.deal_id).maybeSingle();
      const { data: cfg } = await supabase.from("sales_twin_config").select("*").order("created_at").limit(1).maybeSingle();
      if (!deal || !cfg) return json({ error: "Missing deal or config" }, 400);

      const buyerVal = Number(buyer_price);
      const listTotal = cfg.list_price_per_seat * deal.requested_seats;
      const maxDiscountAmt = (listTotal * cfg.max_discount) / 100;
      const floor = Math.max(cfg.min_contract_price, listTotal - maxDiscountAmt);
      // Seller accepts buyer price if >= floor, else holds at floor
      const finalPrice = buyerVal >= floor ? buyerVal : floor;
      const val = validatePricing(cfg.list_price_per_seat, deal.requested_seats, finalPrice, cfg.min_contract_price, cfg.max_discount);
      if (!val.valid) {
        await supabase.from("negotiation_messages").insert({
          negotiation_id: id, agent_role: "seller", stage: "seller_response",
          content: `[DEMO MODE] Counteroffer of ${fmtMoney(buyerVal)} rejected — ${val.reason}. Holding at ${fmtMoney(floor)}.`,
        });
        return json({ accepted: false, proposed_price: floor, reason: val.reason });
      }
      const discount = listTotal > 0 ? ((listTotal - finalPrice) / listTotal) * 100 : 0;
      await supabase.from("negotiation_messages").insert([
        { negotiation_id: id, agent_role: "buyer", stage: "buyer_counteroffer", content: `[DEMO MODE] Counteroffer submitted: ${fmtMoney(buyerVal)}.` },
        { negotiation_id: id, agent_role: "seller", stage: "seller_response", content: `[DEMO MODE] Counteroffer accepted. Final price: ${fmtMoney(finalPrice)} (${discount.toFixed(1)}% discount).` },
      ]);
      await supabase.from("negotiations").update({ proposed_price: finalPrice, discount_pct: discount, outcome: "pre_agreed", stage: "outcome" }).eq("id", id);
      await supabase.from("deals").update({ status: "pre_agreed", proposed_final_price: finalPrice, discount_pct: discount, updated_at: new Date().toISOString() }).eq("id", neg.deal_id);
      await supabase.from("human_handoffs").update({ status: "pending", updated_at: new Date().toISOString() }).eq("deal_id", neg.deal_id);
      return json({ accepted: true, proposed_price: finalPrice, discount_pct: discount });
    }

    // POST /api/negotiations/:id/approve
    const approveMatch = path.match(/^\/api\/negotiations\/(.+)\/approve$/);
    if (approveMatch && method === "POST") {
      const id = approveMatch[1];
      const { data: neg } = await supabase.from("negotiations").select("*").eq("id", id).maybeSingle();
      if (!neg) return json({ error: "Negotiation not found" }, 404);
      await supabase.from("deals").update({ status: "approved", updated_at: new Date().toISOString() }).eq("id", neg.deal_id);
      await supabase.from("human_handoffs").update({ status: "approved", updated_at: new Date().toISOString() }).eq("deal_id", neg.deal_id);
      await supabase.from("audit_logs").insert({ entity_type: "handoff", entity_id: neg.deal_id, action: "deal_approved", details: {} });
      return json({ status: "approved" });
    }

    // POST /api/negotiations/:id/reject
    const rejectMatch = path.match(/^\/api\/negotiations\/(.+)\/reject$/);
    if (rejectMatch && method === "POST") {
      const id = rejectMatch[1];
      const body = await req.json().catch(() => ({}));
      const reason = body?.reason || "";
      const { data: neg } = await supabase.from("negotiations").select("*").eq("id", id).maybeSingle();
      if (!neg) return json({ error: "Negotiation not found" }, 404);
      await supabase.from("deals").update({ status: "rejected", updated_at: new Date().toISOString() }).eq("id", neg.deal_id);
      await supabase.from("human_handoffs").update({ status: "rejected", reviewer_notes: reason, updated_at: new Date().toISOString() }).eq("deal_id", neg.deal_id);
      await supabase.from("audit_logs").insert({ entity_type: "handoff", entity_id: neg.deal_id, action: "deal_rejected", details: { reason } });
      return json({ status: "rejected" });
    }

    // GET /api/sales-twin/configuration
    if (path === "/api/sales-twin/configuration" && method === "GET") {
      const { data, error } = await supabase.from("sales_twin_config").select("*").order("created_at").limit(1).maybeSingle();
      if (error) return json({ error: error.message }, 500);
      return json(data);
    }

    // PUT /api/sales-twin/configuration
    if (path === "/api/sales-twin/configuration" && method === "PUT") {
      const body = await req.json();
      const { data: existing } = await supabase.from("sales_twin_config").select("id").order("created_at").limit(1).maybeSingle();
      // Server-side validation of pricing guardrails
      if (body.min_contract_price !== undefined && Number(body.min_contract_price) < 0) {
        return json({ error: "min_contract_price must be >= 0" }, 400);
      }
      if (body.max_discount !== undefined && (Number(body.max_discount) < 0 || Number(body.max_discount) > 100)) {
        return json({ error: "max_discount must be between 0 and 100" }, 400);
      }
      const update = {
        company_name: body.company_name,
        product_name: body.product_name,
        product_description: body.product_description,
        value_propositions: body.value_propositions,
        min_contract_price: body.min_contract_price !== undefined ? Number(body.min_contract_price) : undefined,
        max_discount: body.max_discount !== undefined ? Number(body.max_discount) : undefined,
        pricing_models: body.pricing_models,
        min_seat_count: body.min_seat_count !== undefined ? Number(body.min_seat_count) : undefined,
        payment_terms: body.payment_terms,
        contract_duration: body.contract_duration,
        sla_capabilities: body.sla_capabilities,
        supported_integrations: body.supported_integrations,
        compliance_soc2: body.compliance_soc2,
        compliance_net60: body.compliance_net60,
        compliance_custom_sla: body.compliance_custom_sla,
        compliance_eu_residency: body.compliance_eu_residency,
        list_price_per_seat: body.list_price_per_seat !== undefined ? Number(body.list_price_per_seat) : undefined,
        knowledge_docs: body.knowledge_docs,
        updated_at: new Date().toISOString(),
      };
      // Remove undefined keys
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(update)) if (v !== undefined) clean[k] = v;

      if (existing) {
        const { data, error } = await supabase.from("sales_twin_config").update(clean).eq("id", existing.id).select().single();
        if (error) return json({ error: error.message }, 500);
        await supabase.from("audit_logs").insert({ entity_type: "sales_twin", entity_id: existing.id, action: "config_updated", details: {} });
        return json(data);
      } else {
        const { data, error } = await supabase.from("sales_twin_config").insert(clean).select().single();
        if (error) return json({ error: error.message }, 500);
        return json(data);
      }
    }

    return json({ error: "Not found", path }, 404);
  } catch (err) {
    return json({ error: err.message }, 500);
  }
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
