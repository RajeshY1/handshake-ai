import type { ReactNode } from 'react';

export function Badge({ variant = 'default', children }: { variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'accent'; children: ReactNode }) {
  const styles: Record<string, string> = {
    default: 'bg-navy-800 text-navy-300 border border-navy-700',
    success: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    danger: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
    info: 'bg-sky-500/10 text-sky-400 border border-sky-500/20',
    accent: 'bg-accent-500/10 text-accent-400 border border-accent-500/20',
  };
  return <span className={`badge ${styles[variant]}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { variant: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'accent'; label: string }> = {
    draft: { variant: 'default', label: 'Draft' },
    active: { variant: 'info', label: 'Active' },
    pre_agreed: { variant: 'accent', label: 'Pre-Agreed' },
    needs_review: { variant: 'warning', label: 'Needs Review' },
    approved: { variant: 'success', label: 'Approved' },
    rejected: { variant: 'danger', label: 'Rejected' },
    completed: { variant: 'success', label: 'Completed' },
    pending: { variant: 'warning', label: 'Pending' },
  };
  const cfg = map[status] || { variant: 'default' as const, label: status };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function SectionHeader({ title, subtitle, icon }: { title: string; subtitle?: string; icon?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 mb-6">
      {icon && <div className="mt-0.5 text-accent-400">{icon}</div>}
      <div>
        <h2 className="text-xl font-semibold text-white">{title}</h2>
        {subtitle && <p className="text-sm text-navy-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, subtitle, action }: { icon?: ReactNode; title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {icon && <div className="text-navy-600 mb-4">{icon}</div>}
      <p className="text-navy-300 font-medium">{title}</p>
      {subtitle && <p className="text-navy-500 text-sm mt-1 max-w-sm">{subtitle}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} width="20" height="20" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 01-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function fmtMoney(n: number | null | undefined): string {
  if (n == null) return '—';
  return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function fmtPct(n: number | null | undefined): string {
  if (n == null) return '—';
  return Number(n).toFixed(1) + '%';
}
