import React, { useState } from 'react';
import { Play, Search } from 'lucide-react';
import {
  MEAT_TEMPLATES,
  MODE_LABELS,
  PROTEIN_LABELS,
} from '../data/butcherResearchData';
import { ProteinType, PurchaseMode } from '../types/butcher';
import { formatBRL, formatPct } from '../utils/pricingEngine';

interface MarketReferenceViewProps {
  proteinFilter: 'all' | ProteinType;
  modeFilter: 'all' | PurchaseMode;
  onSimulateTemplate: (templateId: string) => void;
}

export const MarketReferenceView: React.FC<MarketReferenceViewProps> = ({
  proteinFilter,
  modeFilter,
  onSimulateTemplate,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTemplates = MEAT_TEMPLATES.filter((t) => {
    const matchesProtein = proteinFilter === 'all' || t.protein === proteinFilter;
    const matchesMode = modeFilter === 'all' || t.mode === modeFilter;
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      t.name.toLowerCase().includes(term) ||
      t.cuts.some((c) => c.name.toLowerCase().includes(term));
    return matchesProtein && matchesMode && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div className="max-w-2xl">
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Base Técnica de Rendimento, Perdas, Markup e Margem de Mercado
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Exibindo:{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {proteinFilter === 'all' ? 'Todas as Proteínas' : PROTEIN_LABELS[proteinFilter]}
            </strong>{' '}
            ·{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {modeFilter === 'all' ? 'Desossa + Caixaria' : MODE_LABELS[modeFilter]}
            </strong>{' '}
            ({filteredTemplates.length} tabelas)
          </p>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Buscar corte ou peça..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-9 pl-9 pr-3 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 w-60 focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700 dark:focus:border-red-400"
          />
        </div>
      </div>

      {filteredTemplates.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Nenhum modelo encontrado para os filtros selecionados no menu esquerdo.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTemplates.map((template) => {
            const totalLoss = 100 - template.totalYieldPercent;
            return (
              <div
                key={template.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {PROTEIN_LABELS[template.protein]} · {MODE_LABELS[template.mode]} · Preço ref.{' '}
                      <span className="font-mono text-slate-700 dark:text-slate-200">
                        {formatBRL(template.defaultPricePerKg)}/kg
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {template.name}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {template.sourceSummary}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right text-xs font-mono">
                      <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        Rendimento: {formatPct(template.totalYieldPercent)}
                      </div>
                      <div className="text-amber-700 dark:text-amber-400">
                        Perda Total: {formatPct(totalLoss)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSimulateTemplate(template.id)}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 dark:hover:bg-red-600 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      Simular Agora
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-medium">
                        <th className="py-2 pr-4">Corte</th>
                        <th className="py-2 px-3 text-right">Participação / Rendimento</th>
                        <th className="py-2 px-3 text-right">Margem Bruta Mercado</th>
                        <th className="py-2 px-3 text-right">Markup Típico</th>
                        <th className="py-2 pl-3">Observação Comercial</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {template.cuts.map((cut) => (
                        <tr key={cut.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                          <td className="py-2 pr-4 font-medium text-slate-900 dark:text-slate-100">
                            {cut.name}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                            {formatPct(cut.yieldPercent)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                            {cut.marketGrossMarginRange}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                            {cut.marketMarkupBenchmark}
                          </td>
                          <td className="py-2 pl-3 text-slate-600 dark:text-slate-400">
                            {cut.notes}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
