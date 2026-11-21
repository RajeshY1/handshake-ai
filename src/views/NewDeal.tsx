import { useState } from 'react';
import { PlusCircle, Rocket, AlertCircle, Sparkles } from 'lucide-react';
import { api, type Deal } from '@/lib/supabase';
import { Card, SectionHeader, Spinner, Badge } from '@/components/ui';
import type { ViewId } from '@/App';

export function NewDeal({ navigate }: { navigate: (v: ViewId, dealId?: string) => void }) {
  const [company, setCompany] = useState('');
  const [seats, setSeats] = useState('');
  const [budget, setBudget] = useState('');
  const [reqSoc2, setReqSoc2] = useState(false);
  const [reqNet60, setReqNet60] = useState(false);
  const [reqSla, setReqSla] = useState(false);
  const [reqEu, setReqEu] = useState(false);
  const [techReqs, setTechReqs] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [launched, setLaunched] = useState<Deal | null>(null);

  const loadDemo = () => {
    setCompany('Stripe');
    setSeats('250');
    setBudget('75000');
    setReqSoc2(true);
    setReqNet60(true);
    setReqSla(true);
    setReqEu(true);
    setTechReqs('API-first platform, SSO support, audit logging');
  };

  const handleSubmit = async () => {
    setError('');
    if (!company.trim()) return setError('Customer company name is required.');
    if (!seats || Number(seats) < 1) return setError('Requested seat count must be at least 1.');
    if (!budget || Number(budget) < 1) return setError('Target budget must be greater than 0.');

    setSubmitting(true);
    try {
      // Prevent duplicates — check existing deals with same company + seats
      const existing = await api.getDeals();
      const dup = existing.find(d =>
        d.customer_company.toLowerCase() === company.trim().toLowerCase() &&
        d.requested_seats === Number(seats) &&
        d.status === 'draft'
      );
      if (dup) {
        setError(`A draft deal already exists for ${company} with ${seats} seats (${dup.deal_id}). Launch negotiation from Deal History.`);
        setSubmitting(false);
        return;
      }

      const deal = await api.createDeal({
        customer_company: company.trim(),
        requested_seats: Number(seats),
        target_budget: Number(budget),
        req_soc2: reqSoc2,
        req_net60: reqNet60,
        req_custom_sla: reqSla,
        req_eu_residency: reqEu,
        technical_requirements: techReqs.trim(),
      });

      // Auto-launch negotiation
      await api.startNegotiation(deal.id);
      setLaunched(deal);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create deal. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (launched) {
    return (
      <div className="animate-fade-in max-w-lg mx-auto">
        <Card className="p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
            <Rocket className="w-7 h-7 text-emerald-400" />
          </div>
          <h3 className="text-xl font-semibold text-white">A2A Sandbox Launched</h3>
          <p className="text-navy-400 mt-2">
            Deal <span className="text-accent-400 font-mono">{launched.deal_id}</span> created for {launched.customer_company}.
            The Buyer Procurement Agent and Seller AI Sales Twin are now negotiating.
          </p>
          <div className="flex gap-3 justify-center mt-6">
            <button onClick={() => navigate('sandbox', launched.id)} className="btn-primary">
              View Live Negotiation
            </button>
            <button onClick={() => navigate('dashboard')} className="btn-secondary">
              Back to Dashboard
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="animate-fade-in max-w-2xl">
      <SectionHeader
        title="New Customer Deal"
        subtitle="Enter customer details to launch an automated A2A negotiation"
        icon={<PlusCircle className="w-6 h-6" />}
      />

      <div className="mb-4">
        <button
          onClick={loadDemo}
          className="inline-flex items-center gap-2 text-sm text-accent-400 hover:text-accent-300 bg-accent-500/10 px-3 py-2 rounded-lg border border-accent-500/20 transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          Load Demo Scenario (Fictional Stripe deal)
        </button>
      </div>

      <Card className="p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Customer Company Name *</label>
            <input className="input" value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. Stripe or Zomato" />
          </div>
          <div>
            <label className="label">Requested Seat Count *</label>
            <input type="number" min="1" className="input" value={seats} onChange={e => setSeats(e.target.value)} placeholder="e.g. 250" />
          </div>
        </div>

        <div>
          <label className="label">Target Budget ($) *</label>
          <input type="number" min="1" className="input" value={budget} onChange={e => setBudget(e.target.value)} placeholder="e.g. 75000" />
        </div>

        <div>
          <label className="label">Buyer Agent Requirements</label>
          <div className="grid grid-cols-2 gap-3 mt-1">
            {[
              { label: 'SOC2 Type II', val: reqSoc2, set: setReqSoc2 },
              { label: 'Net-60 Payment Terms', val: reqNet60, set: setReqNet60 },
              { label: 'Custom SLA', val: reqSla, set: setReqSla },
              { label: 'EU Data Residency', val: reqEu, set: setReqEu },
            ].map(req => (
              <label
                key={req.label}
                className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${req.val ? 'border-accent-500/40 bg-accent-500/10' : 'border-navy-700 bg-navy-950 hover:border-navy-600'}`}
              >
                <input
                  type="checkbox"
                  checked={req.val}
                  onChange={e => req.set(e.target.checked)}
                  className="w-4 h-4 rounded accent-accent-500"
                />
                <span className={`text-sm ${req.val ? 'text-accent-300' : 'text-navy-300'}`}>{req.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Technical Requirements (optional)</label>
          <textarea
            className="input min-h-[80px] resize-y"
            value={techReqs}
            onChange={e => setTechReqs(e.target.value)}
            placeholder="Additional technical or integration requirements..."
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button onClick={handleSubmit} disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2 text-base py-3">
          {submitting ? (
            <><Spinner className="w-5 h-5" /> Launching A2A Sandbox...</>
          ) : (
            <><Rocket className="w-5 h-5" /> Launch A2A Sandbox Negotiation</>
          )}
        </button>

        <p className="text-navy-600 text-xs text-center">
          This initializes both the Buyer Procurement Agent and Seller AI Sales Twin, then runs the negotiation automatically.
        </p>
      </Card>

      <div className="mt-4 flex items-center gap-2 text-navy-500 text-xs">
        <Badge variant="warning">DEMO MODE</Badge>
        <span>Negotiations are simulated by deterministic agent logic, not a live external buyer.</span>
      </div>
    </div>
  );
}
