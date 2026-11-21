import { useState, useEffect } from 'react';
import { UserCheck, CheckCircle2, XCircle, Clock, FileText, MessageSquare } from 'lucide-react';
import { api, db, type Deal, type HumanHandoff, type Negotiation, type NegotiationMessage } from '@/lib/supabase';
import { Card, SectionHeader, Spinner, StatusBadge, EmptyState, fmtMoney, fmtPct, Badge } from '@/components/ui';
import type { ViewId } from '@/App';

interface HandoffWithDeal extends HumanHandoff {
  deal?: Deal;
}

export function HumanHandoff({ navigate }: { navigate: (v: ViewId, dealId?: string) => void }) {
  const [handoffs, setHandoffs] = useState<HandoffWithDeal[]>([]);
  const [selected, setSelected] = useState<HandoffWithDeal | null>(null);
  const [negotiation, setNegotiation] = useState<Negotiation | null>(null);
  const [messages, setMessages] = useState<NegotiationMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [changesNote, setChangesNote] = useState('');
  const [showChanges, setShowChanges] = useState(false);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const { data, error } = await db.getHandoffs();
      if (error) throw error;
      const handoffsData = (data || []) as unknown as HandoffWithDeal[];
      setHandoffs(handoffsData);
      if (handoffsData.length > 0) await selectHandoff(handoffsData[0]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const selectHandoff = async (h: HandoffWithDeal) => {
    setSelected(h);
    setNegotiation(null);
    setMessages([]);
    try {
      // Get deal
      const { data: deal } = await db.getDeal(h.deal_id);
      if (deal) h.deal = deal;
      setSelected({ ...h, deal });
      // Get negotiation
      const { data: negs } = await db.getNegotiationsForDeal(h.deal_id);
      if (negs && negs.length > 0) {
        setNegotiation(negs[0]);
        const { data: msgs } = await db.getMessages(negs[0].id);
        if (msgs) setMessages(msgs);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const approve = async () => {
    if (!negotiation) return;
    setActionLoading(true);
    try {
      await api.approveNegotiation(negotiation.id);
      await load();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const reject = async () => {
    if (!negotiation) return;
    setActionLoading(true);
    try {
      await api.rejectNegotiation(negotiation.id, 'Rejected by human reviewer');
      await load();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const requestChanges = async () => {
    if (!negotiation || !changesNote.trim()) return;
    setActionLoading(true);
    try {
      await api.rejectNegotiation(negotiation.id, `Change requested: ${changesNote}`);
      setShowChanges(false);
      setChangesNote('');
      await load();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner className="text-accent-500" /></div>;

  return (
    <div className="animate-fade-in">
      <SectionHeader title="Human Handoff" subtitle="Review pre-agreed deals before final sales commitment. Human approval is mandatory." icon={<UserCheck className="w-6 h-6" />} />

      {handoffs.length === 0 ? (
        <Card className="p-12">
          <EmptyState
            icon={<UserCheck className="w-10 h-10" />}
            title="No handoff records"
            subtitle="Complete an A2A negotiation to generate a human handoff record."
            action={<button onClick={() => navigate('new-deal')} className="btn-primary">Create New Deal</button>}
          />
        </Card>
      ) : (
        <div className="grid lg:grid-cols-[280px_1fr] gap-6">
          <div className="space-y-2">
            <p className="text-navy-400 text-xs font-medium uppercase tracking-wide px-1 mb-2">Handoff Records</p>
            {handoffs.map(h => (
              <button
                key={h.id}
                onClick={() => selectHandoff(h)}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${selected?.id === h.id ? 'border-accent-500/40 bg-accent-500/10' : 'border-navy-800 bg-navy-900 hover:border-navy-700'}`}
              >
                <p className="text-white text-sm font-medium truncate">{h.deal?.customer_company || 'Unknown'}</p>
                <p className="text-navy-500 text-xs mt-0.5">{h.deal?.deal_id}</p>
                <div className="mt-2"><Badge variant={h.status === 'approved' ? 'success' : h.status === 'rejected' ? 'danger' : 'warning'}>{h.status}</Badge></div>
              </button>
            ))}
          </div>

          <div>
            {!selected ? (
              <Card className="p-12"><EmptyState title="Select a handoff record" /></Card>
            ) : (
              <div className="space-y-4">
                {/* Deal summary */}
                <Card className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-white">Deal Summary</h3>
                    <StatusBadge status={selected.status} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div><p className="text-navy-500 text-xs">Customer</p><p className="text-white text-sm font-medium mt-0.5">{selected.deal?.customer_company}</p></div>
                    <div><p className="text-navy-500 text-xs">Deal ID</p><p className="text-white text-sm font-medium mt-0.5 font-mono">{selected.deal?.deal_id}</p></div>
                    <div><p className="text-navy-500 text-xs">Requested Seats</p><p className="text-white text-sm font-medium mt-0.5">{selected.deal?.requested_seats}</p></div>
                    <div><p className="text-navy-500 text-xs">Target Budget</p><p className="text-white text-sm font-medium mt-0.5">{fmtMoney(selected.deal?.target_budget)}</p></div>
                    <div><p className="text-navy-500 text-xs">Proposed Final Price</p><p className="text-accent-400 text-sm font-medium mt-0.5">{fmtMoney(negotiation?.proposed_price ?? selected.deal?.proposed_final_price)}</p></div>
                    <div><p className="text-navy-500 text-xs">Discount</p><p className="text-white text-sm font-medium mt-0.5">{fmtPct(negotiation?.discount_pct ?? selected.deal?.discount_pct)}</p></div>
                  </div>
                </Card>

                {/* AI Summary */}
                <Card className="p-5">
                  <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><FileText className="w-4 h-4 text-accent-400" /> AI-Generated Deal Summary</h3>
                  <p className="text-navy-200 text-sm leading-relaxed">{selected.ai_summary}</p>
                </Card>

                {/* Unresolved conditions */}
                {selected.unresolved_conditions && selected.unresolved_conditions.length > 0 && (
                  <Card className="p-5 border-amber-500/20">
                    <h3 className="text-sm font-semibold text-amber-300 mb-2">Unresolved Conditions</h3>
                    <ul className="text-amber-200/80 text-sm space-y-1">
                      {selected.unresolved_conditions.map((u, i) => <li key={i}>• {u}</li>)}
                    </ul>
                  </Card>
                )}

                {/* Full transcript */}
                <Card className="p-5">
                  <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><MessageSquare className="w-4 h-4 text-accent-400" /> Full Negotiation Transcript</h3>
                  <div className="max-h-80 overflow-y-auto space-y-2 pr-2">
                    {messages.map(m => (
                      <div key={m.id} className={`flex gap-2.5 ${m.agent_role === 'seller' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-7 h-7 rounded flex items-center justify-center shrink-0 text-xs font-medium ${m.agent_role === 'buyer' ? 'bg-sky-500/10 text-sky-400' : 'bg-accent-500/10 text-accent-400'}`}>
                          {m.agent_role === 'buyer' ? 'B' : 'S'}
                        </div>
                        <div className={`max-w-[80%] p-2.5 rounded-lg text-xs ${m.agent_role === 'buyer' ? 'bg-navy-800 text-navy-200' : 'bg-accent-600/15 text-navy-200'}`}>
                          <p className="text-navy-500 text-[10px] uppercase mb-0.5">{m.stage.replace(/_/g, ' ')}</p>
                          <p>{m.content}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Actions */}
                {selected.status === 'pending' && (
                  <Card className="p-5">
                    <h3 className="text-sm font-semibold text-white mb-3">Human Review Actions</h3>
                    <p className="text-navy-400 text-xs mb-4">Human approval is mandatory before any final contractual commitment.</p>
                    <div className="flex flex-wrap gap-3">
                      <button onClick={approve} disabled={actionLoading} className="btn-success flex items-center gap-2">
                        {actionLoading ? <Spinner className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                        Approve for Final Sales Review
                      </button>
                      <button onClick={() => setShowChanges(!showChanges)} disabled={actionLoading} className="btn-secondary flex items-center gap-2">
                        <Clock className="w-4 h-4" /> Request Changes
                      </button>
                      <button onClick={reject} disabled={actionLoading} className="btn-danger flex items-center gap-2">
                        {actionLoading ? <Spinner className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        Reject Proposal
                      </button>
                    </div>
                    {showChanges && (
                      <div className="mt-3 space-y-2">
                        <textarea className="input text-sm min-h-[60px]" placeholder="Describe the changes needed..." value={changesNote} onChange={e => setChangesNote(e.target.value)} />
                        <button onClick={requestChanges} disabled={actionLoading || !changesNote.trim()} className="btn-primary text-sm">
                          {actionLoading ? <Spinner className="w-4 h-4" /> : 'Submit Change Request'}
                        </button>
                      </div>
                    )}
                  </Card>
                )}

                {selected.status !== 'pending' && (
                  <Card className="p-5">
                    <div className="flex items-center gap-3">
                      {selected.status === 'approved' ? (
                        <><CheckCircle2 className="w-5 h-5 text-emerald-400" /><p className="text-emerald-300 text-sm">This deal has been approved for final sales review.</p></>
                      ) : (
                        <><XCircle className="w-5 h-5 text-rose-400" /><p className="text-rose-300 text-sm">This deal has been rejected. {selected.reviewer_notes && `Reason: ${selected.reviewer_notes}`}</p></>
                      )}
                    </div>
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
