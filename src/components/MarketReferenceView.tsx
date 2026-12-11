import React, { useState } from 'react';
import { Play, Search, X } from 'lucide-react';
import {
  MEAT_TEMPLATES,
  MODE_LABELS,
  PROTEIN_LABELS,
} from '../data/butcherResearchData';
import { MeatTemplate, ProteinType, PurchaseMode } from '../types/butcher';
import { formatBRL, formatPct } from '../utils/pricingEngine';

interface MarketReferenceViewProps {
  proteinFilter: 'all' | ProteinType;
  modeFilter: 'all' | PurchaseMode;
  onSimulateTemplate: (templateId: string) => void;
}

export interface RankedMarketTemplate {
  template: MeatTemplate;
  matchRank: 0 | 1 | 2 | 3;
  titleMatched: boolean;
  matchedCutIds: Set<string>;
}

export function normalizeMarketSearchText(text: string | null | undefined): string {
  if (typeof text !== 'string') return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_/.,()]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function matchesSingleField(fieldValue: string | null | undefined, queryTokens: string[]): boolean {
  if (queryTokens.length === 0) return true;
  const normalizedField = normalizeMarketSearchText(fieldValue);
  if (!normalizedField) return false;

  if (queryTokens.every((token) => normalizedField.includes(token))) {
    return true;
  }

  if (queryTokens.length === 1 && queryTokens[0].length >= 4) {
    const compactField = normalizedField.replace(/\s+/g, '');
    if (compactField.includes(queryTokens[0])) {
      return true;
    }
  }

  return false;
}

export function filterAndRankMarketTemplates(
  templates: ReadonlyArray<MeatTemplate>,
  proteinFilter: 'all' | ProteinType,
  modeFilter: 'all' | PurchaseMode,
  searchTerm: string
): {
  filterMatchedTemplates: MeatTemplate[];
  rankedTemplates: RankedMarketTemplate[];
} {
  const filterMatchedTemplates = templates.filter((t) => {
    const matchesProtein = proteinFilter === 'all' || t.protein === proteinFilter;
    const matchesMode = modeFilter === 'all' || t.mode === modeFilter;
    return matchesProtein && matchesMode;
  });

  const normalizedQuery = normalizeMarketSearchText(searchTerm);
  if (!normalizedQuery) {
    return {
      filterMatchedTemplates,
      rankedTemplates: filterMatchedTemplates.map((template) => ({
        template,
        matchRank: 0,
        titleMatched: false,
        matchedCutIds: new Set<string>(),
      })),
    };
  }

  const queryTokens = normalizedQuery.split(' ');
  const matched: Array<RankedMarketTemplate & { originalIndex: number }> = [];

  filterMatchedTemplates.forEach((template, originalIndex) => {
    const titleMatched = matchesSingleField(template.name, queryTokens);

    const matchedCutIds = new Set<string>();
    for (const cut of template.cuts) {
      if (matchesSingleField(cut.name, queryTokens)) {
        matchedCutIds.add(cut.id);
      }
    }

    const infoMatched =
      matchesSingleField(template.sourceSummary, queryTokens) ||
      matchesSingleField(template.protein, queryTokens) ||
      matchesSingleField(PROTEIN_LABELS[template.protein], queryTokens) ||
      matchesSingleField(template.mode, queryTokens) ||
      matchesSingleField(MODE_LABELS[template.mode], queryTokens);

    if (!titleMatched && matchedCutIds.size === 0 && !infoMatched) {
      return;
    }

    const matchRank: 1 | 2 | 3 = titleMatched ? 1 : matchedCutIds.size > 0 ? 2 : 3;

    matched.push({
      template,
      matchRank,
      titleMatched,
      matchedCutIds,
      originalIndex,
    });
  });

  matched.sort((a, b) => a.matchRank - b.matchRank || a.originalIndex - b.originalIndex);

  return {
    filterMatchedTemplates,
    rankedTemplates: matched.map(({ template, matchRank, titleMatched, matchedCutIds }) => ({
      template,
      matchRank,
      titleMatched,
      matchedCutIds,
    })),
  };
}

