import { useState, useEffect, useRef } from 'react';
import { Bot, Save, Upload, FileText, X, Check } from 'lucide-react';
import { api, type SalesTwinConfig } from '@/lib/supabase';
import { Card, SectionHeader, Spinner, Badge } from '@/components/ui';
import { fmtMoney } from '@/components/ui';

export function SalesTwinConfig() {
  const [config, setConfig] = useState<SalesTwinConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Editable form state
  const [form, setForm] = useState({
    company_name: '',
    product_name: '',
    product_description: '',
    value_propositions: [] as string[],
    min_contract_price: 50000,
    max_discount: 15,
    pricing_models: [] as string[],
    min_seat_count: 1,
    payment_terms: '',
    contract_duration: '',
    sla_capabilities: [] as string[],
    supported_integrations: [] as string[],
    list_price_per_seat: 400,
    compliance_soc2: false,
    compliance_net60: false,
    compliance_custom_sla: false,
    compliance_eu_residency: false,
    knowledge_docs: [] as { name: string; type: string; size: number }[],
  });

  const [newValProp, setNewValProp] = useState('');
  const [newSla, setNewSla] = useState('');
  const [newInteg, setNewInteg] = useState('');
  const [newPm, setNewPm] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const cfg = await api.getConfig();
        setConfig(cfg);
        if (cfg) {
          setForm({
            company_name: cfg.company_name || '',
            product_name: cfg.product_name || '',
            product_description: cfg.product_description || '',
            value_propositions: cfg.value_propositions || [],
            min_contract_price: cfg.min_contract_price ?? 50000,
            max_discount: cfg.max_discount ?? 15,
            pricing_models: cfg.pricing_models || [],
            min_seat_count: cfg.min_seat_count ?? 1,
            payment_terms: cfg.payment_terms || '',
            contract_duration: cfg.contract_duration || '',
            sla_capabilities: cfg.sla_capabilities || [],
            supported_integrations: cfg.supported_integrations || [],
            list_price_per_seat: cfg.list_price_per_seat ?? 400,
            compliance_soc2: cfg.compliance_soc2 ?? false,
            compliance_net60: cfg.compliance_net60 ?? false,
            compliance_custom_sla: cfg.compliance_custom_sla ?? false,
            compliance_eu_residency: cfg.compliance_eu_residency ?? false,
            knowledge_docs: cfg.knowledge_docs || [],
          });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const updated = await api.updateConfig(form);
      setConfig(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : 'Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const docs: { name: string; type: string; size: number }[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      docs.push({ name: f.name, type: f.name.split('.').pop() || 'unknown', size: f.size });
    }
    setForm(f => ({ ...f, knowledge_docs: [...f.knowledge_docs, ...docs] }));
    if (fileRef.current) fileRef.current.value = '';
  };

  const removeDoc = (idx: number) => {
    setForm(f => ({ ...f, knowledge_docs: f.knowledge_docs.filter((_, i) => i !== idx) }));
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner className="text-accent-500" /></div>;

  const addArrItem = (key: 'value_propositions' | 'sla_capabilities' | 'supported_integrations' | 'pricing_models', value: string, setter: (v: string) => void) => {
    if (!value.trim()) return;
    setForm(f => ({ ...f, [key]: [...f[key], value.trim()] }));
    setter('');
  };

  const removeArrItem = (key: 'value_propositions' | 'sla_capabilities' | 'supported_integrations' | 'pricing_models', idx: number) => {
    setForm(f => ({ ...f, [key]: f[key].filter((_, i) => i !== idx) }));
  };

  return (
    <div className="animate-fade-in max-w-3xl">
      <SectionHeader title="Sales Twin Configuration" subtitle="Configure your AI Sales Twin's product knowledge, pricing guardrails, and compliance capabilities" icon={<Bot className="w-6 h-6" />} />

      <div className="space-y-5">
        {/* Company & Product */}
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wide text-navy-300">Company & Product</h3>
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Company Name</label>
                <input className="input" value={form.company_name} onChange={e => setForm(f => ({ ...f, company_name: e.target.value }))} />
              </div>
              <div>
                <label className="label">Product Name</label>
                <input className="input" value={form.product_name} onChange={e => setForm(f => ({ ...f, product_name: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="label">Product Description</label>
              <textarea className="input min-h-[70px] resize-y" value={form.product_description} onChange={e => setForm(f => ({ ...f, product_description: e.target.value }))} />
            </div>
            <div>
              <label className="label">Value Propositions</label>
              <div className="flex gap-2 mb-2">
                <input className="input flex-1" placeholder="Add value proposition..." value={newValProp} onChange={e => setNewValProp(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addArrItem('value_propositions', newValProp, setNewValProp))} />
                <button onClick={() => addArrItem('value_propositions', newValProp, setNewValProp)} className="btn-secondary px-3">Add</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.value_propositions.map((v, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-800 text-navy-200 text-xs">
                    {v}
                    <button onClick={() => removeArrItem('value_propositions', i)} className="text-navy-500 hover:text-rose-400"><X className="w-3 h-3" /></button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Pricing Policies */}
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wide text-navy-300">Pricing Policies <span className="text-amber-400 normal-case ml-1">(server-enforced guardrails)</span></h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Minimum Contract Price ($)</label>
              <input type="number" min="0" className="input" value={form.min_contract_price} onChange={e => setForm(f => ({ ...f, min_contract_price: Number(e.target.value) }))} />
              <p className="text-navy-600 text-xs mt-1">Default: $50,000. Negotiations cannot go below this.</p>
            </div>
            <div>
              <label className="label">Maximum Discount (%)</label>
              <input type="number" min="0" max="100" className="input" value={form.max_discount} onChange={e => setForm(f => ({ ...f, max_discount: Number(e.target.value) }))} />
              <p className="text-navy-600 text-xs mt-1">Default: 15%. The Sales Twin cannot exceed this.</p>
            </div>
            <div>
              <label className="label">List Price Per Seat ($)</label>
              <input type="number" min="0" className="input" value={form.list_price_per_seat} onChange={e => setForm(f => ({ ...f, list_price_per_seat: Number(e.target.value) }))} />
            </div>
            <div>
              <label className="label">Minimum Seat Count</label>
              <input type="number" min="1" className="input" value={form.min_seat_count} onChange={e => setForm(f => ({ ...f, min_seat_count: Number(e.target.value) }))} />
            </div>
          </div>
          <div className="mt-4">
            <label className="label">Supported Pricing Models</label>
            <div className="flex gap-2 mb-2">
              <input className="input flex-1" placeholder="e.g. Per-seat, Annual flat" value={newPm} onChange={e => setNewPm(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addArrItem('pricing_models', newPm, setNewPm))} />
              <button onClick={() => addArrItem('pricing_models', newPm, setNewPm)} className="btn-secondary px-3">Add</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.pricing_models.map((v, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-800 text-navy-200 text-xs">
                  {v}
                  <button onClick={() => removeArrItem('pricing_models', i)} className="text-navy-500 hover:text-rose-400"><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
          </div>
        </Card>

        {/* Business Policies */}
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wide text-navy-300">Business Policies</h3>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="label">Payment Terms</label>
              <input className="input" placeholder="e.g. Net-30" value={form.payment_terms} onChange={e => setForm(f => ({ ...f, payment_terms: e.target.value }))} />
            </div>
            <div>
              <label className="label">Contract Duration</label>
              <input className="input" placeholder="e.g. 12 months" value={form.contract_duration} onChange={e => setForm(f => ({ ...f, contract_duration: e.target.value }))} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">SLA Capabilities</label>
              <div className="flex gap-2 mb-2">
                <input className="input flex-1" placeholder="e.g. 99.9% uptime" value={newSla} onChange={e => setNewSla(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addArrItem('sla_capabilities', newSla, setNewSla))} />
                <button onClick={() => addArrItem('sla_capabilities', newSla, setNewSla)} className="btn-secondary px-3">Add</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.sla_capabilities.map((v, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-800 text-navy-200 text-xs">
                    {v}
                    <button onClick={() => removeArrItem('sla_capabilities', i)} className="text-navy-500 hover:text-rose-400"><X className="w-3 h-3" /></button>
                  </span>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Supported Integrations</label>
              <div className="flex gap-2 mb-2">
                <input className="input flex-1" placeholder="e.g. Salesforce" value={newInteg} onChange={e => setNewInteg(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addArrItem('supported_integrations', newInteg, setNewInteg))} />
                <button onClick={() => addArrItem('supported_integrations', newInteg, setNewInteg)} className="btn-secondary px-3">Add</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.supported_integrations.map((v, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-800 text-navy-200 text-xs">
                    {v}
                    <button onClick={() => removeArrItem('supported_integrations', i)} className="text-navy-500 hover:text-rose-400"><X className="w-3 h-3" /></button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Compliance Capabilities */}
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wide text-navy-300">Compliance Capabilities</h3>
          <p className="text-navy-500 text-xs mb-4">Toggle which compliance requirements your company actually supports. The Sales Twin will never fabricate compliance evidence.</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'compliance_soc2', label: 'SOC2 Type II', val: form.compliance_soc2 },
              { key: 'compliance_net60', label: 'Net-60 Payment Terms', val: form.compliance_net60 },
              { key: 'compliance_custom_sla', label: 'Custom SLA', val: form.compliance_custom_sla },
              { key: 'compliance_eu_residency', label: 'EU Data Residency', val: form.compliance_eu_residency },
            ].map(req => (
              <label key={req.key} className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${req.val ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-navy-700 bg-navy-950 hover:border-navy-600'}`}>
                <input type="checkbox" checked={req.val} onChange={e => setForm(f => ({ ...f, [req.key]: e.target.checked }))} className="w-4 h-4 rounded accent-emerald-500" />
                <span className={`text-sm ${req.val ? 'text-emerald-300' : 'text-navy-300'}`}>{req.label}</span>
              </label>
            ))}
          </div>
        </Card>

        {/* Knowledge Base */}
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wide text-navy-300">Knowledge Base</h3>
          <p className="text-navy-500 text-xs mb-3">Upload product specs, security documents, compliance evidence, and case studies. Supported: PDF, TXT, DOCX.</p>
          <input ref={fileRef} type="file" accept=".pdf,.txt,.docx" multiple onChange={handleFileUpload} className="hidden" />
          <button onClick={() => fileRef.current?.click()} className="btn-secondary flex items-center gap-2 text-sm">
            <Upload className="w-4 h-4" /> Upload Documents
          </button>
          {form.knowledge_docs.length > 0 && (
            <div className="mt-4 space-y-2">
              {form.knowledge_docs.map((doc, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-navy-950 border border-navy-800">
                  <FileText className="w-4 h-4 text-accent-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{doc.name}</p>
                    <p className="text-navy-500 text-xs">{doc.type.toUpperCase()} · {(doc.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <button onClick={() => removeDoc(i)} className="text-navy-500 hover:text-rose-400"><X className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}
          <p className="text-navy-600 text-xs mt-3">Documents are stored as metadata references. Buyer agents never see internal seller documents.</p>
        </Card>

        {/* Save */}
        <div className="flex items-center gap-3">
          <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <Spinner className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            Save Configuration
          </button>
          {saved && (
            <span className="flex items-center gap-1.5 text-emerald-400 text-sm animate-fade-in">
              <Check className="w-4 h-4" /> Saved
            </span>
          )}
        </div>
      </div>

      <div className="mt-4">
        <Badge variant="warning">DEMO MODE</Badge>
        <span className="text-navy-600 text-xs ml-2">Pricing guardrails (min ${fmtMoney(form.min_contract_price)}, max {form.max_discount}% discount) are enforced server-side.</span>
      </div>
    </div>
  );
}
