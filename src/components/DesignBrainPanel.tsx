import { useMemo, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { TEMPLATES, type PrintSettings } from '../types/card';
import { buildExportRoutes, DESIGN_RULES, generateDesignConcepts, type DesignConcept, type ExportRoute } from '../utils/designBrain';

interface Props {
  printSettings: PrintSettings;
  onApply: (concept: DesignConcept) => void;
  onRoute: (route: ExportRoute) => void;
}

export function DesignBrainPanel({ printSettings, onApply, onRoute }: Props) {
  const [brief, setBrief] = useState('');
  const [generated, setGenerated] = useState(false);
  const concepts = useMemo(() => generated ? generateDesignConcepts(brief) : [], [brief, generated]);
  const routes = useMemo(() => buildExportRoutes(printSettings), [printSettings]);

  return (
    <section aria-labelledby="design-brain-title" className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-white to-indigo-50/70 p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white"><Sparkles className="h-5 w-5" /></span>
        <div>
          <h2 id="design-brain-title" className="font-display text-base font-black text-wash-navy">عقل التصميم · نسخة محلية</h2>
          <p className="mt-1 text-xs leading-5 text-slate-600">قواعد واضحة تحوّل البريف إلى 3 اتجاهات قابلة للتعديل، من قوالب الاستوديو. لا يستخدم مولّد صور أو نموذج ذكاء اصطناعي في هذه المرحلة.</p>
        </div>
      </div>
      <details className="mt-3 rounded-xl border border-indigo-100 bg-white/80 p-3">
        <summary className="cursor-pointer text-xs font-extrabold text-slate-800">قواعد العقل ومصادرها وحدودها ({DESIGN_RULES.length})</summary>
        <ul className="mt-2 space-y-2.5">
          {DESIGN_RULES.map((item) => <li key={item.id} className="border-t border-slate-100 pt-2">
            <p className="text-[11px] font-bold leading-5 text-slate-800">{item.rule}</p>
            <p className="text-[10px] leading-4 text-slate-600">{item.why}</p>
            <p className="mt-0.5 text-[10px] text-indigo-800">المصدر: {'url' in item && item.url ? <a href={item.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{item.source}</a> : item.source}</p>
          </li>)}
        </ul>
      </details>
      <label htmlFor="design-brief" className="mt-4 block text-xs font-extrabold text-slate-700">البريف واسم النشاط</label>
      <textarea id="design-brief" value={brief} placeholder="مثال فقط: اسم النشاط: شركة مثال\nالخدمات: وصف عام للخدمة" onChange={(event) => { setBrief(event.target.value); setGenerated(false); }} rows={3} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" dir="auto" />
      <button type="button" onClick={() => setGenerated(true)} disabled={!brief.trim()} className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-50">
        <Sparkles className="h-4 w-4" /> ولّد 3 اتجاهات تصميم
      </button>
      {generated && <div className="mt-3 grid gap-2 md:grid-cols-3">
        {concepts.map((concept) => {
          const meta = TEMPLATES.find((item) => item.id === concept.template);
          return <article key={concept.id} className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex gap-1.5" aria-label={`ألوان ${concept.name}`}>{concept.palette.map((color) => <span key={color} className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: color }} />)}</div>
            <h3 className="mt-2 text-sm font-black text-slate-900">{concept.name}</h3>
            <p className="mt-1 text-[11px] leading-5 text-slate-600">{concept.rationale}</p>
            <p className="mt-1 text-[10px] text-slate-500">القالب: {meta?.name ?? concept.template}</p>
            <button type="button" onClick={() => onApply(concept)} className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1.5 text-xs font-bold text-indigo-900 hover:bg-indigo-100">طبّق الاتجاه <ArrowRight className="h-3.5 w-3.5" /></button>
          </article>;
        })}
      </div>}
      <div className="mt-4 border-t border-indigo-100 pt-3">
        <h3 className="text-xs font-black text-slate-800">مخطط المسارات والتصدير</h3>
        <p className="mt-1 text-[11px] leading-5 text-slate-600">الحسابات أدناه من إعدادات الطباعة الحالية، وليست قياس سرعة.</p>
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          {routes.map((route) => <RouteButton key={route.mode} route={route} onClick={() => onRoute(route)} />)}
        </div>
      </div>
    </section>
  );
}

function RouteButton({ route, onClick }: { route: ExportRoute; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="rounded-xl border border-slate-200 bg-white p-3 text-right transition hover:border-indigo-300 hover:bg-indigo-50/50">
    <span className="block text-xs font-black text-slate-900">{route.label} · {route.format}</span>
    <span className="mt-1 block text-[11px] font-bold text-indigo-800">{route.dimensions}</span>
    <span className="mt-0.5 block text-[10px] text-slate-500">{route.dimensionsPx}</span>
    <span className="mt-1.5 block text-[10px] leading-4 text-slate-600">{route.reason}</span>
    <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-indigo-800">انتقل للمسار <ArrowRight className="h-3 w-3" /></span>
  </button>;
}
