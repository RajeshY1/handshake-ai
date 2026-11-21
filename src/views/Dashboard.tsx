import { useState, useEffect } from 'react';
import {
  TrendingUp, DollarSign, MessageSquare, CheckCircle2,
  Clock, FileText, ArrowRight, Activity,
} from 'lucide-react';
import { api, db, type Deal, type Negotiation } from '@/lib/supabase';
import { Card, SectionHeader, Spinner, StatusBadge, fmtMoney, EmptyState, Badge } from '@/components/ui';
import type { ViewId } from '@/App';

export function Dashboard({ navigate }: { navigate: (v: ViewId, dealId?: string) => void }) {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [negotiations, setNegotiations] = useState<Negotiation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const dealsData = await api.getDeals();
        setDeals(dealsData);
        // Fetch negotiations for all deals
        if (dealsData.length > 0) {
          const { data: negs } = await db.getNegotiationsForDeal(dealsData[0].id);
          // Get all negotiations via deals
          const allNegs: Negotiation[] = [];
          for (const d of dealsData) {
            const { data } = await db.getNegotiationsForDeal(d.id);
            if (data) allNegs.push(...data);
          }
          setNegotiations(allNegs);
        }
      } catch (e) {
        console.error('Dashboard load error:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner className="text-accent-500" /></div>;
  }

  const totalDeals = deals.length;
  const activeNegotiations = negotiations.filter(n => n.status === 'active').length;
  const preAgreed = deals.filter(d => d.status === 'pre_agreed').length;
  const pendingApprovals = deals.filter(d => d.status === 'pre_agreed' || d.status === 'needs_review').length;
  const completed = deals.filter(d => d.status === 'approved').length;
  const totalValue = deals.reduce((sum, d) => sum + (d.proposed_final_price || 0), 0);

  const metrics = [
    { label: 'Total Customer Deals', value: totalDeals.toString(), icon: FileText, color: 'text-accent-400', bg: 'bg-accent-500/10' },
    { label: 'Active Negotiations', value: activeNegotiations.toString(), icon: MessageSquare, color: 'text-sky-400', bg: 'bg-sky-500/10' },
    { label: 'Pre-Agreed Deals', value: preAgreed.toString(), icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Pending Human Approvals', value: pendingApprovals.toString(), icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Completed Negotiations', value: completed.toString(), icon: TrendingUp, color: 'text-violet-400', bg: 'bg-violet-500/10' },
    { label: 'Total Proposed Value', value: fmtMoney(totalValue), icon: DollarSign, color: 'text-teal-400', bg: 'bg-teal-500/10' },
  ];

  // Status distribution for chart
  const statusCounts: Record<string, number> = {};
  deals.forEach(d => { statusCounts[d.status] = (statusCounts[d.status] || 0) + 1; });
  const statusColors: Record<string, string> = {
    draft: 'bg-navy-600', active: 'bg-sky-500', pre_agreed: 'bg-accent-500',
    needs_review: 'bg-amber-500', approved: 'bg-emerald-500', rejected: 'bg-rose-500',
  };
  const statusLabels: Record<string, string> = {
    draft: 'Draft', active: 'Active', pre_agreed: 'Pre-Agreed',
    needs_review: 'Needs Review', approved: 'Approved', rejected: 'Rejected',
  };
  const maxCount = Math.max(...Object.values(statusCounts), 1);

  const recentDeals = deals.slice(0, 6);
  const recentActivity = negotiations.slice(0, 5);

  return (
    <div className="animate-fade-in">
      <SectionHeader
        title="Dashboard"
        subtitle="Live metrics from your A2A negotiation pipeline"
        icon={<Activity className="w-6 h-6" />}
      />

      {/* Metrics grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} className="p-5 hover:border-navy-700 transition-colors">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-navy-400 text-sm">{m.label}</p>
                  <p className="text-2xl font-bold text-white mt-1">{m.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg ${m.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${m.color}`} />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Deals */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Recent Deals</h3>
            <button onClick={() => navigate('history')} className="text-accent-400 text-sm hover:text-accent-300 flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentDeals.length === 0 ? (
            <EmptyState title="No deals yet" subtitle="Create your first customer deal to get started." />
          ) : (
            <div className="space-y-2">
              {recentDeals.map(d => (
                <button
                  key={d.id}
                  onClick={() => navigate('sandbox', d.id)}
                  className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-navy-800 transition-colors text-left"
                >
                  <div className="min-w-0">
                    <p className="text-white font-medium text-sm truncate">{d.customer_company}</p>
                    <p className="text-navy-500 text-xs">{d.deal_id} · {d.requested_seats} seats · {fmtMoney(d.target_budget)}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-navy-300 text-sm font-medium">{fmtMoney(d.proposed_final_price)}</span>
                    <StatusBadge status={d.status} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Deal Status Chart */}
        <Card className="p-5">
          <h3 className="font-semibold text-white mb-4">Deal Status Distribution</h3>
          {totalDeals === 0 ? (
            <EmptyState title="No data" subtitle="Deal statuses will appear here." />
          ) : (
            <div className="space-y-3">
              {Object.entries(statusCounts).map(([status, count]) => (
                <div key={status}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-navy-300 text-sm">{statusLabels[status] || status}</span>
                    <span className="text-navy-400 text-sm">{count}</span>
                  </div>
                  <div className="h-2 bg-navy-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${statusColors[status] || 'bg-navy-600'} transition-all duration-500`}
                      style={{ width: `${(count / maxCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <Card className="p-5 mt-6">
          <h3 className="font-semibold text-white mb-4">Recent Negotiation Activity</h3>
          <div className="space-y-2">
            {recentActivity.map(n => {
              const deal = deals.find(d => d.id === n.deal_id);
              return (
                <button
                  key={n.id}
                  onClick={() => deal && navigate('sandbox', deal.id)}
                  className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-navy-800 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-accent-500/10 flex items-center justify-center">
                      <MessageSquare className="w-4 h-4 text-accent-400" />
                    </div>
                    <div>
                      <p className="text-white text-sm font-medium">{deal?.customer_company || 'Unknown'}</p>
                      <p className="text-navy-500 text-xs">Stage: {n.stage} · Outcome: {n.outcome}</p>
                    </div>
                  </div>
                  <Badge variant={n.outcome === 'pre_agreed' ? 'accent' : n.outcome === 'budget_exceeded' ? 'warning' : 'default'}>
                    {n.outcome.replace('_', ' ')}
                  </Badge>
                </button>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
