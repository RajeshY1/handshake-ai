import { useState, useEffect } from 'react';
import { History, Eye, Calendar, Building2 } from 'lucide-react';
import { api, db, type Deal, type Negotiation } from '@/lib/supabase';
import { Card, SectionHeader, Spinner, StatusBadge, EmptyState, fmtMoney, fmtPct, Badge } from '@/components/ui';
import type { ViewId } from '@/App';

export function DealHistory({ navigate }: { navigate: (v: ViewId, dealId?: string) => void }) {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [negotiationMap, setNegotiationMap] = useState<Record<string, Negotiation | null>>({});
  const [selected, setSelected] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getDeals();
        setDeals(data);
        const nmap: Record<string, Negotiation | null> = {};
        for (const d of data) {
          const { data: negs } = await db.getNegotiationsForDeal(d.id);
          nmap[d.id] = negs && negs.length > 0 ? negs[0] : null;
        }
        setNegotiationMap(nmap);
        if (data.length > 0) setSelected(data[0]);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner className="text-accent-500" /></div>;

  return (
    <div className="animate-fade-in">
      <SectionHeader title="Deal History" subtitle="Complete record of all customer deals and negotiation outcomes" icon={<History className="w-6 h-6" />} />

      {deals.length === 0 ? (
        <Card className="p-12">
          <EmptyState
            icon={<History className="w-10 h-10" />}
            title="No deals in history"
            subtitle="Create your first customer deal to start building history."
            action={<button onClick={() => navigate('new-deal')} className="btn-primary">Create New Deal</button>}
          />
        </Card>
      ) : (
        <div className="grid lg:grid-cols-[1fr_320px] gap-6">
          {/* Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-navy-800 text-navy-400 text-xs uppercase tracking-wide">
                    <th className="text-left px-4 py-3 font-medium">Deal</th>
                    <th className="text-left px-4 py-3 font-medium">Seats</th>
                    <th className="text-left px-4 py-3 font-medium">Budget</th>
                    <th className="text-left px-4 py-3 font-medium">Proposed</th>
                    <th className="text-left px-4 py-3 font-medium">Disc.</th>
                    <th className="text-left px-4 py-3 font-medium">Status</th>
                    <th className="text-left px-4 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {deals.map(d => (
                    <tr
                      key={d.id}
                      onClick={() => setSelected(d)}
                      className={`border-b border-navy-800/50 cursor-pointer transition-colors ${selected?.id === d.id ? 'bg-accent-500/10' : 'hover:bg-navy-800/50'}`}
                    >
                      <td className="px-4 py-3">
                        <p className="text-white font-medium">{d.customer_company}</p>
                        <p className="text-navy-500 text-xs font-mono">{d.deal_id}</p>
                      </td>
                      <td className="px-4 py-3 text-navy-300">{d.requested_seats}</td>
                      <td className="px-4 py-3 text-navy-300">{fmtMoney(d.target_budget)}</td>
                      <td className="px-4 py-3 text-white font-medium">{fmtMoney(d.proposed_final_price)}</td>
                      <td className="px-4 py-3 text-navy-300">{fmtPct(d.discount_pct)}</td>
                      <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                      <td className="px-4 py-3 text-navy-500 text-xs">
                        {new Date(d.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Detail panel */}
          <div>
            {selected ? (
              <Card className="p-5 sticky top-20">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-white font-semibold">{selected.customer_company}</h3>
                    <p className="text-navy-500 text-xs font-mono">{selected.deal_id}</p>
                  </div>
                  <StatusBadge status={selected.status} />
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-navy-400">Requested Seats</span><span className="text-white font-medium">{selected.requested_seats}</span></div>
                  <div className="flex justify-between"><span className="text-navy-400">Target Budget</span><span className="text-white font-medium">{fmtMoney(selected.target_budget)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-400">Proposed Price</span><span className="text-accent-400 font-medium">{fmtMoney(selected.proposed_final_price)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-400">Discount</span><span className="text-white font-medium">{fmtPct(selected.discount_pct)}</span></div>
                  <div className="flex items-center gap-2 text-navy-500 text-xs pt-2 border-t border-navy-800">
                    <Calendar className="w-3.5 h-3.5" /> {new Date(selected.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-navy-400 text-xs font-medium uppercase tracking-wide mb-2">Requirements</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.req_soc2 && <Badge variant="info">SOC2</Badge>}
                    {selected.req_net60 && <Badge variant="info">Net-60</Badge>}
                    {selected.req_custom_sla && <Badge variant="info">Custom SLA</Badge>}
                    {selected.req_eu_residency && <Badge variant="info">EU Residency</Badge>}
                    {!selected.req_soc2 && !selected.req_net60 && !selected.req_custom_sla && !selected.req_eu_residency && <span className="text-navy-600 text-xs">None</span>}
                  </div>
                </div>

                {negotiationMap[selected.id] && (
                  <div className="mt-4 p-3 rounded-lg bg-navy-950 border border-navy-800">
                    <p className="text-navy-400 text-xs mb-1">Negotiation Outcome</p>
                    <Badge variant={negotiationMap[selected.id]!.outcome === 'pre_agreed' ? 'accent' : 'warning'}>
                      {negotiationMap[selected.id]!.outcome.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                )}

                <div className="mt-5 flex gap-2">
                  <button onClick={() => navigate('sandbox', selected.id)} className="btn-primary text-sm flex-1 flex items-center justify-center gap-2">
                    <Eye className="w-4 h-4" /> View Transcript
                  </button>
                  {selected.status === 'pre_agreed' && (
                    <button onClick={() => navigate('handoff')} className="btn-secondary text-sm px-3">
                      <Building2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </Card>
            ) : (
              <Card className="p-12"><EmptyState title="Select a deal" subtitle="Click a row to view details." /></Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