export const MarketReferenceView: React.FC<MarketReferenceViewProps> = ({
  proteinFilter,
  modeFilter,
  onSimulateTemplate,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const trimmedSearchTerm = searchTerm.trim();
  const hasSearchTerm = trimmedSearchTerm.length > 0;

  const { filterMatchedTemplates, rankedTemplates } = filterAndRankMarketTemplates(
    MEAT_TEMPLATES,
    proteinFilter,
    modeFilter,
    searchTerm
  );

  return (
    <div className="space-y-5">
      <div className="saas-card rounded-xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            Base Técnica de Rendimento, Perdas, Markup e Margem de Mercado
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Exibindo:{' '}
            <strong className="font-medium text-slate-800 dark:text-slate-200">
              {proteinFilter === 'all' ? 'Todas as Proteínas' : PROTEIN_LABELS[proteinFilter]}
            </strong>{' '}
            ·{' '}
            <strong className="font-medium text-slate-800 dark:text-slate-200">
              {modeFilter === 'all' ? 'Desossa + Caixaria' : MODE_LABELS[modeFilter]}
            </strong>{' '}
            ({rankedTemplates.length} tabelas)
          </p>
        </div>

        <div className="relative w-full sm:w-64 min-w-0">
          <Search
            className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Buscar corte ou peça nas referências de mercado"
            placeholder="Buscar corte ou peça..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && searchTerm.length > 0) {
                e.preventDefault();
                setSearchTerm('');
              }
            }}
            className="w-full h-9 pl-8.5 pr-9 text-xs bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700 dark:focus:border-red-400 transition-colors"
          />
          {searchTerm.length > 0 && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Limpar busca nas referências de mercado"
              title="Limpar busca"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {rankedTemplates.length === 0 ? (
        <div className="saas-card rounded-xl p-8 text-center space-y-3">
          {hasSearchTerm && filterMatchedTemplates.length > 0 ? (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Nenhum modelo ou corte encontrado para{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  "{trimmedSearchTerm}"
                </strong>
                {(proteinFilter !== 'all' || modeFilter !== 'all') && (
                  <> nos filtros atuais</>
                )}
                .
              </p>
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="h-8 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                Limpar pesquisa
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Nenhum modelo encontrado para os filtros de proteína e modalidade selecionados no menu esquerdo.
              </p>
              {hasSearchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="h-8 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  Limpar pesquisa
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {rankedTemplates.map(({ template, titleMatched, matchedCutIds }) => {
            const totalLoss = 100 - template.totalYieldPercent;
            const showCutHighlight = hasSearchTerm && !titleMatched && matchedCutIds.size > 0;

            return (
              <div
                key={template.id}
                className="saas-card rounded-xl overflow-hidden"
              >
                <div className="px-4 sm:px-6 py-4 flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {PROTEIN_LABELS[template.protein]} · {MODE_LABELS[template.mode]} · Preço ref.{' '}
                      <span className="font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                        {formatBRL(template.defaultPricePerKg)}/kg
                      </span>
                    </div>
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {template.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {template.sourceSummary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 sm:shrink-0">
                    <div className="text-left sm:text-right text-xs font-mono tabular-nums">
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
                      title="Carrega este modelo técnico no lote ativo para simulação"
                      className="h-8 px-3 text-xs font-semibold text-white bg-red-700 dark:bg-red-600 rounded-lg hover:bg-red-800 dark:hover:bg-red-500 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      Simular Agora
                    </button>
                  </div>
                </div>

                {/* Mobile (< 768px): cartões por corte sem rolagem horizontal */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
                  {template.cuts.map((cut) => {
                    const isMatchedCut = showCutHighlight && matchedCutIds.has(cut.id);
                    return (
                      <div
                        key={cut.id}
                        className={
                          isMatchedCut
                            ? 'px-4 py-3 space-y-2.5 bg-red-50/55 dark:bg-red-950/20'
                            : 'px-4 py-3 space-y-2.5'
                        }
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-1.5">
                            <span
                              className={
                                isMatchedCut
                                  ? 'text-[13px] font-semibold text-red-800 dark:text-red-300'
                                  : 'text-[13px] font-semibold text-slate-900 dark:text-slate-100'
                              }
                            >
                              {cut.name}
                            </span>
                            {isMatchedCut && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium text-red-700 dark:text-red-300 bg-red-100/80 dark:bg-red-900/40">
                                Corte encontrado
                              </span>
                            )}
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                              Participação / Rendimento
                            </div>
                            <div className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                              {formatPct(cut.yieldPercent)}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              Margem Bruta Mercado
                            </div>
                            <div className="mt-0.5 text-xs font-mono font-medium text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                              {cut.marketGrossMarginRange}
                            </div>
                          </div>

                          <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              Markup Típico
                            </div>
                            <div className="mt-0.5 text-xs font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                              {cut.marketMarkupBenchmark}
                            </div>
                          </div>
                        </div>

                        <div className="min-w-0">
                          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            Observação Comercial
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {cut.notes}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop (>= 768px): tabela completa preservada */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 pl-6 pr-4">Corte</th>
                        <th className="py-2.5 px-3 text-right">Participação / Rendimento</th>
                        <th className="py-2.5 px-3 text-right">Margem Bruta Mercado</th>
                        <th className="py-2.5 px-3 text-right">Markup Típico</th>
                        <th className="py-2.5 pl-3 pr-6">Observação Comercial</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                      {template.cuts.map((cut) => {
                        const isMatchedCut = showCutHighlight && matchedCutIds.has(cut.id);
                        return (
                          <tr
                            key={cut.id}
                            className={
                              isMatchedCut
                                ? 'bg-red-50/55 dark:bg-red-950/20 hover:bg-red-50/80 dark:hover:bg-red-950/30 transition-colors'
                                : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors'
                            }
                          >
                            <td className="py-2.5 pl-6 pr-4 font-medium text-slate-900 dark:text-slate-100">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={
                                    isMatchedCut
                                      ? 'font-semibold text-red-800 dark:text-red-300'
                                      : undefined
                                  }
                                >
                                  {cut.name}
                                </span>
                                {isMatchedCut && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium text-red-700 dark:text-red-300 bg-red-100/80 dark:bg-red-900/40">
                                    Corte encontrado
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                              {formatPct(cut.yieldPercent)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                              {cut.marketGrossMarginRange}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                              {cut.marketMarkupBenchmark}
                            </td>
                            <td className="py-2.5 pl-3 pr-6 text-slate-500 dark:text-slate-400">
                              {cut.notes}
                            </td>
                          </tr>
                        );
                      })}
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
