import { useState, useEffect, useRef } from 'react';
import {
  MessagesSquare, Bot, Building2, ShieldCheck, DollarSign,
  Send, ArrowLeft, CheckCircle2, XCircle, AlertTriangle, RefreshCw,
} from 'lucide-react';
import { api, db, type Deal, type Negotiation, type NegotiationMessage, type ComplianceCheck } from '@/lib/supabase';
import { Card, SectionHeader, Spinner, StatusBadge, Badge, EmptyState, fmtMoney, fmtPct } from '@/components/ui';
import type { ViewId } from '@/App';

const STAGE_LABELS: Record<string, string> = {
  connection: 'Agent Connection',
  discovery: 'Initial Discovery',
  requirement_matching: 'Requirement Matching',
  compliance_verification: 'Compliance Verification',
  pricing_proposal: 'Pricing Proposal',
  buyer_counteroffer: 'Buyer Counteroffer',
  seller_response: 'Seller Response',
  outcome: 'Negotiation Outcome',
};

export function NegotiationSandbox({
  navigate, activeDealId, setActiveDealId,
}: {
  navigate: (v: ViewId, dealId?: string) => void;
  activeDealId: string | null;
  setActiveDealId: (id: string | null) => void;
}) {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [negotiation, setNegotiation] = useState<Negotiation | null>(null);
  const [messages, setMessages] = useState<NegotiationMessage[]>([]);
  const [compliance, setCompliance] = useState<ComplianceCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [dealLoading, setDealLoading] = useState(false);
  const [counteroffer, setCounteroffer] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState(false);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getDeals();
        setDeals(data);
        if (activeDealId) {
          const deal = data.find(d => d.id === activeDealId);
          if (deal) await selectDeal(deal);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [messages]);

  const selectDeal = async (deal: Deal) => {
    setDealLoading(true);
    setSelectedDeal(deal);
    setActiveDealId(deal.id);
    setMessages([]);
    setCompliance([]);
    setNegotiation(null);
    try {
      const { data: negs } = await db.getNegotiationsForDeal(deal.id);
      if (negs && negs.length > 0) {
        const neg = negs[0];
        setNegotiation(neg);
        const { data: msgs } = await db.getMessages(neg.id);
        if (msgs) {
          // Stream the messages for a live feel
          setStreaming(true);
          const stream: NegotiationMessage[] = [];
          for (let i = 0; i < msgs.length; i++) {
            stream.push(msgs[i]);
            setMessages([...stream]);
            await new Promise(r => setTimeout(r, 280));
          }
          setStreaming(false);
        }
        const { data: comp } = await db.getCompliance(deal.id);
        if (comp) setCompliance(comp);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDealLoading(false);
    }
  };

  const handleCounteroffer = async () => {
    if (!negotiation || !counteroffer) return;
    setActionLoading(true);
    try {
      await api.counteroffer(negotiation.id, Number(counteroffer));
      const { data: msgs } = await db.getMessages(negotiation.id);
      if (msgs) setMessages(msgs);
      const { data: neg } = await db.getNegotiation(negotiation.id);
      if (neg) setNegotiation(neg);
      if (selectedDeal) {
        const { data: updatedDeal } = await db.getDeal(selectedDeal.id);
        if (updatedDeal) setSelectedDeal(updatedDeal);
      }
      setCounteroffer('');
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!negotiation) return;
    setActionLoading(true);
    try {
      await api.approveNegotiation(negotiation.id);
      if (selectedDeal) {
        const { data: updatedDeal } = await db.getDeal(selectedDeal.id);
        if (updatedDeal) setSelectedDeal(updatedDeal);
      }
      navigate('handoff');
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!negotiation) return;
    setActionLoading(true);
    try {
      await api.rejectNegotiation(negotiation.id, rejectReason);
      if (selectedDeal) {
        const { data: updatedDeal } = await db.getDeal(selectedDeal.id);
        if (updatedDeal) setSelectedDeal(updatedDeal);
      }
      setShowReject(false);
      setRejectReason('');
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner className="text-accent-500" /></div>;
  }

  if (deals.length === 0) {
    return (
      <div className="animate-fade-in">
        <SectionHeader title="Negotiation Sandbox" subtitle="Agent-to-agent negotiation transcripts" icon={<MessagesSquare className="w-6 h-6" />} />
        <EmptyState
          icon={<MessagesSquare className="w-12 h-12" />}
          title="No deals available"
          subtitle="Create a customer deal first to view negotiation transcripts."
          action={<button onClick={() => navigate('new-deal')} className="btn-primary">Create New Deal</button>}
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <SectionHeader title="Negotiation Sandbox" subtitle="Agent-to-agent negotiation transcripts" icon={<MessagesSquare className="w-6 h-6" />} />

      <div className="grid lg:grid-cols-[260px_1fr] gap-6">
        {/* Deal list */}
        <div className="space-y-2">
          <p className="text-navy-400 text-xs font-medium uppercase tracking-wide px-1 mb-2">Deals</p>
          {deals.map(d => (
            <button
              key={d.id}
              onClick={() => selectDeal(d)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${selectedDeal?.id === d.id ? 'border-accent-500/40 bg-accent-500/10' : 'border-navy-800 bg-navy-900 hover:border-navy-700'}`}
            >
              <p className="text-white text-sm font-medium truncate">{d.customer_company}</p>
              <p className="text-navy-500 text-xs mt-0.5">{d.deal_id} · {d.requested_seats} seats</p>
              <div className="mt-2"><StatusBadge status={d.status} /></div>
            </button>
          ))}
        </div>

        {/* Negotiation detail */}
        <div>
          {!selectedDeal ? (
            <Card className="p-12">
              <EmptyState icon={<MessagesSquare className="w-10 h-10" />} title="Select a deal" subtitle="Choose a deal from the left to view its negotiation transcript." />
            </Card>
          ) : dealLoading ? (
            <div className="flex justify-center py-20"><Spinner className="text-accent-500" /></div>
          ) : (
            <div className="space-y-4">
              {/* Agent headers */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 border-l-2 border-l-sky-500">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-sky-400" />
                    </div>
                    <div>
                      <p className="text-white font-medium text-sm">Buyer Procurement Agent</p>
                      <p className="text-navy-500 text-xs">{selectedDeal.customer_company}</p>
                    </div>
                  </div>
                </Card>
                <Card className="p-4 border-l-2 border-l-accent-500">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-accent-500/10 flex items-center justify-center">
                      <Bot className="w-5 h-5 text-accent-400" />
                    </div>
                    <div>
                      <p className="text-white font-medium text-sm">Seller AI Sales Twin</p>
                      <p className="text-navy-500 text-xs">Handshake Technologies</p>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Summary bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Card className="p-3">
                  <p className="text-navy-500 text-xs">Stage</p>
                  <p className="text-white text-sm font-medium mt-0.5">{negotiation ? STAGE_LABELS[negotiation.stage] || negotiation.stage : '—'}</p>
                </Card>
                <Card className="p-3">
                  <p className="text-navy-500 text-xs">Proposed Price</p>
                  <p className="text-white text-sm font-medium mt-0.5">{fmtMoney(negotiation?.proposed_price ?? selectedDeal.proposed_final_price)}</p>
                </Card>
                <Card className="p-3">
                  <p className="text-navy-500 text-xs">Discount</p>
                  <p className="text-white text-sm font-medium mt-0.5">{fmtPct(negotiation?.discount_pct ?? selectedDeal.discount_pct)}</p>
                </Card>
                <Card className="p-3">
                  <p className="text-navy-500 text-xs">Outcome</p>
                  <div className="mt-0.5">
                    {negotiation ? <Badge variant={negotiation.outcome === 'pre_agreed' ? 'accent' : negotiation.outcome === 'budget_exceeded' ? 'warning' : 'default'}>{negotiation.outcome.replace('_', ' ')}</Badge> : '—'}
                  </div>
                </Card>
              </div>

              {/* Transcript */}
              <Card className="flex flex-col h-[400px]">
                <div className="flex items-center justify-between px-4 py-3 border-b border-navy-800">
                  <h3 className="text-sm font-semibold text-white">Conversation Transcript</h3>
                  {streaming && <Badge variant="info"><span className="animate-pulse-soft">Streaming...</span></Badge>}
                </div>
                <div ref={transcriptRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.length === 0 && !streaming ? (
                    <EmptyState title="No messages" subtitle="Negotiation has not started or has no transcript." />
                  ) : (
                    messages.map(m => (
                      <div key={m.id} className={`flex gap-3 ${m.agent_role === 'buyer' ? '' : 'flex-row-reverse'}`}>
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${m.agent_role === 'buyer' ? 'bg-sky-500/10' : 'bg-accent-500/10'}`}>
                          {m.agent_role === 'buyer' ? <Building2 className="w-4 h-4 text-sky-400" /> : <Bot className="w-4 h-4 text-accent-400" />}
                        </div>
                        <div className={`max-w-[75%] ${m.agent_role === 'buyer' ? '' : 'text-right'}`}>
                          <div className={`inline-block p-3 rounded-lg text-sm ${m.agent_role === 'buyer' ? 'bg-navy-800 text-navy-100 rounded-tl-sm' : 'bg-accent-600/20 text-navy-100 rounded-tr-sm'}`}>
                            <p className="text-navy-500 text-[10px] mb-1 font-medium uppercase">{STAGE_LABELS[m.stage] || m.stage}</p>
                            <p className="whitespace-pre-wrap">{m.content}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>

              {/* Compliance + Actions */}
              <div className="grid md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-accent-400" /> Compliance Verification</h3>
                  {compliance.length === 0 ? (
                    <p className="text-navy-500 text-sm">No compliance checks for this deal.</p>
                  ) : (
                    <div className="space-y-2">
                      {compliance.map(c => (
                        <div key={c.id} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-navy-950">
                          {c.result === 'VERIFIED' ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" /> :
                           c.result === 'NOT SUPPORTED' ? <XCircle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" /> :
                           <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />}
                          <div>
                            <p className="text-white text-sm font-medium">{c.requirement}</p>
                            <p className="text-navy-500 text-xs mt-0.5">{c.notes}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card className="p-4">
                  <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><DollarSign className="w-4 h-4 text-accent-400" /> Pricing & Actions</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-navy-400">Target Budget</span>
                      <span className="text-white font-medium">{fmtMoney(selectedDeal.target_budget)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-navy-400">Proposed Final Price</span>
                      <span className="text-white font-medium">{fmtMoney(negotiation?.proposed_price ?? selectedDeal.proposed_final_price)}</span>
                    </div>
                    {negotiation?.unresolved_conditions && negotiation.unresolved_conditions.length > 0 && (
                      <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                        <p className="text-amber-300 text-xs font-medium mb-1">Unresolved Conditions</p>
                        <ul className="text-amber-200/70 text-xs space-y-0.5">
                          {negotiation.unresolved_conditions.map((u, i) => <li key={i}>• {u}</li>)}
                        </ul>
                      </div>
                    )}

                    {selectedDeal.status === 'pre_agreed' && (
                      <div className="flex gap-2 pt-1">
                        <button onClick={handleApprove} disabled={actionLoading} className="btn-success flex-1 text-sm">
                          {actionLoading ? <Spinner className="w-4 h-4" /> : 'Approve for Review'}
                        </button>
                        <button onClick={() => setShowReject(!showReject)} disabled={actionLoading} className="btn-danger text-sm px-3">
                          Reject
                        </button>
                      </div>
                    )}
                    {showReject && (
                      <div className="space-y-2">
                        <textarea className="input text-sm min-h-[60px]" placeholder="Reason for rejection..." value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
                        <button onClick={handleReject} disabled={actionLoading} className="btn-danger w-full text-sm">
                          {actionLoading ? <Spinner className="w-4 h-4" /> : 'Confirm Rejection'}
                        </button>
                      </div>
                    )}

                    {selectedDeal.status === 'active' && negotiation && (
                      <div className="space-y-2 pt-2 border-t border-navy-800">
                        <p className="text-navy-400 text-xs">Submit a buyer counteroffer:</p>
                        <div className="flex gap-2">
                          <input type="number" className="input text-sm" placeholder="Price ($)" value={counteroffer} onChange={e => setCounteroffer(e.target.value)} />
                          <button onClick={handleCounteroffer} disabled={actionLoading || !counteroffer} className="btn-primary text-sm px-3">
                            {actionLoading ? <Spinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    )}

                    {selectedDeal.status === 'approved' && (
                      <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-300 text-sm">Deal approved for final sales review.</span>
                      </div>
                    )}
                    {selectedDeal.status === 'rejected' && (
                      <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
                        <XCircle className="w-4 h-4 text-rose-400" />
                        <span className="text-rose-300 text-sm">Deal rejected.</span>
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              <div className="flex items-center gap-2">
                <button onClick={() => navigate('handoff')} className="btn-secondary text-sm flex items-center gap-2">
                  <ArrowLeft className="w-4 h-4" /> Human Handoff
                </button>
                <button onClick={() => selectedDeal && selectDeal(selectedDeal)} className="btn-secondary text-sm flex items-center gap-2">
                  <RefreshCw className="w-4 h-4" /> Reload Transcript
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4">
        <Badge variant="warning">DEMO MODE</Badge>
        <span className="text-navy-600 text-xs ml-2">Agent messages are generated by deterministic negotiation logic, not a live external buyer agent.</span>
      </div>
    </div>
  );
}
