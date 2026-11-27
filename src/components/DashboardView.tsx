import React from 'react';
import { ArrowRight, Download, FileText } from 'lucide-react';
import { KANBAN_STAGE_META, PROTEIN_LABELS } from '../data/butcherResearchData';
import {
  BatchCalculationSummary,
  KanbanStage,
  MeatBatch,
  PricingStageTab,
} from '../types/butcher';
import { generateBatchPdfReport } from '../utils/pdfReportGenerator';
import { calculateBatchPricing, formatBRL, formatKg, formatPct } from '../utils/pricingEngine';
import { FinalizedTrendChart } from './FinalizedTrendChart';
import { DashboardSectionFilter } from './LeftSidebarMenu';

interface DashboardViewProps {
  summary: BatchCalculationSummary;
  batches: MeatBatch[];
  sectionFilter: DashboardSectionFilter;
  isDark?: boolean;
  onSelectBatch: (batchId: string) => void;
  onOpenStage: (stage: PricingStageTab) => void;
  onOpenKanban: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  summary,
  batches,
  sectionFilter,
  isDark = false,
  onSelectBatch,
  onOpenStage,
  onOpenKanban,
}) => {
  const allBatchSummaries = batches.map((b) => calculateBatchPricing(b));
  const totalKanbanInvestment = allBatchSummaries.reduce((s, x) => s + x.totalInvestment, 0);
  const totalKanbanNetProfit = allBatchSummaries.reduce(
    (s, x) => s + x.totalProjectedNetProfit,
    0
  );
  const totalKanbanSellableKg = allBatchSummaries.reduce(
    (s, x) => s + x.remainingWeightKg,
    0
  );

  const topCuts = [...summary.cuts]
    .sort((a, b) => b.projectedRevenue - a.projectedRevenue)
    .slice(0, 7);

  const maxCutPrice = Math.max(
    1,
    ...topCuts.map((c) => Math.max(c.practicedPricePerKg, c.allocatedCostPerKg))
  );

  const handleExportSummary = () => {
    const headers = [
      'Corte',
      'Rendimento (%)',
      'Peso Restante (kg)',
      'Custo Nota (R$/kg)',
      'Custo Real Alocado (R$/kg)',
      'Markup (x)',
      'Margem Bruta (%)',
      'Margem Liquida (%)',
      'Preco Final (R$/kg)',
      'Faturamento (R$)',
      'Lucro Liquido (R$)',
    ];
    const rows = summary.cuts.map((c) => [
      `"${c.name}"`,
      c.yieldPercent.toFixed(1),
      c.remainingWeightKg.toFixed(2),
      summary.entryPricePerKg.toFixed(2),
      c.allocatedCostPerKg.toFixed(2),
      c.markupMultiplier.toFixed(2),
      c.effectiveGrossMarginPercent.toFixed(1),
      c.effectiveNetMarginPercent.toFixed(1),
      c.practicedPricePerKg.toFixed(2),
      c.projectedRevenue.toFixed(2),
      c.projectedNetProfit.toFixed(2),
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csvContent);
    link.download = `precificacao_${summary.batch.code.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const yieldBarPct = Math.max(5, Math.min(100, summary.totalYieldPercent));
  const boneBarPct =
    summary.entryWeightKg > 0 ? (summary.boneLostKg / summary.entryWeightKg) * 100 : 0;
  const fatBarPct =
    summary.entryWeightKg > 0 ? (summary.fatTrimLostKg / summary.entryWeightKg) * 100 : 0;
  const evapBarPct =
    summary.entryWeightKg > 0
      ? (summary.evaporationOrDripLostKg / summary.entryWeightKg) * 100
      : 0;

  const showKpis = sectionFilter === 'all' || sectionFilter === 'kpis';
  const showTrend = sectionFilter === 'all' || sectionFilter === 'trend';
  const showLosses = sectionFilter === 'all' || sectionFilter === 'losses';
  const showChart = sectionFilter === 'all' || sectionFilter === 'chart';
  const showBatches = sectionFilter === 'all' || sectionFilter === 'batches';

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      {showKpis && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 transition-colors">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              01. Investimento de Entrada (Nota)
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100">
              {formatBRL(summary.totalInvestment)}
            </div>
            <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 font-mono">
              {formatKg(summary.entryWeightKg)} × {formatBRL(summary.entryPricePerKg)}/kg
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 transition-colors">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              02. Peso Restante Aproveitável
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100">
              {formatKg(summary.remainingWeightKg)}
            </div>
            <div className="mt-1.5 text-xs text-amber-700 dark:text-amber-400 font-mono">
              Quebra {formatKg(summary.totalLostWeightKg)} ({formatPct(summary.totalLossPercent)})
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 transition-colors">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              03. Custo Real &amp; Markup Médio
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-red-700 dark:text-red-400">
              {formatBRL(summary.averageRealCostPerKg)}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">/kg</span>
            </div>
            <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 font-mono">
              Markup {summary.averageMarkupMultiplier.toFixed(2)}x · Margem Bruta{' '}
              {formatPct(summary.averageGrossMarginPercent)}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 transition-colors">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              04. Receita &amp; Lucro Líquido do Lote
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {formatBRL(summary.totalProjectedNetProfit)}
            </div>
            <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 font-mono">
              Faturamento {formatBRL(summary.totalProjectedRevenue)} · Líq.{' '}
              {formatPct(summary.averageNetMarginPercent)}
            </div>
          </div>
        </div>
      )}

      {/* Recharts Trend Chart: Last 5 Finalized Batches */}
      {showTrend && (
        <FinalizedTrendChart
          batches={batches}
          isDark={isDark}
          onSelectBatch={onSelectBatch}
          onOpenKanban={onOpenKanban}
        />
      )}

      {/* Analytical Panels */}
      {(showLosses || showChart) && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          {showLosses && (
            <div
              className={`${
                showChart ? 'xl:col-span-5' : 'xl:col-span-12'
              } bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between transition-colors`}
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Balanço de Massa e Perdas Pós-Desossa
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {summary.template.name} · Rendimento real de{' '}
                      <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                        {formatPct(summary.totalYieldPercent)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenStage(2)}
                    className="text-xs font-medium text-red-700 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 whitespace-nowrap shrink-0"
                  >
                    Detalhar perdas →
                  </button>
                </div>

                <div className="mt-5">
                  <div className="h-5 w-full bg-slate-100 dark:bg-slate-800 rounded-md overflow-hidden flex">
                    <div
                      style={{ width: `${yieldBarPct}%` }}
                      className="bg-emerald-600 h-full transition-all"
                      title={`Carne vendável: ${formatPct(summary.totalYieldPercent)}`}
                    />
                    {boneBarPct > 0 && (
                      <div
                        style={{ width: `${boneBarPct}%` }}
                        className="bg-slate-400 dark:bg-slate-500 h-full transition-all"
                        title={`Ossos: ${formatPct(boneBarPct)}`}
                      />
                    )}
                    {fatBarPct > 0 && (
                      <div
                        style={{ width: `${fatBarPct}%` }}
                        className="bg-amber-500 h-full transition-all"
                        title={`Gordura/Sebo/Refile: ${formatPct(fatBarPct)}`}
                      />
                    )}
                    {evapBarPct > 0 && (
                      <div
                        style={{ width: `${evapBarPct}%` }}
                        className="bg-rose-500 h-full transition-all"
                        title={`Exsudação/Evaporação: ${formatPct(evapBarPct)}`}
                      />
                    )}
                  </div>

                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                        Carne Limpa Aproveitável (Vitrine)
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {formatKg(summary.remainingWeightKg)} (
                        {formatPct(summary.totalYieldPercent)})
                      </span>
                    </div>

                    {summary.boneLostKg > 0 && (
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                        <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                          <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 dark:bg-slate-500 inline-block" />
                          Ossos e Cartilagens (Desossa)
                        </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {formatKg(summary.boneLostKg)} ({formatPct(boneBarPct)})
                        </span>
                      </div>
                    )}

                    {summary.fatTrimLostKg > 0 && (
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                        <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                          <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
                          Sebo, Gordura Excedente e Refile
                        </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {formatKg(summary.fatTrimLostKg)} ({formatPct(fatBarPct)})
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
                        Quebra Técnica (Evaporação / Exsudação Vácuo)
                      </span>
                      <span className="font-mono text-slate-700 dark:text-slate-300">
                        {formatKg(summary.evaporationOrDripLostKg)} ({formatPct(evapBarPct)})
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <strong className="font-medium text-slate-900 dark:text-slate-200">Base Técnica:</strong>{' '}
                {summary.template.sourceSummary}
              </div>
            </div>
          )}

          {showChart && (
            <div
              className={`${
                showLosses ? 'xl:col-span-7' : 'xl:col-span-12'
              } bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between transition-colors`}
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Formação de Preço por Corte (Custo Real vs. Vitrine)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Comparativo automático entre o custo alocado pós-perda e o preço final a trabalhar
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => generateBatchPdfReport(summary)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-red-700 dark:text-red-400" aria-hidden="true" />
                      Baixar PDF
                    </button>
                    <button
                      type="button"
                      onClick={handleExportSummary}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Exportar CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenStage(5)}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 dark:hover:bg-red-600 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      Tabela Final
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-3.5">
                  {topCuts.map((cut) => {
                    const costWidth = (cut.allocatedCostPerKg / maxCutPrice) * 100;
                    const priceWidth = (cut.practicedPricePerKg / maxCutPrice) * 100;
                    return (
                      <div key={cut.cutId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-4">
                            {cut.name}{' '}
                            <span className="font-mono text-slate-400 dark:text-slate-500 font-normal">
                              · {formatKg(cut.remainingWeightKg)}
                            </span>
                          </span>
                          <span className="font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0">
                            Custo {formatBRL(cut.allocatedCostPerKg)} →{' '}
                            <strong className="text-slate-900 dark:text-slate-100">
                              {formatBRL(cut.practicedPricePerKg)}/kg
                            </strong>{' '}
                            <span className="text-emerald-700 dark:text-emerald-400">
                              ({formatPct(cut.effectiveGrossMarginPercent)} MB)
                            </span>
                          </span>
                        </div>
                        <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-sm relative overflow-hidden">
                          <div
                            style={{ width: `${Math.min(100, priceWidth)}%` }}
                            className="absolute inset-y-0 left-0 bg-red-700/85 dark:bg-red-500/80 rounded-sm"
                          />
                          <div
                            style={{ width: `${Math.min(100, costWidth)}%` }}
                            className="absolute inset-y-0 left-0 bg-slate-800 dark:bg-slate-300 rounded-sm"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-slate-800 dark:bg-slate-300 rounded-xs inline-block" />
                    Custo Real Pós-Perda
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-red-700/85 dark:bg-red-500/80 rounded-xs inline-block" />
                    Preço Final Praticado (Vitrine)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenStage(1)}
                  className="font-medium text-slate-800 dark:text-slate-200 hover:text-red-700 dark:hover:text-red-400"
                >
                  Abrir etapas da precificação →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Kanban Batches Table */}
      {showBatches && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 transition-colors">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Lotes em Operação no Açougue ({batches.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Consolidado:{' '}
                <span className="font-mono text-slate-700 dark:text-slate-200">
                  {formatKg(totalKanbanSellableKg)}
                </span>{' '}
                aproveitáveis · Investimento{' '}
                <span className="font-mono text-slate-700 dark:text-slate-200">
                  {formatBRL(totalKanbanInvestment)}
                </span>{' '}
                · Lucro líquido estimado{' '}
                <span className="font-mono text-emerald-700 dark:text-emerald-400 font-medium">
                  {formatBRL(totalKanbanNetProfit)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenKanban}
              className="text-xs font-medium text-red-700 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 whitespace-nowrap"
            >
              Gerenciar no Quadro Kanban →
            </button>
          </div>

          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <th className="py-2.5 pr-4">Lote</th>
                  <th className="py-2.5 px-3">Proteína / Tipo</th>
                  <th className="py-2.5 px-3">Etapa Kanban</th>
                  <th className="py-2.5 px-3 text-right">Peso Entrada</th>
                  <th className="py-2.5 px-3 text-right">Peso Restante</th>
                  <th className="py-2.5 px-3 text-right">Custo Nota</th>
                  <th className="py-2.5 px-3 text-right">Custo Real</th>
                  <th className="py-2.5 px-3 text-right">Lucro Líquido</th>
                  <th className="py-2.5 pl-3 text-right">Relatório</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {allBatchSummaries.map((item) => {
                  const isSelected = item.batch.id === summary.batch.id;
                  return (
                    <tr
                      key={item.batch.id}
                      onClick={() => onSelectBatch(item.batch.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-red-50/50 dark:bg-red-950/35'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <td className="py-2.5 pr-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.batch.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          {item.batch.code} · {item.batch.supplier}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {PROTEIN_LABELS[item.batch.protein]} ·{' '}
                        {item.batch.mode === 'desossa' ? 'Desossa' : 'Caixaria'}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {KANBAN_STAGE_META[item.batch.stage as KanbanStage].step}.{' '}
                        {KANBAN_STAGE_META[item.batch.stage as KanbanStage].title}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatKg(item.entryWeightKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatKg(item.remainingWeightKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatBRL(item.entryPricePerKg)}/kg
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
                        {formatBRL(item.averageRealCostPerKg)}/kg
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {formatBRL(item.totalProjectedNetProfit)}
                      </td>
                      <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            generateBatchPdfReport(item);
                          }}
                          aria-label={`Baixar relatório PDF de ${item.batch.title}`}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1"
                        >
                          <FileText className="w-3 h-3 text-red-700 dark:text-red-400" aria-hidden="true" />
                          PDF
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
