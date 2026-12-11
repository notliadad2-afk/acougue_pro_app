import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Download,
  FileText,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { MEAT_TEMPLATES, MODE_LABELS, PROTEIN_LABELS } from '../data/butcherResearchData';
import {
  BatchCalculationSummary,
  PricingStageTab,
} from '../types/butcher';
import { generateBatchPdfReport } from '../utils/pdfReportGenerator';
import { formatBRL, formatKg, formatPct, normalizeSearchText } from '../utils/pricingEngine';
import { EditableNumberField } from './EditableNumberField';
import { InfoTooltip } from './InfoTooltip';
import { ToastTone } from './ToastContainer';

interface PricingStagesViewProps {
  summary: BatchCalculationSummary;
  activeStage: PricingStageTab;
  cutSearchQuery: string;
  onClearCutSearch: () => void;
  onSelectTemplateFromSearch: (templateId: string) => void;
  onSelectStage: (stage: PricingStageTab) => void;
  onUpdateCutOverride: (
    cutId: string,
    patch: {
      customYieldPercent?: number;
      customNetMarginPercent?: number;
      customPracticedPricePerKg?: number;
    }
  ) => void;
  onResetOverrides: () => void;
  onNotify?: (message: string, tone?: ToastTone) => void;
}

const CATEGORY_LABEL: Record<string, string> = {
  nobre: 'Corte Nobre',
  primeira: 'Primeira',
  segunda: 'Segunda / Giro',
  subproduto: 'Subproduto / Moída',
};

const STAGE_PILL_LABELS: { id: PricingStageTab; short: string }[] = [
  { id: 1, short: '01. Entrada' },
  { id: 2, short: '02. Perdas' },
  { id: 3, short: '03. Markup' },
  { id: 4, short: '04. Margem' },
  { id: 5, short: '05. Vitrine' },
];

