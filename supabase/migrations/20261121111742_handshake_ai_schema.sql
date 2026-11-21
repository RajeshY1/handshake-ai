/*
# Handshake AI - A2A Negotiation CRM Schema

## Overview
Single-tenant schema (no auth) for Handshake AI, an Agent-to-Agent B2B negotiation CRM.
Stores Sales Twin configuration, customer deals, negotiation sessions, agent messages,
compliance checks, human handoffs, and audit logs.

## New Tables
1. sales_twin_config - Seller AI Sales Twin configuration (singleton row)
2. deals - Customer deals with requirements
3. negotiations - Negotiation sessions tied to a deal
4. negotiation_messages - Agent transcript messages
5. compliance_checks - Per-requirement compliance verification results
6. human_handoffs - Human handoff records for pre-agreed deals
7. audit_logs - Audit trail for all actions

## Security
- RLS enabled on all tables.
- Single-tenant: TO anon, authenticated with USING(true) / WITH CHECK(true)
  because the app has no sign-in screen and data is intentionally shared.
- Grants: SELECT, INSERT, UPDATE, DELETE to anon, authenticated on all tables.
- service_role granted for edge function server-side operations.

## Notes
- All timestamps use timestamptz with DEFAULT now().
- JSONB used for flexible structured fields (requirements, capabilities, transcripts).
- deal_id is a human-readable unique identifier (HS-XXXXXX).
*/

CREATE TABLE IF NOT EXISTS sales_twin_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL DEFAULT 'Handshake Technologies',
  product_name text NOT NULL DEFAULT 'Handshake AI',
  product_description text NOT NULL DEFAULT '',
  value_propositions jsonb NOT NULL DEFAULT '[]'::jsonb,
  min_contract_price numeric NOT NULL DEFAULT 50000,
  max_discount numeric NOT NULL DEFAULT 15,
  pricing_models jsonb NOT NULL DEFAULT '["Per-seat","Annual flat"]'::jsonb,
  min_seat_count int NOT NULL DEFAULT 1,
  payment_terms text NOT NULL DEFAULT 'Net-30',
  contract_duration text NOT NULL DEFAULT '12 months',
  sla_capabilities jsonb NOT NULL DEFAULT '[]'::jsonb,
  supported_integrations jsonb NOT NULL DEFAULT '[]'::jsonb,
  knowledge_docs jsonb NOT NULL DEFAULT '[]'::jsonb,
  compliance_soc2 boolean NOT NULL DEFAULT true,
  compliance_net60 boolean NOT NULL DEFAULT false,
  compliance_custom_sla boolean NOT NULL DEFAULT true,
  compliance_eu_residency boolean NOT NULL DEFAULT false,
  list_price_per_seat numeric NOT NULL DEFAULT 400,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id text UNIQUE NOT NULL,
  customer_company text NOT NULL,
  requested_seats int NOT NULL,
  target_budget numeric NOT NULL,
  req_soc2 boolean NOT NULL DEFAULT false,
  req_net60 boolean NOT NULL DEFAULT false,
  req_custom_sla boolean NOT NULL DEFAULT false,
  req_eu_residency boolean NOT NULL DEFAULT false,
  technical_requirements text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  proposed_final_price numeric,
  discount_pct numeric,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS negotiations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  stage text NOT NULL DEFAULT 'connection',
  status text NOT NULL DEFAULT 'active',
  proposed_price numeric,
  discount_pct numeric,
  outcome text NOT NULL DEFAULT 'pending',
  unresolved_conditions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS negotiation_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  negotiation_id uuid NOT NULL REFERENCES negotiations(id) ON DELETE CASCADE,
  agent_role text NOT NULL,
  stage text NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS compliance_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  requirement text NOT NULL,
  result text NOT NULL,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS human_handoffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  ai_summary text NOT NULL DEFAULT '',
  unresolved_conditions jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'pending',
  reviewer_notes text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL,
  entity_id text NOT NULL DEFAULT '',
  action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE sales_twin_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE negotiations ENABLE ROW LEVEL SECURITY;
