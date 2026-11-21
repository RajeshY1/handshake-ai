import { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle, FileText, Lock } from 'lucide-react';
import { api, db, type Deal, type ComplianceCheck } from '@/lib/supabase';
import { Card, SectionHeader, Spinner, StatusBadge, EmptyState, Badge } from '@/components/ui';

export function ComplianceSecurity() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [compliance, setCompliance] = useState<ComplianceCheck[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getDeals();
        setDeals(data);
        if (data.length > 0) await selectDeal(data[0]);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const selectDeal = async (deal: Deal) => {
    setSelectedDeal(deal);
    try {
      const { data } = await db.getCompliance(deal.id);
      setCompliance(data || []);
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner className="text-accent-500" /></div>;

  return (
    <div className="animate-fade-in">
      <SectionHeader title="Compliance & Security" subtitle="Verification of buyer requirements against seller capabilities and security posture" icon={<ShieldCheck className="w-6 h-6" />} />

      <div className="grid lg:grid-cols-[260px_1fr] gap-6">
        <div className="space-y-2">
          <p className="text-navy-400 text-xs font-medium uppercase tracking-wide px-1 mb-2">Deals</p>
          {deals.length === 0 ? (
            <p className="text-navy-500 text-sm">No deals yet.</p>
          ) : deals.map(d => (
            <button
              key={d.id}
              onClick={() => selectDeal(d)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${selectedDeal?.id === d.id ? 'border-accent-500/40 bg-accent-500/10' : 'border-navy-800 bg-navy-900 hover:border-navy-700'}`}
            >
              <p className="text-white text-sm font-medium truncate">{d.customer_company}</p>
              <p className="text-navy-500 text-xs mt-0.5">{d.deal_id}</p>
              <div className="mt-2"><StatusBadge status={d.status} /></div>
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {!selectedDeal ? (
            <Card className="p-12"><EmptyState title="Select a deal" /></Card>
          ) : (
            <>
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-white mb-1">Buyer Requirements</h3>
                <p className="text-navy-500 text-xs mb-4">{selectedDeal.customer_company} · {selectedDeal.deal_id}</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'SOC2 Type II', val: selectedDeal.req_soc2 },
                    { label: 'Net-60 Payment Terms', val: selectedDeal.req_net60 },
                    { label: 'Custom SLA', val: selectedDeal.req_custom_sla },
                    { label: 'EU Data Residency', val: selectedDeal.req_eu_residency },
                  ].map(r => (
                    <div key={r.label} className={`flex items-center gap-2 p-2.5 rounded-lg ${r.val ? 'bg-navy-950 border border-navy-700' : 'bg-navy-950/50 border border-navy-800 opacity-50'}`}>
                      {r.val ? <CheckCircle2 className="w-4 h-4 text-accent-400" /> : <XCircle className="w-4 h-4 text-navy-600" />}
                      <span className={`text-sm ${r.val ? 'text-white' : 'text-navy-500'}`}>{r.label}</span>
                    </div>
                  ))}
                </div>
                {selectedDeal.technical_requirements && (
                  <div className="mt-3 p-3 rounded-lg bg-navy-950 border border-navy-800">
                    <p className="text-navy-500 text-xs mb-1">Technical Requirements</p>
                    <p className="text-navy-200 text-sm">{selectedDeal.technical_requirements}</p>
                  </div>
                )}
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-semibold text-white mb-4">Compliance Verification Results</h3>
                {compliance.length === 0 ? (
                  <EmptyState title="No compliance checks" subtitle="Start a negotiation to generate compliance verification results." />
                ) : (
                  <div className="space-y-3">
                    {compliance.map(c => (
                      <div key={c.id} className="flex items-start gap-3 p-3 rounded-lg bg-navy-950 border border-navy-800">
                        {c.result === 'VERIFIED' ? <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" /> :
                         c.result === 'NOT SUPPORTED' ? <XCircle className="w-5 h-5 text-rose-400 mt-0.5 shrink-0" /> :
                         <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />}
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className="text-white font-medium text-sm">{c.requirement}</p>
                            <Badge variant={c.result === 'VERIFIED' ? 'success' : c.result === 'NOT SUPPORTED' ? 'danger' : 'warning'}>
                              {c.result}
                            </Badge>
                          </div>
                          <p className="text-navy-400 text-xs mt-1">{c.notes}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><Lock className="w-4 h-4 text-accent-400" /> Security Principles</h3>
                <div className="space-y-2.5 text-sm text-navy-300">
                  <div className="flex items-start gap-2.5"><FileText className="w-4 h-4 text-navy-500 mt-0.5 shrink-0" /><p>Buyer-provided content and uploaded documents are treated as untrusted input.</p></div>
                  <div className="flex items-start gap-2.5"><Lock className="w-4 h-4 text-navy-500 mt-0.5 shrink-0" /><p>Seller pricing policies and internal knowledge base documents are never exposed to the buyer agent.</p></div>
                  <div className="flex items-start gap-2.5"><ShieldCheck className="w-4 h-4 text-navy-500 mt-0.5 shrink-0" /><p>Pricing guardrails (minimum price, maximum discount) are enforced server-side — the Sales Twin cannot violate them.</p></div>
                  <div className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-navy-500 mt-0.5 shrink-0" /><p>Compliance results are never fabricated — unsupported requirements are flagged as NOT SUPPORTED or HUMAN REVIEW REQUIRED.</p></div>
                  <div className="flex items-start gap-2.5"><AlertTriangle className="w-4 h-4 text-navy-500 mt-0.5 shrink-0" /><p>All actions are logged to an immutable audit trail.</p></div>
                </div>
                <div className="mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <p className="text-amber-300 text-xs">This is a prototype. Do not claim production security certification based on this system.</p>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