export const PricingStagesView: React.FC<PricingStagesViewProps> = ({
  summary,
  activeStage,
  cutSearchQuery,
  onClearCutSearch,
  onSelectTemplateFromSearch,
  onSelectStage,
  onUpdateCutOverride,
  onResetOverrides,
  onNotify,
}) => {
  const normalizedQuery = normalizeSearchText(cutSearchQuery);
  const isSearchActive = normalizedQuery.length > 0;
  const displayedCuts = isSearchActive
    ? summary.cuts.filter((c) => normalizeSearchText(c.name).includes(normalizedQuery))
    : summary.cuts;

  const fallbackTemplateMatches =
    isSearchActive && displayedCuts.length === 0
      ? MEAT_TEMPLATES.filter((t) =>
          t.cuts.some((c) => normalizeSearchText(c.name).includes(normalizedQuery))
        ).slice(0, 4)
      : [];

  const alertedCuts = displayedCuts.filter((c) => c.marginAlertStatus !== 'ok');
  const hasCriticalAlert = alertedCuts.some((c) => c.marginAlertStatus === 'critical');

  const rawTotalYieldPercent = summary.cuts.reduce((sum, c) => sum + c.yieldPercent, 0);
  const hasYieldOverflow = Math.round(rawTotalYieldPercent * 10) / 10 > 100;

  const handleExportCSV = () => {
    try {
      const headers = [
        'Corte',
        'Categoria',
        'Rendimento (%)',
        'Peso Restante (kg)',
        'Perda (kg)',
        'Custo Alocado (R$/kg)',
        'Markup (x)',
        'Margem Bruta (%)',
        'Margem Liquida (%)',
        'Preco Sugerido (R$/kg)',
        'Preco Praticado (R$/kg)',
        'Faturamento (R$)',
        'Lucro Liquido (R$)',
      ];
      const rows = summary.cuts.map((c) => [
        `"${c.name}"`,
        `"${CATEGORY_LABEL[c.category]}"`,
        c.yieldPercent.toFixed(1),
        c.remainingWeightKg.toFixed(2),
        c.lostWeightKg.toFixed(2),
        c.allocatedCostPerKg.toFixed(2),
        c.markupMultiplier.toFixed(2),
        c.effectiveGrossMarginPercent.toFixed(1),
        c.effectiveNetMarginPercent.toFixed(1),
        c.suggestedPricePerKg.toFixed(2),
        c.practicedPricePerKg.toFixed(2),
        c.projectedRevenue.toFixed(2),
        c.projectedNetProfit.toFixed(2),
      ]);
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
      const link = document.createElement('a');
      link.href = encodeURI(csvContent);
      link.download = `tabela_final_${summary.batch.code.toLowerCase()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onNotify?.(`Arquivo CSV de ${summary.batch.code} exportado com sucesso.`, 'success');
    } catch {
      onNotify?.('Não foi possível exportar o arquivo CSV.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Stage Context & Step Bar */}
      <div className="saas-card rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-display font-semibold text-slate-900 dark:text-slate-100 text-sm mr-2">
              {summary.template.name}
            </span>
            <span>{PROTEIN_LABELS[summary.batch.protein]}</span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              {' '}·{' '}
            </span>
            <span>{MODE_LABELS[summary.batch.mode]}</span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              {' '}·{' '}
            </span>
            <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
              {summary.batch.code}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {Object.keys(summary.batch.cutOverrides).length > 0 && (
              <button
                type="button"
                onClick={onResetOverrides}
                className="h-8 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Resetar Ajustes
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                try {
                  generateBatchPdfReport(summary);
                  onNotify?.(`Relatório PDF de ${summary.batch.code} exportado com sucesso.`, 'success');
                } catch {
                  onNotify?.('Não foi possível gerar o relatório PDF.', 'error');
                }
              }}
              className="h-8 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-red-700 dark:text-red-400" aria-hidden="true" />
              Baixar PDF
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="h-8 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Exportar CSV
            </button>
            {activeStage > 1 && (
              <button
                type="button"
                onClick={() => onSelectStage((activeStage - 1) as PricingStageTab)}
                className="h-8 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Anterior
              </button>
            )}
            {activeStage < 5 && (
              <button
                type="button"
                onClick={() => onSelectStage((activeStage + 1) as PricingStageTab)}
                className="h-8 px-3 text-xs font-semibold text-white bg-red-700 dark:bg-red-600 rounded-lg hover:bg-red-800 dark:hover:bg-red-500 inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              >
                Próxima Etapa
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive 5-Stage Progress Switcher */}
        <nav
          aria-label="Etapas da precificação"
          className="px-4 sm:px-6 py-2 bg-slate-50/75 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-1.5 overflow-x-auto"
        >
          {STAGE_PILL_LABELS.map((step) => {
            const isCurrent = activeStage === step.id;
            return (
              <button
                key={step.id}
                type="button"
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => onSelectStage(step.id)}
                className={`h-7 px-3 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-all ${
                  isCurrent
                    ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 font-semibold shadow-2xs ring-1 ring-slate-200 dark:ring-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-800/50'
                }`}
              >
                {step.short}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Active Cut Search Filter Banner */}
      {isSearchActive && (
        <div className="bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/90 dark:border-amber-800/70 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors">
          <div className="flex items-center gap-2 text-xs text-slate-800 dark:text-amber-100">
            <Search className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              Filtro ativo: <strong>"{cutSearchQuery}"</strong> · Exibindo{' '}
              <strong className="font-mono">{displayedCuts.length}</strong> de{' '}
              <strong className="font-mono">{summary.cuts.length}</strong> cortes de{' '}
              <strong>{summary.template.name}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={onClearCutSearch}
            className="h-7 px-2.5 text-xs font-medium text-slate-800 dark:text-amber-100 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-md hover:bg-amber-100/60 dark:hover:bg-amber-900/50 inline-flex items-center gap-1 transition-colors"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Mostrar todos os cortes
          </button>
        </div>
      )}

      {/* Margin Below Category Minimum Alert Banner */}
      {alertedCuts.length > 0 && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-3 transition-colors ${
            hasCriticalAlert
              ? 'bg-rose-50/85 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/80 text-rose-900 dark:text-rose-100'
              : 'bg-amber-50/85 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-100'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                hasCriticalAlert
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="font-semibold">
                {alertedCuts.length === 1
                  ? `1 corte abaixo da média mínima recomendada para a categoria`
                  : `${alertedCuts.length} cortes abaixo da média mínima recomendada para a categoria`}
              </div>
              <div
                className={`mt-0.5 ${
                  hasCriticalAlert
                    ? 'text-rose-800/85 dark:text-rose-200/90'
                    : 'text-amber-800/85 dark:text-amber-200/90'
                }`}
              >
                {alertedCuts
                  .map(
                    (c) =>
                      `${c.name} (${formatPct(c.effectiveNetMarginPercent)} líq. / mín. ${formatPct(c.categoryMinNetMarginPercent)})`
                  )
                  .join(' · ')}
              </div>
            </div>
          </div>
          {activeStage !== 4 && activeStage !== 5 && (
            <button
              type="button"
              onClick={() => onSelectStage(4)}
              className={`h-8 px-3 text-xs font-medium bg-white dark:bg-slate-900 rounded-lg border transition-colors shrink-0 ${
                hasCriticalAlert
                  ? 'border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 hover:bg-rose-100/60 dark:hover:bg-rose-900/50'
                  : 'border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100/60 dark:hover:bg-amber-900/50'
              }`}
            >
              Revisar Margens (Etapa 04)
            </button>
          )}
        </div>
      )}

      {/* Empty Search Fallback inside Pricing Stages */}
      {isSearchActive && displayedCuts.length === 0 && (
        <div className="saas-card rounded-xl p-6 space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            O corte <strong className="text-slate-900 dark:text-slate-100">"{cutSearchQuery}"</strong> não faz parte de{' '}
            <strong className="text-slate-900 dark:text-slate-100">{summary.template.name}</strong>.
          </p>
          {fallbackTemplateMatches.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Peças que possuem esse corte (clique para carregar):
              </div>
              <div className="flex flex-wrap gap-2">
                {fallbackTemplateMatches.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelectTemplateFromSearch(tpl.id)}
                    className="h-8 px-3 text-xs font-medium text-white bg-red-700 dark:bg-red-600 hover:bg-red-800 dark:hover:bg-red-500 rounded-lg transition-colors"
                  >
                    {tpl.name} ({PROTEIN_LABELS[tpl.protein]})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stage 1: Entrada */}
      {activeStage === 1 && (!isSearchActive || displayedCuts.length > 0) && (
        <div className="saas-card rounded-xl overflow-hidden">
          <div className="px-4 sm:px-6 py-5 border-b border-slate-100 dark:border-slate-800/80">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Etapa 01 · Preço de Entrada e Composição do Lote Bruto
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Valores brutos da nota fiscal antes da aplicação das perdas de desossa ou limpeza do vácuo. Para alterar o peso ou preço da nota, digite nos campos acima.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800/80 bg-slate-50/60 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800/80">
            <div className="px-4 sm:px-6 py-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Peso Bruto de Entrada</div>
              <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                {formatKg(summary.entryWeightKg)}
              </div>
            </div>
            <div className="px-4 sm:px-6 py-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Preço Pago na Nota</div>
              <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                {formatBRL(summary.entryPricePerKg)}/kg
              </div>
            </div>
            <div className="px-4 sm:px-6 py-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Valor Total da Nota (Investimento)</div>
              <div className="mt-1 font-mono text-xl font-bold text-red-700 dark:text-red-400 whitespace-nowrap tabular-nums">
                {formatBRL(summary.totalInvestment)}
              </div>
            </div>
          </div>

          {/* Mobile (< 768px): cartões por corte */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {displayedCuts.map((cut) => (
              <div
                key={cut.cutId}
                className={`px-4 py-3 space-y-2.5 ${
                  isSearchActive ? 'bg-amber-50/40 dark:bg-amber-950/25' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                      {cut.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {CATEGORY_LABEL[cut.category]}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Participação Esperada
                    </div>
                    <div className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                      {formatPct(cut.yieldPercent)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Preço Nota Referência
                    </div>
                    <div className="mt-0.5 text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {formatBRL(summary.entryPricePerKg)}/kg
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Custo Alocado no Lote
                    </div>
                    <div className="mt-0.5 text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {formatBRL(cut.allocatedTotalCost)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop (>= 768px): tabela original preservada */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-6 pr-4">Corte Previsto</th>
                  <th className="py-2.5 px-3">Categoria</th>
                  <th className="py-2.5 px-3 text-right">Participação Esperada (%)</th>
                  <th className="py-2.5 px-3 text-right">Preço Nota Referência</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Custo Alocado no Lote</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[13px]">
                {displayedCuts.map((cut) => (
                  <tr
                    key={cut.cutId}
                    className={
                      isSearchActive
                        ? 'bg-amber-50/40 dark:bg-amber-950/25 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors'
                        : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors'
                    }
                  >
                    <td className="py-2.5 pl-6 pr-4 font-medium text-slate-900 dark:text-slate-100">
                      {cut.name}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {CATEGORY_LABEL[cut.category]}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {formatPct(cut.yieldPercent)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {formatBRL(summary.entryPricePerKg)}/kg
                    </td>
                    <td className="py-2.5 pl-3 pr-6 text-right font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                      {formatBRL(cut.allocatedTotalCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stage 2: Perdas e Rendimento */}
      {activeStage === 2 && (!isSearchActive || displayedCuts.length > 0) && (
        <div className="saas-card rounded-xl overflow-hidden">
          <div className="px-4 sm:px-6 py-5 border-b border-slate-100 dark:border-slate-800/80">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Etapa 02 · Perdas Pós-Desossa, Limpeza de Caixaria e Peso Restante
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Desconta automaticamente ossos, sebo, aparas descartadas e exsudação do vácuo para apurar o custo real do quilo vendável. Ajuste o rendimento (%) diretamente na coluna editável.
            </p>
          </div>

          {hasYieldOverflow && (
            <div
              role="status"
              className="px-4 sm:px-6 py-3 bg-amber-50/90 dark:bg-amber-950/45 border-b border-amber-200 dark:border-amber-800/80 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-100"
            >
              <AlertTriangle
                className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <span className="font-semibold">
                  Soma dos rendimentos informados: {formatPct(rawTotalYieldPercent)}
                </span>
                <span className="text-amber-800/90 dark:text-amber-200/90">
                  {' '}
                  — O total dos cortes ultrapassou 100%. Para manter a consistência do peso aproveitável, o rendimento calculado do lote permanece limitado a{' '}
                  <strong className="font-mono">100,0%</strong>.
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800/80 bg-slate-50/60 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800/80">
            <div className="px-4 sm:px-6 py-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Rendimento Aproveitável</div>
              <div className="mt-1 font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                {formatPct(summary.totalYieldPercent)}
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap tabular-nums">
                {formatKg(summary.remainingWeightKg)} para vitrine
              </div>
            </div>
            <div className="px-4 sm:px-6 py-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Perda / Quebra Total</div>
              <div className="mt-1 font-mono text-xl font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap tabular-nums">
                {formatKg(summary.totalLostWeightKg)}
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap tabular-nums">
                {formatPct(summary.totalLossPercent)} do peso bruto
              </div>
            </div>
            <div className="px-4 sm:px-6 py-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Custo Médio Pós-Perda</div>
              <div className="mt-1 font-mono text-xl font-bold text-red-700 dark:text-red-400 whitespace-nowrap tabular-nums">
                {formatBRL(summary.averageRealCostPerKg)}/kg
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap tabular-nums">
                +{formatPct(summary.costIncreasePercentDueToLoss)} sobre a nota
              </div>
            </div>
            <div className="px-4 sm:px-6 py-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Detalhe da Perda</div>
              <div className="mt-1 font-mono text-xs text-slate-700 dark:text-slate-200 space-y-0.5 tabular-nums">
                {summary.boneLostKg > 0 && (
                  <div className="whitespace-nowrap">Ossos: {formatKg(summary.boneLostKg)}</div>
                )}
                {summary.fatTrimLostKg > 0 && (
                  <div className="whitespace-nowrap">Gordura/Refile: {formatKg(summary.fatTrimLostKg)}</div>
                )}
                <div className="whitespace-nowrap">Evap./Vácuo: {formatKg(summary.evaporationOrDripLostKg)}</div>
              </div>
            </div>
          </div>

          {/* Mobile (< 768px): cartões por corte com campo editável */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {displayedCuts.map((cut) => (
              <div
                key={cut.cutId}
                className={`px-4 py-3 space-y-2.5 ${
                  isSearchActive ? 'bg-amber-50/40 dark:bg-amber-950/25' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                    {cut.name}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {cut.notes}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 min-w-0">
                    <span>Rendimento (Editável)</span>
                    <InfoTooltip
                      title={`Rendimento: ${cut.name}`}
                      description={`De ${formatKg(summary.entryWeightKg)} brutos, ${formatPct(cut.yieldPercent)} viram ${formatKg(cut.remainingWeightKg)} limpos. A perda reduz a massa vendável e eleva o custo real de ${formatBRL(summary.entryPricePerKg)} para ${formatBRL(cut.allocatedCostPerKg)}/kg.`}
                      formula={`${formatKg(summary.entryWeightKg)} × ${formatPct(cut.yieldPercent)} = ${formatKg(cut.remainingWeightKg)}`}
                      ariaLabel={`Como o rendimento de ${cut.name} é calculado`}
                    />
                  </span>
                  <EditableNumberField
                    compact
                    ariaLabel={`Rendimento percentual para ${cut.name}`}
                    value={Number(cut.yieldPercent.toFixed(1))}
                    onChange={(v) =>
                      onUpdateCutOverride(cut.cutId, {
                        customYieldPercent: Math.max(0.5, Math.min(100, v)),
                      })
                    }
                    min={0.5}
                    max={100}
                    step={0.5}
                    suffix="%"
                    className="w-28 shrink-0"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Peso Restante (kg)
                    </div>
                    <div className="mt-0.5 text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {formatKg(cut.remainingWeightKg)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Perda Rateada (kg)
                    </div>
                    <div className="mt-0.5 text-xs font-mono text-amber-700 dark:text-amber-400 tabular-nums whitespace-nowrap">
                      {formatKg(cut.lostWeightKg)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Custo Real Médio
                    </div>
                    <div className="mt-0.5 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {formatBRL(cut.uniformRealCostPerKg)}/kg
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Custo Alocado Corte
                    </div>
                    <div className="mt-0.5 text-xs font-mono font-semibold text-red-700 dark:text-red-400 tabular-nums whitespace-nowrap">
                      {formatBRL(cut.allocatedCostPerKg)}/kg
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop (>= 768px): tabela original preservada */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-6 pr-4">Corte</th>
                  <th className="py-2.5 px-3 text-right">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Rendimento (Editável)</span>
                      <InfoTooltip
                        title="Rendimento de Carne Limpa (%)"
                        description="Percentual do peso bruto de entrada que se transforma neste corte vendável após desossa, ossos, gordura descartada e exsudação."
                        formula="Peso Restante = Peso Entrada × (Rendimento ÷ 100)"
                      />
                    </span>
                  </th>
                  <th className="py-2.5 px-3 text-right">Peso Restante (kg)</th>
                  <th className="py-2.5 px-3 text-right">Perda Rateada (kg)</th>
                  <th className="py-2.5 px-3 text-right">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Custo Real Médio</span>
                      <InfoTooltip
                        title="Custo Real Médio Pós-Perda"
                        description="Custo uniforme por quilo aproveitável depois que ossos, sebo e quebra são removidos do lote inteiro."
                        formula="Custo Médio = Investimento Total ÷ Peso Restante Total"
                      />
                    </span>
                  </th>
                  <th className="py-2.5 pl-3 pr-6 text-right">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Custo Alocado Corte</span>
                      <InfoTooltip
                        title="Custo Alocado por Nobreza do Corte"
                        description="Distribui o valor da nota fiscal entre cortes nobres e cortes de segunda proporcionalmente ao valor comercial, somando 100% do investimento."
                        formula="Σ (Custo Alocado × Peso Restante) = Total da Nota"
                      />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[13px]">
                {displayedCuts.map((cut) => (
                  <tr
                    key={cut.cutId}
                    className={
                      isSearchActive
                        ? 'bg-amber-50/40 dark:bg-amber-950/25 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors'
                        : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors'
                    }
                  >
                    <td className="py-2.5 pl-6 pr-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{cut.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{cut.notes}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <InfoTooltip
                          title={`Rendimento: ${cut.name}`}
                          description={`De ${formatKg(summary.entryWeightKg)} brutos, ${formatPct(cut.yieldPercent)} viram ${formatKg(cut.remainingWeightKg)} limpos. A perda reduz a massa vendável e eleva o custo real de ${formatBRL(summary.entryPricePerKg)} para ${formatBRL(cut.allocatedCostPerKg)}/kg.`}
                          formula={`${formatKg(summary.entryWeightKg)} × ${formatPct(cut.yieldPercent)} = ${formatKg(cut.remainingWeightKg)}`}
                          ariaLabel={`Como o rendimento de ${cut.name} é calculado`}
                        />
                        <EditableNumberField
                          compact
                          ariaLabel={`Rendimento percentual para ${cut.name}`}
                          value={Number(cut.yieldPercent.toFixed(1))}
                          onChange={(v) =>
                            onUpdateCutOverride(cut.cutId, {
                              customYieldPercent: Math.max(0.5, Math.min(100, v)),
                            })
                          }
                          min={0.5}
                          max={100}
                          step={0.5}
                          suffix="%"
                          className="w-24"
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                      {formatKg(cut.remainingWeightKg)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-amber-700 dark:text-amber-400 whitespace-nowrap tabular-nums">
                      {formatKg(cut.lostWeightKg)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {formatBRL(cut.uniformRealCostPerKg)}/kg
                    </td>
                    <td className="py-2.5 pl-3 pr-6 text-right font-mono font-semibold text-red-700 dark:text-red-400 whitespace-nowrap tabular-nums">
                      {formatBRL(cut.allocatedCostPerKg)}/kg
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stage 3: Markup */}
      {activeStage === 3 && (!isSearchActive || displayedCuts.length > 0) && (
        <div className="saas-card rounded-xl overflow-hidden">
          <div className="px-4 sm:px-6 py-5 border-b border-slate-100 dark:border-slate-800/80">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Etapa 03 · Preço de Markup, Despesas Fixas e Ponto de Equilíbrio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Fórmula pelo divisor comercial: Preço = Custo Real ÷ [1 − (Despesas + Impostos + Margem Líquida)].
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800/80 bg-slate-50/60 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800/80">
            <div className="px-4 sm:px-6 py-4">
              <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <span>Carga Operacional + Impostos</span>
                <InfoTooltip
                  title="Carga Operacional + Impostos"
                  description="Soma das despesas fixas e impostos/cartão configurados no painel superior. Incide sobre o preço final de venda."
                  formula="Carga = Despesas Fixas (%) + Impostos/Cartão (%)"
                />
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                {formatPct(
                  summary.batch.costSettings.fixedExpensesPercent +
                    summary.batch.costSettings.taxesAndCardFeesPercent
                )}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Fixas {formatPct(summary.batch.costSettings.fixedExpensesPercent)} · Impostos/Cartão{' '}
                {formatPct(summary.batch.costSettings.taxesAndCardFeesPercent)}
              </div>
            </div>
            <div className="px-4 sm:px-6 py-4">
              <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <span>Markup Multiplicador Médio</span>
                <InfoTooltip
                  title="Markup Multiplicador (Divisor)"
                  description="Índice que multiplica o custo real pós-perda para cobrir despesas fixas, impostos e margem líquida sem distorcer o lucro."
                  formula="Markup = 1 ÷ [1 − (Carga% + Margem Líq.%)]"
                />
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                {summary.averageMarkupMultiplier.toFixed(2)}x
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap tabular-nums">
                +{formatPct((summary.averageMarkupMultiplier - 1) * 100)} sobre custo real
              </div>
            </div>
            <div className="px-4 sm:px-6 py-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Custos Operacionais Rateados</div>
              <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                {formatBRL(summary.totalOperationalAndTaxCost)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Aluguel, energia câmaras, equipe, impostos
              </div>
            </div>
          </div>

          {/* Mobile (< 768px): cartões por corte */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {displayedCuts.map((cut) => {
              const isCritical = cut.marginAlertStatus === 'critical';
              const isWarning = cut.marginAlertStatus === 'warning';
              const hasAlert = isCritical || isWarning;

              return (
                <div
                  key={cut.cutId}
                  className={`px-4 py-3 space-y-2.5 ${
                    isCritical
                      ? 'bg-rose-50/50 dark:bg-rose-950/35'
                      : isWarning
                        ? 'bg-amber-50/50 dark:bg-amber-950/30'
                        : isSearchActive
                          ? 'bg-amber-50/40 dark:bg-amber-950/25'
                          : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
                        {hasAlert && (
                          <AlertTriangle
                            className={`w-4 h-4 shrink-0 ${
                              isCritical
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                            aria-label={cut.marginAlertReason ?? 'Alerta de margem'}
                          />
                        )}
                        <span
                          className={
                            isCritical
                              ? 'text-rose-800 dark:text-rose-300'
                              : isWarning
                                ? 'text-amber-800 dark:text-amber-300'
                                : 'text-slate-900 dark:text-slate-100'
                          }
                        >
                          {cut.name}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        Markup Multiplicador
                      </div>
                      <div
                        className={`text-xs font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : isWarning
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {cut.markupMultiplier.toFixed(2)}x
                      </div>
                    </div>
                  </div>

                  {cut.marginAlertReason && (
                    <p
                      className={`text-xs leading-relaxed ${
                        isCritical
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {cut.marginAlertReason}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Custo Real
                      </div>
                      <div className="mt-0.5 text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatBRL(cut.allocatedCostPerKg)}/kg
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Ponto Equilíbrio (0% Lucro)
                      </div>
                      <div className="mt-0.5 text-xs font-mono text-amber-700 dark:text-amber-400 tabular-nums whitespace-nowrap">
                        {formatBRL(cut.breakEvenPricePerKg)}/kg
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Markup (%)
                      </div>
                      <div
                        className={`mt-0.5 text-xs font-mono tabular-nums whitespace-nowrap ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : isWarning
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        +{formatPct(cut.markupPercent)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Referência Mercado
                      </div>
                      <div className="mt-0.5 text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {cut.marketMarkupBenchmark}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop (>= 768px): tabela original preservada */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-6 pr-4">Corte</th>
                  <th className="py-2.5 px-3 text-right">Custo Real</th>
                  <th className="py-2.5 px-3 text-right">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Ponto Equilíbrio (0% Lucro)</span>
                      <InfoTooltip
                        title="Preço Mínimo de Equilíbrio"
                        description="Preço mínimo de venda para pagar a carne, as quebras, as despesas fixas e os impostos, com lucro líquido zero."
                        formula="Equilíbrio = Custo Real ÷ (1 − Carga Operacional%)"
                      />
                    </span>
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Markup Multiplicador</span>
                      <InfoTooltip
                        title="Fator Multiplicador do Corte"
                        description="Multiplicador exato aplicado sobre o custo real deste corte para atingir a margem líquida definida na Etapa 04."
                        formula="Preço Sugerido = Custo Real × Markup"
                      />
                    </span>
                  </th>
                  <th className="py-2.5 px-3 text-right">Markup (%)</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Referência Mercado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[13px]">
                {displayedCuts.map((cut) => {
                  const isCritical = cut.marginAlertStatus === 'critical';
                  const isWarning = cut.marginAlertStatus === 'warning';
                  const hasAlert = isCritical || isWarning;

                  return (
                    <tr
                      key={cut.cutId}
                      className={
                        isCritical
                          ? 'bg-rose-50/50 dark:bg-rose-950/35 hover:bg-rose-50/80 dark:hover:bg-rose-950/50 transition-colors'
                          : isWarning
                            ? 'bg-amber-50/50 dark:bg-amber-950/30 hover:bg-amber-50/80 dark:hover:bg-amber-950/45 transition-colors'
                            : isSearchActive
                              ? 'bg-amber-50/40 dark:bg-amber-950/25 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors'
                              : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors'
                      }
                    >
                      <td className="py-2.5 pl-6 pr-4">
                        <div className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                          {hasAlert && (
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 ${
                                isCritical
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                              aria-label={cut.marginAlertReason ?? 'Alerta de margem'}
                            />
                          )}
                          <span
                            className={
                              isCritical
                                ? 'text-rose-800 dark:text-rose-300'
                                : isWarning
                                  ? 'text-amber-800 dark:text-amber-300'
                                  : ''
                            }
                          >
                            {cut.name}
                          </span>
                        </div>
                        {cut.marginAlertReason && (
                          <div
                            className={`text-xs mt-0.5 ${
                              isCritical
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {cut.marginAlertReason}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                        {formatBRL(cut.allocatedCostPerKg)}/kg
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-amber-700 dark:text-amber-400 whitespace-nowrap tabular-nums">
                        {formatBRL(cut.breakEvenPricePerKg)}/kg
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : isWarning
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {cut.markupMultiplier.toFixed(2)}x
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono whitespace-nowrap tabular-nums ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : isWarning
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        +{formatPct(cut.markupPercent)}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {cut.marketMarkupBenchmark}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stage 4: Margem Aplicada */}
      {activeStage === 4 && (!isSearchActive || displayedCuts.length > 0) && (
        <div className="saas-card rounded-xl overflow-hidden">
          <div className="px-4 sm:px-6 py-5 border-b border-slate-100 dark:border-slate-800/80">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Etapa 04 · Margem Aplicada por Corte (Pesquisa de Mercado)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Cortes nobres trabalham com margens maiores para subsidiar cortes de combate/giro. Edite a Margem Líquida (%) diretamente nos campos com ícone de lápis.
            </p>
          </div>

          {/* Mobile (< 768px): cartões por corte com campo editável */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {displayedCuts.map((cut) => {
              const isCritical = cut.marginAlertStatus === 'critical';
              const isWarning = cut.marginAlertStatus === 'warning';
              const hasAlert = isCritical || isWarning;

              return (
                <div
                  key={cut.cutId}
                  className={`px-4 py-3 space-y-2.5 ${
                    isCritical
                      ? 'bg-rose-50/50 dark:bg-rose-950/35'
                      : isWarning
                        ? 'bg-amber-50/50 dark:bg-amber-950/30'
                        : isSearchActive
                          ? 'bg-amber-50/40 dark:bg-amber-950/25'
                          : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
                        {hasAlert && (
                          <AlertTriangle
                            className={`w-4 h-4 shrink-0 ${
                              isCritical
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                            aria-label={cut.marginAlertReason ?? 'Alerta de margem'}
                          />
                        )}
                        <span
                          className={
                            isCritical
                              ? 'text-rose-800 dark:text-rose-300'
                              : isWarning
                                ? 'text-amber-800 dark:text-amber-300'
                                : 'text-slate-900 dark:text-slate-100'
                          }
                        >
                          {cut.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {CATEGORY_LABEL[cut.category]} ·{' '}
                        <span className="font-mono tabular-nums">
                          Mín: {formatPct(cut.categoryMinNetMarginPercent)} líq.
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        Lucro Líquido / kg
                      </div>
                      <div
                        className={`text-xs font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : isWarning
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {formatBRL(cut.netProfitPerKg)}/kg
                      </div>
                    </div>
                  </div>

                  {cut.marginAlertReason ? (
                    <p
                      className={`text-xs font-medium leading-relaxed ${
                        isCritical
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {cut.marginAlertReason}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {cut.notes}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 min-w-0">
                      <span>Margem Líquida (Editável)</span>
                      <InfoTooltip
                        title={`Margem: ${cut.name}`}
                        description={`Mínimo recomendado para ${CATEGORY_LABEL[cut.category]}: ${formatPct(cut.categoryMinNetMarginPercent)} líquida (${formatPct(cut.categoryMinGrossMarginPercent)} bruta). Com carga operacional de ${formatPct(cut.fixedExpensesAndTaxesPercent)} e margem líquida de ${formatPct(cut.netMarginPercent)}, o markup aplicado é ${cut.markupMultiplier.toFixed(2)}x.`}
                        formula={`Lucro/kg = ${formatBRL(cut.practicedPricePerKg)} × ${formatPct(cut.effectiveNetMarginPercent)} = ${formatBRL(cut.netProfitPerKg)}`}
                        ariaLabel={`Como a margem de ${cut.name} é calculada`}
                      />
                    </span>
                    <EditableNumberField
                      compact
                      status={
                        isCritical
                          ? 'critical'
                          : isWarning
                            ? 'warning'
                            : 'default'
                      }
                      ariaLabel={`Margem líquida para ${cut.name}`}
                      value={Number(cut.netMarginPercent.toFixed(1))}
                      onChange={(v) =>
                        onUpdateCutOverride(cut.cutId, {
                          customNetMarginPercent: Math.max(0, Math.min(45, v)),
                        })
                      }
                      min={0}
                      max={45}
                      step={0.5}
                      suffix="%"
                      className="w-28 shrink-0"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Margem Mercado (Bruta)
                      </div>
                      <div className="mt-0.5 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {cut.marketGrossMarginRange}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        Mín. bruta: {formatPct(cut.categoryMinGrossMarginPercent)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Margem Bruta Resultante
                      </div>
                      <div
                        className={`mt-0.5 text-xs font-mono font-medium inline-flex items-center gap-1 tabular-nums whitespace-nowrap ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : isWarning
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {hasAlert && (
                          <AlertTriangle
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isCritical
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <span>{formatPct(cut.effectiveGrossMarginPercent)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop (>= 768px): tabela original preservada */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-6 pr-4">Corte</th>
                  <th className="py-2.5 px-3">Categoria</th>
                  <th className="py-2.5 px-3 text-right">Margem Mercado (Bruta)</th>
                  <th className="py-2.5 px-3 text-right">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Margem Líquida (Editável)</span>
                      <InfoTooltip
                        title="Margem Líquida Alvo (%)"
                        description="Lucro limpo desejado sobre o preço final de venda já descontando carne, quebras, despesas fixas e impostos."
                        formula="Margem Bruta = Carga Operacional% + Margem Líquida%"
                      />
                    </span>
                  </th>
                  <th className="py-2.5 px-3 text-right">Margem Bruta Resultante</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Lucro Líquido / kg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[13px]">
                {displayedCuts.map((cut) => {
                  const isCritical = cut.marginAlertStatus === 'critical';
                  const isWarning = cut.marginAlertStatus === 'warning';
                  const hasAlert = isCritical || isWarning;

                  return (
                    <tr
                      key={cut.cutId}
                      className={
                        isCritical
                          ? 'bg-rose-50/50 dark:bg-rose-950/35 hover:bg-rose-50/80 dark:hover:bg-rose-950/50 transition-colors'
                          : isWarning
                            ? 'bg-amber-50/50 dark:bg-amber-950/30 hover:bg-amber-50/80 dark:hover:bg-amber-950/45 transition-colors'
                            : isSearchActive
                              ? 'bg-amber-50/40 dark:bg-amber-950/25 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors'
                              : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors'
                      }
                    >
                      <td className="py-2.5 pl-6 pr-4">
                        <div className="inline-flex items-center gap-1.5 font-medium">
                          {hasAlert && (
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 ${
                                isCritical
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                              aria-label={cut.marginAlertReason ?? 'Alerta de margem'}
                            />
                          )}
                          <span
                            className={
                              isCritical
                                ? 'text-rose-800 dark:text-rose-300'
                                : isWarning
                                  ? 'text-amber-800 dark:text-amber-300'
                                  : 'text-slate-900 dark:text-slate-100'
                            }
                          >
                            {cut.name}
                          </span>
                        </div>
                        {cut.marginAlertReason ? (
                          <div
                            className={`text-xs mt-0.5 font-medium ${
                              isCritical
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {cut.marginAlertReason}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 dark:text-slate-400">{cut.notes}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <div>{CATEGORY_LABEL[cut.category]}</div>
                        <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                          Mín: {formatPct(cut.categoryMinNetMarginPercent)} líq.
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        <div>{cut.marketGrossMarginRange}</div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          Mín. bruta: {formatPct(cut.categoryMinGrossMarginPercent)}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <InfoTooltip
                            title={`Margem: ${cut.name}`}
                            description={`Mínimo recomendado para ${CATEGORY_LABEL[cut.category]}: ${formatPct(cut.categoryMinNetMarginPercent)} líquida (${formatPct(cut.categoryMinGrossMarginPercent)} bruta). Com carga operacional de ${formatPct(cut.fixedExpensesAndTaxesPercent)} e margem líquida de ${formatPct(cut.netMarginPercent)}, o markup aplicado é ${cut.markupMultiplier.toFixed(2)}x.`}
                            formula={`Lucro/kg = ${formatBRL(cut.practicedPricePerKg)} × ${formatPct(cut.effectiveNetMarginPercent)} = ${formatBRL(cut.netProfitPerKg)}`}
                            ariaLabel={`Como a margem de ${cut.name} é calculada`}
                          />
                          <EditableNumberField
                            compact
                            status={
                              isCritical
                                ? 'critical'
                                : isWarning
                                  ? 'warning'
                                  : 'default'
                            }
                            ariaLabel={`Margem líquida para ${cut.name}`}
                            value={Number(cut.netMarginPercent.toFixed(1))}
                            onChange={(v) =>
                              onUpdateCutOverride(cut.cutId, {
                                customNetMarginPercent: Math.max(0, Math.min(45, v)),
                              })
                            }
                            min={0}
                            max={45}
                            step={0.5}
                            suffix="%"
                            className="w-24"
                          />
                        </div>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-medium whitespace-nowrap tabular-nums ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : isWarning
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        <span className="inline-flex items-center justify-end gap-1">
                          {hasAlert && (
                            <AlertTriangle
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isCritical
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          <span>{formatPct(cut.effectiveGrossMarginPercent)}</span>
                        </span>
                      </td>
                      <td
                        className={`py-2.5 pl-3 pr-6 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : isWarning
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {formatBRL(cut.netProfitPerKg)}/kg
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stage 5: Preço Final a Trabalhar */}
      {activeStage === 5 && (!isSearchActive || displayedCuts.length > 0) && (
        <div className="saas-card rounded-xl overflow-hidden">
          <div className="px-4 sm:px-6 py-5 flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80">
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Etapa 05 · Preço Final a Trabalhar na Vitrine
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Tabela pronta para o balcão com o peso restante, preço sugerido e campo editável para arredondamento comercial (ex: R$ 49,90).
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Lucro Líquido Projetado do Lote
              </div>
              <div className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                {formatBRL(summary.totalProjectedNetProfit)}
              </div>
            </div>
          </div>

          {/* Mobile (< 768px): cartões por corte com preço editável + totais do lote */}
          <div className="md:hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {displayedCuts.map((cut) => {
                const isCritical = cut.marginAlertStatus === 'critical';
                const isWarning = cut.marginAlertStatus === 'warning';
                const hasAlert = isCritical || isWarning;

                return (
                  <div
                    key={cut.cutId}
                    className={`px-4 py-3 space-y-2.5 ${
                      isCritical
                        ? 'bg-rose-50/50 dark:bg-rose-950/35'
                        : isWarning
                          ? 'bg-amber-50/50 dark:bg-amber-950/30'
                          : isSearchActive
                            ? 'bg-amber-50/40 dark:bg-amber-950/25'
                            : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
                          {hasAlert && (
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 ${
                                isCritical
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                              aria-label={cut.marginAlertReason ?? 'Alerta de margem'}
                            />
                          )}
                          <span
                            className={
                              isCritical
                                ? 'text-rose-800 dark:text-rose-300'
                                : isWarning
                                  ? 'text-amber-800 dark:text-amber-300'
                                  : 'text-slate-900 dark:text-slate-100'
                            }
                          >
                            {cut.name}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          Peso Restante: {formatKg(cut.remainingWeightKg)}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono tabular-nums">
                        <div className="text-[10px] font-sans font-medium text-slate-500 dark:text-slate-400">
                          Lucro Líquido
                        </div>
                        <div
                          className={`text-xs font-semibold inline-flex items-center justify-end gap-1 whitespace-nowrap ${
                            isCritical || cut.projectedNetProfit < 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : isWarning
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {hasAlert && (
                            <AlertTriangle
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isCritical
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          <span>{formatBRL(cut.projectedNetProfit)}</span>
                        </div>
                        <div
                          className={`text-[10px] whitespace-nowrap ${
                            isCritical
                              ? 'text-rose-700 dark:text-rose-400'
                              : isWarning
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {formatPct(cut.effectiveNetMarginPercent)} líq.
                        </div>
                      </div>
                    </div>

                    {cut.marginAlertReason && (
                      <p
                        className={`text-xs leading-relaxed ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {cut.marginAlertReason}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 min-w-0">
                        <span>Preço Vitrine (Editável)</span>
                        <InfoTooltip
                          title={`Preço Final: ${cut.name}`}
                          description={`Sugerido a partir de ${formatBRL(cut.allocatedCostPerKg)} × ${cut.markupMultiplier.toFixed(2)}x. Ao praticar ${formatBRL(cut.practicedPricePerKg)}/kg em ${formatKg(cut.remainingWeightKg)}, sua margem líquida efetiva é ${formatPct(cut.effectiveNetMarginPercent)} (mínimo recomendado para ${CATEGORY_LABEL[cut.category]}: ${formatPct(cut.categoryMinNetMarginPercent)}).`}
                          formula={`${formatBRL(cut.practicedPricePerKg)} × ${formatKg(cut.remainingWeightKg)} = ${formatBRL(cut.projectedRevenue)}`}
                          ariaLabel={`Como o preço final de ${cut.name} é calculado`}
                        />
                      </span>
                      <EditableNumberField
                        compact
                        highlight={cut.isCustomPrice}
                        status={
                          isCritical
                            ? 'critical'
                            : isWarning
                              ? 'warning'
                              : 'default'
                        }
                        ariaLabel={`Preço praticado na vitrine para ${cut.name}`}
                        value={Number(cut.practicedPricePerKg.toFixed(2))}
                        onChange={(v) =>
                          onUpdateCutOverride(cut.cutId, {
                            customPracticedPricePerKg: Math.max(0.5, v),
                          })
                        }
                        min={0.5}
                        step={0.1}
                        prefix="R$"
                        className="w-30 shrink-0"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          Custo Real
                        </div>
                        <div className="mt-0.5 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatBRL(cut.allocatedCostPerKg)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 min-w-0">
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          Preço Sugerido
                        </div>
                        <div className="mt-0.5 text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatBRL(cut.suggestedPricePerKg)}
                        </div>
                      </div>
                      <div className="col-span-2 rounded-lg bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0">
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          Faturamento
                        </span>
                        <span className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {formatBRL(cut.projectedRevenue)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile Totals Summary */}
            <div className="border-t border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-950/80 px-4 py-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Totais do Lote
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-2.5 py-1.5 min-w-0">
                  <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    Peso Restante
                  </div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                    {formatKg(summary.remainingWeightKg)}
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-2.5 py-1.5 min-w-0">
                  <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    Investimento Total
                  </div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                    {formatBRL(summary.totalInvestment)}
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-2.5 py-1.5 min-w-0">
                  <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    Preço Médio Vitrine
                  </div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                    Média{' '}
                    {formatBRL(
                      summary.totalProjectedRevenue / Math.max(0.1, summary.remainingWeightKg)
                    )}
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-2.5 py-1.5 min-w-0">
                  <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    Faturamento Total
                  </div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                    {formatBRL(summary.totalProjectedRevenue)}
                  </div>
                </div>
                <div className="col-span-2 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-2.5 py-2 flex items-center justify-between gap-2 min-w-0">
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    Lucro Líquido Total
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                    {formatBRL(summary.totalProjectedNetProfit)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop (>= 768px): tabela original preservada */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-6 pr-4">Corte</th>
                  <th className="py-2.5 px-3 text-right">Peso Restante</th>
                  <th className="py-2.5 px-3 text-right">Custo Real</th>
                  <th className="py-2.5 px-3 text-right">Preço Sugerido</th>
                  <th className="py-2.5 px-3 text-right">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Preço Vitrine (Editável)</span>
                      <InfoTooltip
                        title="Preço Praticado na Vitrine (R$/kg)"
                        description="Valor final exibido ao cliente no balcão. Você pode arredondar manualmente (ex: R$ 49,90) para acompanhar o mercado e ver o lucro recalculado na hora."
                        formula="Lucro = Receita − Custo Alocado − (Receita × Carga%)"
                      />
                    </span>
                  </th>
                  <th className="py-2.5 px-3 text-right">Faturamento</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Lucro Líquido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[13px]">
                {displayedCuts.map((cut) => {
                  const isCritical = cut.marginAlertStatus === 'critical';
                  const isWarning = cut.marginAlertStatus === 'warning';
                  const hasAlert = isCritical || isWarning;

                  return (
                    <tr
                      key={cut.cutId}
                      className={
                        isCritical
                          ? 'bg-rose-50/50 dark:bg-rose-950/35 hover:bg-rose-50/80 dark:hover:bg-rose-950/50 transition-colors'
                          : isWarning
                            ? 'bg-amber-50/50 dark:bg-amber-950/30 hover:bg-amber-50/80 dark:hover:bg-amber-950/45 transition-colors'
                            : isSearchActive
                              ? 'bg-amber-50/40 dark:bg-amber-950/25 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors'
                              : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors'
                      }
                    >
                      <td className="py-2.5 pl-6 pr-4">
                        <div className="inline-flex items-center gap-1.5 font-medium">
                          {hasAlert && (
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 ${
                                isCritical
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                              aria-label={cut.marginAlertReason ?? 'Alerta de margem'}
                            />
                          )}
                          <span
                            className={
                              isCritical
                                ? 'text-rose-800 dark:text-rose-300'
                                : isWarning
                                  ? 'text-amber-800 dark:text-amber-300'
                                  : 'text-slate-900 dark:text-slate-100'
                            }
                          >
                            {cut.name}
                          </span>
                        </div>
                        {cut.marginAlertReason && (
                          <div
                            className={`text-xs mt-0.5 ${
                              isCritical
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {cut.marginAlertReason}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                        {formatKg(cut.remainingWeightKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {formatBRL(cut.allocatedCostPerKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                        {formatBRL(cut.suggestedPricePerKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <InfoTooltip
                            title={`Preço Final: ${cut.name}`}
                            description={`Sugerido a partir de ${formatBRL(cut.allocatedCostPerKg)} × ${cut.markupMultiplier.toFixed(2)}x. Ao praticar ${formatBRL(cut.practicedPricePerKg)}/kg em ${formatKg(cut.remainingWeightKg)}, sua margem líquida efetiva é ${formatPct(cut.effectiveNetMarginPercent)} (mínimo recomendado para ${CATEGORY_LABEL[cut.category]}: ${formatPct(cut.categoryMinNetMarginPercent)}).`}
                            formula={`${formatBRL(cut.practicedPricePerKg)} × ${formatKg(cut.remainingWeightKg)} = ${formatBRL(cut.projectedRevenue)}`}
                            ariaLabel={`Como o preço final de ${cut.name} é calculado`}
                          />
                          <EditableNumberField
                            compact
                            highlight={cut.isCustomPrice}
                            status={
                              isCritical
                                ? 'critical'
                                : isWarning
                                  ? 'warning'
                                  : 'default'
                            }
                            ariaLabel={`Preço praticado na vitrine para ${cut.name}`}
                            value={Number(cut.practicedPricePerKg.toFixed(2))}
                            onChange={(v) =>
                              onUpdateCutOverride(cut.cutId, {
                                customPracticedPricePerKg: Math.max(0.5, v),
                              })
                            }
                            min={0.5}
                            step={0.1}
                            prefix="R$"
                            className="w-28"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                        {formatBRL(cut.projectedRevenue)}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono whitespace-nowrap tabular-nums">
                        <div
                          className={`font-semibold inline-flex items-center justify-end gap-1 ${
                            isCritical || cut.projectedNetProfit < 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : isWarning
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {hasAlert && (
                            <AlertTriangle
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isCritical
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          <span>{formatBRL(cut.projectedNetProfit)}</span>
                        </div>
                        <div
                          className={`text-[11px] ${
                            isCritical
                              ? 'text-rose-700 dark:text-rose-400'
                              : isWarning
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {formatPct(cut.effectiveNetMarginPercent)} líq.
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 dark:border-slate-700/80 font-semibold text-xs sm:text-[13px] bg-slate-50/90 dark:bg-slate-950/80">
                  <td className="py-3.5 pl-6 pr-4 text-slate-900 dark:text-slate-100 whitespace-nowrap">Totais do Lote</td>
                  <td className="py-3.5 px-3 text-right font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                    {formatKg(summary.remainingWeightKg)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                    {formatBRL(summary.totalInvestment)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">—</td>
                  <td className="py-3.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                    Média{' '}
                    {formatBRL(
                      summary.totalProjectedRevenue / Math.max(0.1, summary.remainingWeightKg)
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                    {formatBRL(summary.totalProjectedRevenue)}
                  </td>
                  <td className="py-3.5 pl-3 pr-6 text-right font-mono text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                    {formatBRL(summary.totalProjectedNetProfit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