ALTER TABLE negotiation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE human_handoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Grants: CRUD for anon + authenticated (single-tenant, no auth)
GRANT SELECT, INSERT, UPDATE, DELETE ON sales_twin_config, deals, negotiations, negotiation_messages, compliance_checks, human_handoffs, audit_logs TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON sales_twin_config, deals, negotiations, negotiation_messages, compliance_checks, human_handoffs, audit_logs TO service_role;

-- Policies: all open (single-tenant shared data, documented)
DROP POLICY IF EXISTS "stc_select" ON sales_twin_config;
CREATE POLICY "stc_select" ON sales_twin_config FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "stc_insert" ON sales_twin_config;
CREATE POLICY "stc_insert" ON sales_twin_config FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "stc_update" ON sales_twin_config;
CREATE POLICY "stc_update" ON sales_twin_config FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "stc_delete" ON sales_twin_config;
CREATE POLICY "stc_delete" ON sales_twin_config FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "deals_select" ON deals;
CREATE POLICY "deals_select" ON deals FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "deals_insert" ON deals;
CREATE POLICY "deals_insert" ON deals FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "deals_update" ON deals;
CREATE POLICY "deals_update" ON deals FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "deals_delete" ON deals;
CREATE POLICY "deals_delete" ON deals FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "neg_select" ON negotiations;
CREATE POLICY "neg_select" ON negotiations FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "neg_insert" ON negotiations;
CREATE POLICY "neg_insert" ON negotiations FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "neg_update" ON negotiations;
CREATE POLICY "neg_update" ON negotiations FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "neg_delete" ON negotiations;
CREATE POLICY "neg_delete" ON negotiations FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "msg_select" ON negotiation_messages;
CREATE POLICY "msg_select" ON negotiation_messages FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "msg_insert" ON negotiation_messages;
CREATE POLICY "msg_insert" ON negotiation_messages FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "msg_delete" ON negotiation_messages;
CREATE POLICY "msg_delete" ON negotiation_messages FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "cc_select" ON compliance_checks;
CREATE POLICY "cc_select" ON compliance_checks FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "cc_insert" ON compliance_checks;
CREATE POLICY "cc_insert" ON compliance_checks FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "cc_delete" ON compliance_checks;
CREATE POLICY "cc_delete" ON compliance_checks FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "hh_select" ON human_handoffs;
CREATE POLICY "hh_select" ON human_handoffs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "hh_insert" ON human_handoffs;
CREATE POLICY "hh_insert" ON human_handoffs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "hh_update" ON human_handoffs;
CREATE POLICY "hh_update" ON human_handoffs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "hh_delete" ON human_handoffs;
CREATE POLICY "hh_delete" ON human_handoffs FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "audit_select" ON audit_logs;
CREATE POLICY "audit_select" ON audit_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "audit_insert" ON audit_logs;
CREATE POLICY "audit_insert" ON audit_logs FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Seed default Sales Twin config (singleton)
INSERT INTO sales_twin_config (company_name, product_name, product_description, value_propositions, sla_capabilities, supported_integrations, compliance_soc2, compliance_net60, compliance_custom_sla, compliance_eu_residency)
SELECT 'Handshake Technologies', 'Handshake AI', 'AI-powered Agent-to-Agent B2B negotiation platform that automates discovery, compliance verification, and pricing negotiation between AI sales and procurement agents.',
  '["Automated A2A negotiation","Compliance verification engine","Pricing guardrails","Human-in-the-loop handoff"]'::jsonb,
  '["99.9% uptime","24/7 support","Dedicated CSM"]'::jsonb,
  '["Salesforce","HubSpot","Slack","Zapier"]'::jsonb,
  true, false, true, false
WHERE NOT EXISTS (SELECT 1 FROM sales_twin_config);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_deals_status ON deals(status);
CREATE INDEX IF NOT EXISTS idx_deals_deal_id ON deals(deal_id);
CREATE INDEX IF NOT EXISTS idx_negotiations_deal_id ON negotiations(deal_id);
CREATE INDEX IF NOT EXISTS idx_messages_negotiation_id ON negotiation_messages(negotiation_id);
CREATE INDEX IF NOT EXISTS idx_compliance_deal_id ON compliance_checks(deal_id);
CREATE INDEX IF NOT EXISTS idx_handoffs_deal_id ON human_handoffs(deal_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id);
