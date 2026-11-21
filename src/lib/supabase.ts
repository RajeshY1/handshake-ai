import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey, {
  auth: { persistSession: false },
});

const API_URL = `${url}/functions/v1/handshake-api`;
const headers = () => ({
  Authorization: `Bearer ${anonKey}`,
  "Content-Type": "application/json",
});

export interface SalesTwinConfig {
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
  knowledge_docs: { name: string; type: string; size: number }[];
  compliance_soc2: boolean;
  compliance_net60: boolean;
  compliance_custom_sla: boolean;
  compliance_eu_residency: boolean;
}

export interface Deal {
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
  proposed_final_price: number | null;
  discount_pct: number | null;
  created_at: string;
  updated_at: string;
}

export interface Negotiation {
  id: string;
  deal_id: string;
  stage: string;
  status: string;
  proposed_price: number | null;
  discount_pct: number | null;
  outcome: string;
  unresolved_conditions: string[];
  created_at: string;
  messages?: NegotiationMessage[];
}

export interface NegotiationMessage {
  id: string;
  negotiation_id: string;
  agent_role: string;
  stage: string;
  content: string;
  created_at: string;
}

export interface ComplianceCheck {
  id: string;
  deal_id: string;
  requirement: string;
  result: string;
  notes: string;
  created_at: string;
}

export interface HumanHandoff {
  id: string;
  deal_id: string;
  ai_summary: string;
  unresolved_conditions: string[];
  status: string;
  reviewer_notes: string;
  created_at: string;
  updated_at: string;
}

async function apiCall<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...headers(), ...(options.headers || {}) },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Deals
  createDeal: (body: Partial<Deal>) =>
    apiCall<Deal>("/api/deals", { method: "POST", body: JSON.stringify(body) }),
  getDeals: () => apiCall<Deal[]>("/api/deals"),
  getDeal: (id: string) => apiCall<Deal>(`/api/deals/${id}`),

  // Negotiations
  startNegotiation: (deal_id: string) =>
    apiCall<{ negotiation_id: string; deal_id: string; outcome: string; proposed_price: number; discount_pct: number; stage: string }>(
      "/api/negotiations/start", { method: "POST", body: JSON.stringify({ deal_id }) }
    ),
  getNegotiation: (id: string) =>
    apiCall<Negotiation>(`/api/negotiations/${id}`),
  counteroffer: (id: string, buyer_price: number) =>
    apiCall<{ accepted: boolean; proposed_price: number; discount_pct?: number; reason?: string }>(
      `/api/negotiations/${id}/counteroffer`, { method: "POST", body: JSON.stringify({ buyer_price }) }
    ),
  approveNegotiation: (id: string) =>
    apiCall<{ status: string }>(`/api/negotiations/${id}/approve`, { method: "POST", body: JSON.stringify({}) }),
  rejectNegotiation: (id: string, reason: string) =>
    apiCall<{ status: string }>(`/api/negotiations/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }),

  // Sales Twin
  getConfig: () => apiCall<SalesTwinConfig>("/api/sales-twin/configuration"),
  updateConfig: (body: Partial<SalesTwinConfig>) =>
    apiCall<SalesTwinConfig>("/api/sales-twin/configuration", { method: "PUT", body: JSON.stringify(body) }),
};

// Direct Supabase table helpers for reads
export const db = {
  getDeals: () => supabase.from("deals").select("*").order("created_at", { ascending: false }),
  getDeal: (id: string) => supabase.from("deals").select("*").eq("id", id).maybeSingle(),
  getNegotiationsForDeal: (dealId: string) =>
    supabase.from("negotiations").select("*").eq("deal_id", dealId).order("created_at", { ascending: false }),
  getNegotiation: (id: string) => supabase.from("negotiations").select("*").eq("id", id).maybeSingle(),
  getMessages: (negId: string) =>
    supabase.from("negotiation_messages").select("*").eq("negotiation_id", negId).order("created_at"),
  getCompliance: (dealId: string) =>
    supabase.from("compliance_checks").select("*").eq("deal_id", dealId).order("created_at"),
  getHandoffs: () => supabase.from("human_handoffs").select("*, deals(*)").order("created_at", { ascending: false }),
  getHandoffForDeal: (dealId: string) =>
    supabase.from("human_handoffs").select("*").eq("deal_id", dealId).maybeSingle(),
  getAuditLogs: () => supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(50),
};
