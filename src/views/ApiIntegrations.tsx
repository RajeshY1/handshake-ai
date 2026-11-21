import { useState } from 'react';
import { Code2, Copy, Check, Webhook, Key } from 'lucide-react';
import { Card, SectionHeader, Badge } from '@/components/ui';

const ENDPOINTS = [
  { method: 'POST', path: '/api/deals', desc: 'Create a new customer deal with requirements' },
  { method: 'GET', path: '/api/deals', desc: 'List all deals' },
  { method: 'GET', path: '/api/deals/:id', desc: 'Get a specific deal by ID or deal_id' },
  { method: 'POST', path: '/api/negotiations/start', desc: 'Initialize both agents and run negotiation' },
  { method: 'GET', path: '/api/negotiations/:id', desc: 'Get negotiation session with transcript' },
  { method: 'POST', path: '/api/negotiations/:id/counteroffer', desc: 'Submit a buyer counteroffer' },
  { method: 'POST', path: '/api/negotiations/:id/approve', desc: 'Approve deal for final sales review' },
  { method: 'POST', path: '/api/negotiations/:id/reject', desc: 'Reject a deal proposal' },
  { method: 'GET', path: '/api/sales-twin/configuration', desc: 'Get Sales Twin configuration' },
  { method: 'PUT', path: '/api/sales-twin/configuration', desc: 'Update Sales Twin configuration' },
];

const SAMPLES: Record<string, string> = {
  'POST /api/deals': `{
  "customer_company": "Stripe",
  "requested_seats": 250,
  "target_budget": 75000,
  "req_soc2": true,
  "req_net60": true,
  "req_custom_sla": true,
  "req_eu_residency": true,
  "technical_requirements": "API-first, SSO support"
}`,
  'POST /api/negotiations/start': `{
  "deal_id": "uuid-of-deal"
}`,
  'POST /api/negotiations/:id/counteroffer': `{
  "buyer_price": 65000
}`,
};

const methodColors: Record<string, string> = {
  GET: 'text-emerald-400 bg-emerald-500/10',
  POST: 'text-accent-400 bg-accent-500/10',
  PUT: 'text-amber-400 bg-amber-500/10',
  DELETE: 'text-rose-400 bg-rose-500/10',
};

export function ApiIntegrations() {
  const [copied, setCopied] = useState('');
  const [selected, setSelected] = useState('POST /api/deals');

  const baseUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/handshake-api`;

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="animate-fade-in max-w-4xl">
      <SectionHeader title="API & Integrations" subtitle="REST API endpoints for programmatic access to Handshake AI" icon={<Code2 className="w-6 h-6" />} />

      <Card className="p-5 mb-5">
        <div className="flex items-center gap-2 mb-2">
          <Key className="w-4 h-4 text-accent-400" />
          <h3 className="text-sm font-semibold text-white">Base URL</h3>
        </div>
        <div className="flex items-center gap-2">
          <code className="flex-1 text-xs font-mono text-navy-200 bg-navy-950 p-2.5 rounded-lg overflow-x-auto">{baseUrl}</code>
          <button onClick={() => copy(baseUrl, 'base')} className="btn-secondary px-3 py-2 text-sm">
            {copied === 'base' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
        <p className="text-navy-500 text-xs mt-2">All requests require the <code className="text-accent-400">Authorization: Bearer &lt;anon-key&gt;</code> header.</p>
      </Card>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Endpoints list */}
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-white mb-3">Endpoints</h3>
          <div className="space-y-1">
            {ENDPOINTS.map(ep => {
              const key = `${ep.method} ${ep.path}`;
              const isActive = selected === key;
              return (
                <button
                  key={key}
                  onClick={() => setSelected(key)}
                  className={`w-full text-left p-2.5 rounded-lg transition-colors ${isActive ? 'bg-navy-800' : 'hover:bg-navy-800/50'}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono ${methodColors[ep.method]}`}>{ep.method}</span>
                    <code className="text-xs text-navy-200 font-mono">{ep.path}</code>
                  </div>
                  <p className="text-navy-500 text-xs mt-1 pl-12">{ep.desc}</p>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Sample request */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Sample Request Body</h3>
            <Badge variant="accent">{selected.split(' ')[0]}</Badge>
          </div>
          {SAMPLES[selected] ? (
            <div className="relative">
              <pre className="text-xs font-mono text-navy-200 bg-navy-950 p-3 rounded-lg overflow-x-auto">{SAMPLES[selected]}</pre>
              <button onClick={() => copy(SAMPLES[selected], 'sample')} className="absolute top-2 right-2 btn-secondary px-2 py-1 text-xs">
                {copied === 'sample' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          ) : (
            <p className="text-navy-500 text-sm">No request body required for this endpoint.</p>
          )}

          <div className="mt-4 pt-4 border-t border-navy-800">
            <h4 className="text-xs font-semibold text-navy-400 uppercase tracking-wide mb-2">Example: Create Deal & Start Negotiation</h4>
            <pre className="text-xs font-mono text-navy-300 bg-navy-950 p-3 rounded-lg overflow-x-auto">{`curl -X POST ${baseUrl}/api/deals \\
  -H "Authorization: Bearer $KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"customer_company":"Stripe",
       "requested_seats":250,
       "target_budget":75000,
       "req_soc2":true}'`}</pre>
          </div>
        </Card>
      </div>

      <Card className="p-5 mt-5">
        <div className="flex items-center gap-2 mb-3">
          <Webhook className="w-4 h-4 text-accent-400" />
          <h3 className="text-sm font-semibold text-white">Integration Notes</h3>
        </div>
        <div className="space-y-2 text-sm text-navy-300">
          <p>• All endpoints are served by a Supabase Edge Function with server-side validation.</p>
          <p>• Pricing guardrails (minimum contract price, maximum discount) are enforced server-side — no client can override them.</p>
          <p>• Compliance results are generated from the seller's actual configured capabilities and never fabricated.</p>
          <p>• Audit logs are written for deal creation, negotiation starts, approvals, and rejections.</p>
          <p>• The API supports a fully programmatic workflow: create deal → start negotiation → counteroffer → approve/reject.</p>
        </div>
        <div className="mt-4">
          <Badge variant="warning">DEMO MODE</Badge>
          <span className="text-navy-600 text-xs ml-2">Negotiation engine uses deterministic agent simulation. Connect a real LLM API via server-side secrets to enable AI-driven negotiation.</span>
        </div>
      </Card>
    </div>
  );
}
