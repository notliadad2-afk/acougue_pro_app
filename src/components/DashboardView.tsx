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
import { ToastTone } from './ToastContainer';

interface DashboardViewProps {
  summary: BatchCalculationSummary;
  batches: MeatBatch[];
  sectionFilter: DashboardSectionFilter;
  isDark?: boolean;
  onSelectBatch: (batchId: string) => void;
  onOpenStage: (stage: PricingStageTab) => void;
  onOpenKanban: () => void;
  onNotify?: (message: string, tone?: ToastTone) => void;
}

const SECTION_LABELS: Record<DashboardSectionFilter, string> = {
  all: 'Painel Completo',
  kpis: 'Indicadores (KPIs)',
  trend: 'Tendência (5 Finalizadas)',
  losses: 'Balanço de Perdas',
  chart: 'Gráfico Custo × Vitrine',
  batches: 'Lotes em Operação',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  summary,
  batches,
  sectionFilter,
  isDark = false,
  onSelectBatch,
  onOpenStage,
  onOpenKanban,
  onNotify,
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
    try {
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
      onNotify?.(`Arquivo CSV de ${summary.batch.code} exportado com sucesso.`, 'success');
    } catch {
      onNotify?.('Não foi possível exportar o arquivo CSV.', 'error');
    }
  };

  const handleExportPdf = (targetSummary: BatchCalculationSummary) => {
    try {
      generateBatchPdfReport(targetSummary);
      onNotify?.(
        `Relatório PDF de ${targetSummary.batch.code} exportado com sucesso.`,
        'success'
      );
    } catch {
      onNotify?.('Não foi possível gerar o relatório PDF.', 'error');
    }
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
    <div className="space-y-5">
      {/* Consistent Dashboard Action Bar across all section filters */}
      <div className="saas-card rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          <span className="font-display font-semibold text-slate-900 dark:text-slate-100 text-sm mr-2">
            {SECTION_LABELS[sectionFilter]}
          </span>
          <span>{summary.template.name}</span>
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
            {' '}·{' '}
          </span>
          <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
            {summary.batch.code}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExportPdf(summary)}
            className="h-8 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-red-700 dark:text-red-400" aria-hidden="true" />
            Baixar PDF
          </button>
          <button
            type="button"
            onClick={handleExportSummary}
            className="h-8 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => onOpenStage(5)}
            className="h-8 px-3 text-xs font-semibold text-white bg-red-700 dark:bg-red-600 rounded-lg hover:bg-red-800 dark:hover:bg-red-500 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            Tabela Final
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      {showKpis && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="saas-card rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              01. Investimento de Entrada
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tracking-tight tabular-nums">
              {formatBRL(summary.totalInvestment)}
            </div>
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {formatKg(summary.entryWeightKg)} × {formatBRL(summary.entryPricePerKg)}/kg
            </div>
          </div>

          <div className="saas-card rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              02. Peso Restante Aproveitável
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tracking-tight tabular-nums">
              {formatKg(summary.remainingWeightKg)}
            </div>
            <div className="mt-1.5 text-xs text-amber-700 dark:text-amber-400 font-mono tabular-nums">
              Quebra {formatKg(summary.totalLostWeightKg)} ({formatPct(summary.totalLossPercent)})
            </div>
          </div>

          <div className="saas-card rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              03. Custo Real &amp; Markup Médio
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-red-700 dark:text-red-400 tracking-tight tabular-nums">
              {formatBRL(summary.averageRealCostPerKg)}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">/kg</span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Markup {summary.averageMarkupMultiplier.toFixed(2)}x · Bruta{' '}
              {formatPct(summary.averageGrossMarginPercent)}
            </div>
          </div>

          <div className="saas-card rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              04. Receita &amp; Lucro Líquido
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tracking-tight tabular-nums">
              {formatBRL(summary.totalProjectedNetProfit)}
            </div>
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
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
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {showLosses && (
            <div
              className={`${
                showChart ? 'xl:col-span-5' : 'xl:col-span-12'
              } saas-card rounded-xl p-5 sm:p-6 flex flex-col justify-between`}
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      Balanço de Massa e Perdas Pós-Desossa
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {summary.template.name} · Rendimento real de{' '}
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {formatPct(summary.totalYieldPercent)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenStage(2)}
                    className="text-xs font-medium text-red-700 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 whitespace-nowrap shrink-0 transition-colors"
                  >
                    Detalhar perdas →
                  </button>
                </div>

                <div className="mt-5">
                  <div className="h-3.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex gap-0.5 p-0.5">
                    <div
                      style={{ width: `${yieldBarPct}%` }}
                      className="bg-emerald-600 dark:bg-emerald-500 h-full rounded-l-full transition-all"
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
                        className="bg-rose-500 h-full rounded-r-full transition-all"
                        title={`Exsudação/Evaporação: ${formatPct(evapBarPct)}`}
                      />
                    )}
                  </div>

                  <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                    <div className="flex items-center justify-between py-2.5">
                      <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                        <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-500 inline-block" />
                        Carne Limpa Aproveitável (Vitrine)
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatKg(summary.remainingWeightKg)} (
                        {formatPct(summary.totalYieldPercent)})
                      </span>
                    </div>

                    {summary.boneLostKg > 0 && (
                      <div className="flex items-center justify-between py-2.5">
                        <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                          <span className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500 inline-block" />
                          Ossos e Cartilagens (Desossa)
                        </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                          {formatKg(summary.boneLostKg)} ({formatPct(boneBarPct)})
                        </span>
                      </div>
                    )}

                    {summary.fatTrimLostKg > 0 && (
                      <div className="flex items-center justify-between py-2.5">
                        <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                          <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                          Sebo, Gordura Excedente e Refile
                        </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                          {formatKg(summary.fatTrimLostKg)} ({formatPct(fatBarPct)})
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between py-2.5">
                      <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                        <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
                        Quebra Técnica (Evaporação / Exsudação Vácuo)
                      </span>
                      <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatKg(summary.evaporationOrDripLostKg)} ({formatPct(evapBarPct)})
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                <strong className="font-medium text-slate-800 dark:text-slate-200">Base Técnica:</strong>{' '}
                {summary.template.sourceSummary}
              </div>
            </div>
          )}

          {showChart && (
            <div
              className={`${
                showLosses ? 'xl:col-span-7' : 'xl:col-span-12'
              } saas-card rounded-xl p-5 sm:p-6 flex flex-col justify-between`}
            >
              <div>
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Formação de Preço por Corte (Custo Real vs. Vitrine)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Comparativo automático entre o custo alocado pós-perda e o preço final a trabalhar
                  </p>
                </div>

                <div className="mt-5 space-y-3.5">
                  {topCuts.map((cut) => {
                    const costWidth = (cut.allocatedCostPerKg / maxCutPrice) * 100;
                    const priceWidth = (cut.practicedPricePerKg / maxCutPrice) * 100;
                    return (
                      <div key={cut.cutId} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-4">
                            {cut.name}{' '}
                            <span className="font-mono text-slate-500 dark:text-slate-400 font-normal tabular-nums">
                              · {formatKg(cut.remainingWeightKg)}
                            </span>
                          </span>
                          <span className="font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0 tabular-nums">
                            Custo {formatBRL(cut.allocatedCostPerKg)} →{' '}
                            <strong className="text-slate-900 dark:text-slate-100">
                              {formatBRL(cut.practicedPricePerKg)}/kg
                            </strong>{' '}
                            <span className="text-emerald-700 dark:text-emerald-400">
                              ({formatPct(cut.effectiveGrossMarginPercent)} MB)
                            </span>
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full relative overflow-hidden">
                          <div
                            style={{ width: `${Math.min(100, priceWidth)}%` }}
                            className="absolute inset-y-0 left-0 bg-red-700/85 dark:bg-red-500/80 rounded-full"
                          />
                          <div
                            style={{ width: `${Math.min(100, costWidth)}%` }}
                            className="absolute inset-y-0 left-0 bg-slate-800 dark:bg-slate-300 rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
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
                  className="font-medium text-slate-700 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400 transition-colors"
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
        <div className="saas-card rounded-xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Lotes em Operação no Açougue ({batches.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Consolidado:{' '}
                <span className="font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                  {formatKg(totalKanbanSellableKg)}
                </span>{' '}
                aproveitáveis · Investimento{' '}
                <span className="font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                  {formatBRL(totalKanbanInvestment)}
                </span>{' '}
                · Lucro líquido estimado{' '}
                <span className="font-mono text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                  {formatBRL(totalKanbanNetProfit)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenKanban}
              className="text-xs font-medium text-red-700 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 whitespace-nowrap transition-colors"
            >
              Gerenciar no Quadro Kanban →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-6 pr-4">Lote</th>
                  <th className="py-2.5 px-3">Proteína / Tipo</th>
                  <th className="py-2.5 px-3">Etapa Kanban</th>
                  <th className="py-2.5 px-3 text-right">Peso Entrada</th>
                  <th className="py-2.5 px-3 text-right">Peso Restante</th>
                  <th className="py-2.5 px-3 text-right">Custo Nota</th>
                  <th className="py-2.5 px-3 text-right">Custo Real</th>
                  <th className="py-2.5 px-3 text-right">Lucro Líquido</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Relatório</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[13px]">
                {allBatchSummaries.map((item) => {
                  const isSelected = item.batch.id === summary.batch.id;
                  return (
                    <tr
                      key={item.batch.id}
                      onClick={() => onSelectBatch(item.batch.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-red-50/55 dark:bg-red-950/30'
                          : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-2.5 pl-6 pr-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBatch(item.batch.id);
                          }}
                          aria-pressed={isSelected}
                          aria-label={`Selecionar lote ${item.batch.code}: ${item.batch.title}`}
                          className="block text-left font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
                        >
                          {item.batch.title}
                        </button>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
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
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                        {formatKg(item.entryWeightKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                        {formatKg(item.remainingWeightKg)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {formatBRL(item.entryPricePerKg)}/kg
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium text-red-700 dark:text-red-400 whitespace-nowrap tabular-nums">
                        {formatBRL(item.averageRealCostPerKg)}/kg
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                        {formatBRL(item.totalProjectedNetProfit)}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleExportPdf(item);
                          }}
                          aria-label={`Baixar relatório PDF de ${item.batch.title}`}
                          className="h-7 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1 transition-colors"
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
