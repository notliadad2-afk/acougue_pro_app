import React from 'react';
import {
  ArrowRight,
  Download,
  FileText,
  Scale,
  TrendingUp,
  Wallet,
  CircleDollarSign,
} from 'lucide-react';
import { KANBAN_STAGE_META, MODE_LABELS, PROTEIN_LABELS } from '../data/butcherResearchData';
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
  all: 'Visão Executiva do Lote',
  kpis: 'Indicadores Financeiros (KPIs)',
  trend: 'Tendência (5 Finalizadas)',
  losses: 'Balanço de Perdas e Rendimento',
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

  const activeStageMeta = KANBAN_STAGE_META[summary.batch.stage as KanbanStage];

  const showKpis = sectionFilter === 'all' || sectionFilter === 'kpis';
  const showTrend = sectionFilter === 'all' || sectionFilter === 'trend';
  const showLosses = sectionFilter === 'all' || sectionFilter === 'losses';
  const showChart = sectionFilter === 'all' || sectionFilter === 'chart';
  const showBatches = sectionFilter === 'all' || sectionFilter === 'batches';

  return (
    <div className="space-y-5">
      {/* A. Dashboard Command Header */}
      <header className="saas-card rounded-xl px-4 sm:px-6 py-4 sm:py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
            <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-brand-soft)] text-[var(--accent-brand)] dark:text-rose-300 border border-[var(--accent-brand)]/20 tabular-nums shrink-0">
              {summary.batch.code}
            </span>
            <span className="font-medium text-zinc-700 dark:text-zinc-200 whitespace-nowrap">
              {PROTEIN_LABELS[summary.batch.protein]}
            </span>
            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
              ·
            </span>
            <span className="whitespace-nowrap">{MODE_LABELS[summary.batch.mode]}</span>
            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
              ·
            </span>
            <span className="truncate">
              {activeStageMeta.step}. {activeStageMeta.title}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-semibold tracking-[-0.02em] text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
              {SECTION_LABELS[sectionFilter]}
            </h1>
            <span
              title={`${summary.batch.title}${summary.batch.supplier ? ` · ${summary.batch.supplier}` : ''}`}
              className="text-xs sm:text-[13px] text-[var(--text-muted)] min-w-0 max-w-full truncate"
            >
              {summary.batch.title}
              {summary.batch.supplier ? ` · ${summary.batch.supplier}` : ''}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportPdf(summary)}
              className="h-9 px-3 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] dark:bg-[var(--surface-subtle)] border border-[var(--border-default)] rounded-lg shadow-2xs hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <FileText
                className="w-3.5 h-3.5 text-[var(--accent-brand)] dark:text-rose-400"
                aria-hidden="true"
              />
              Baixar PDF
            </button>
            <button
              type="button"
              onClick={handleExportSummary}
              className="h-9 px-3 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] dark:bg-[var(--surface-subtle)] border border-[var(--border-default)] rounded-lg shadow-2xs hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Exportar CSV
            </button>
          </div>
          <button
            type="button"
            onClick={() => onOpenStage(5)}
            className="h-9 px-4 text-xs font-semibold text-white bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] rounded-lg shadow-2xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            Tabela Final
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* C. 4-Column Financial KPI Strip */}
      {showKpis && (
        <section
          aria-label="Indicadores financeiros principais do lote"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 2xl:gap-4"
        >
          {/* KPI 1: Investimento de Entrada */}
          <div className="saas-card rounded-xl p-4 2xl:p-5 flex flex-col justify-between hover:border-[var(--border-default)] min-w-0">
            <div>
              <div className="flex items-start justify-between gap-2 min-h-[32px]">
                <span className="text-xs font-medium text-[var(--text-secondary)] leading-snug pt-0.5">
                  Investimento de Entrada
                </span>
                <span className="w-7 h-7 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] inline-flex items-center justify-center text-[var(--text-muted)] shrink-0">
                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-2.5 font-mono text-xl sm:text-[22px] xl:text-[20px] 2xl:text-[22px] font-bold text-zinc-950 dark:text-zinc-50 tracking-[-0.03em] tabular-nums leading-tight whitespace-nowrap">
                {formatBRL(summary.totalInvestment)}
              </div>
              <div className="mt-1.5 min-h-[20px] text-[11px] font-mono text-[var(--text-muted)] tabular-nums whitespace-nowrap truncate">
                {formatKg(summary.entryWeightKg)} × {formatBRL(summary.entryPricePerKg)}/kg
              </div>
            </div>
            <div className="mt-3.5 pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span className="font-sans text-[var(--text-muted)]">Nota fiscal</span>
              <span className="text-zinc-800 dark:text-zinc-200 font-medium whitespace-nowrap">
                {formatBRL(summary.entryPricePerKg)}/kg
              </span>
            </div>
          </div>

          {/* KPI 2: Peso Restante Aproveitável */}
          <div className="saas-card rounded-xl p-4 2xl:p-5 flex flex-col justify-between hover:border-[var(--border-default)] min-w-0">
            <div>
              <div className="flex items-start justify-between gap-2 min-h-[32px]">
                <span className="text-xs font-medium text-[var(--text-secondary)] leading-snug pt-0.5">
                  Peso Restante Aproveitável
                </span>
                <span className="w-7 h-7 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] inline-flex items-center justify-center text-[var(--text-muted)] shrink-0">
                  <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-2.5 font-mono text-xl sm:text-[22px] xl:text-[20px] 2xl:text-[22px] font-bold text-zinc-950 dark:text-zinc-50 tracking-[-0.03em] tabular-nums leading-tight whitespace-nowrap">
                {formatKg(summary.remainingWeightKg)}
              </div>
              <div className="mt-1.5 min-h-[20px] flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                  {formatPct(summary.totalYieldPercent)} rendimento
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden flex">
                <div
                  style={{ width: `${yieldBarPct}%` }}
                  className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full"
                />
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span className="font-sans text-[var(--text-muted)]">Quebra total</span>
              <span className="text-amber-700 dark:text-amber-400 font-medium whitespace-nowrap">
                {formatKg(summary.totalLostWeightKg)} ({formatPct(summary.totalLossPercent)})
              </span>
            </div>
          </div>

          {/* KPI 3: Custo Real & Markup Médio */}
          <div className="saas-card rounded-xl p-4 2xl:p-5 flex flex-col justify-between hover:border-[var(--border-default)] min-w-0">
            <div>
              <div className="flex items-start justify-between gap-2 min-h-[32px]">
                <span className="text-xs font-medium text-[var(--text-secondary)] leading-snug pt-0.5">
                  Custo Real &amp; Markup Médio
                </span>
                <span className="w-7 h-7 rounded-lg bg-[var(--accent-brand-soft)] border border-[var(--accent-brand)]/20 inline-flex items-center justify-center text-[var(--accent-brand)] dark:text-rose-400 shrink-0">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-2.5 font-mono text-xl sm:text-[22px] xl:text-[20px] 2xl:text-[22px] font-bold text-[var(--accent-brand)] dark:text-rose-400 tracking-[-0.03em] tabular-nums leading-tight whitespace-nowrap">
                {formatBRL(summary.averageRealCostPerKg)}
                <span className="text-[11px] 2xl:text-xs font-medium text-[var(--text-muted)] ml-0.5">
                  /kg
                </span>
              </div>
              <div className="mt-1.5 min-h-[20px] text-[11px] font-mono text-[var(--text-muted)] tabular-nums whitespace-nowrap truncate">
                +{formatPct(summary.costIncreasePercentDueToLoss)} sobre preço da nota
              </div>
            </div>
            <div className="mt-3.5 pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span className="text-[var(--text-muted)] whitespace-nowrap">
                <span className="font-sans">Markup</span>{' '}
                <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">
                  {summary.averageMarkupMultiplier.toFixed(2)}x
                </strong>
              </span>
              <span className="text-[var(--text-muted)] whitespace-nowrap">
                <span className="font-sans">Bruta</span>{' '}
                <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">
                  {formatPct(summary.averageGrossMarginPercent)}
                </strong>
              </span>
            </div>
          </div>

          {/* KPI 4: Receita & Lucro Líquido */}
          <div className="saas-card rounded-xl p-4 2xl:p-5 flex flex-col justify-between hover:border-[var(--border-default)] min-w-0">
            <div>
              <div className="flex items-start justify-between gap-2 min-h-[32px]">
                <span className="text-xs font-medium text-[var(--text-secondary)] leading-snug pt-0.5">
                  Receita &amp; Lucro Líquido
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 inline-flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
                  <CircleDollarSign className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-2.5 font-mono text-xl sm:text-[22px] xl:text-[20px] 2xl:text-[22px] font-bold text-emerald-700 dark:text-emerald-400 tracking-[-0.03em] tabular-nums leading-tight whitespace-nowrap">
                {formatBRL(summary.totalProjectedNetProfit)}
              </div>
              <div className="mt-1.5 min-h-[20px] text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap truncate">
                {formatPct(summary.averageNetMarginPercent)} de margem líquida
              </div>
            </div>
            <div className="mt-3.5 pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span className="font-sans text-[var(--text-muted)]">Faturamento</span>
              <span className="text-zinc-900 dark:text-zinc-100 font-semibold whitespace-nowrap">
                {formatBRL(summary.totalProjectedRevenue)}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* D1. Recharts Trend Chart: Last 5 Finalized Batches */}
      {showTrend && (
        <FinalizedTrendChart
          batches={batches}
          isDark={isDark}
          onSelectBatch={onSelectBatch}
          onOpenKanban={onOpenKanban}
        />
      )}

      {/* D2. Analytical Panels: Mass Balance & Price Formation */}
      {(showLosses || showChart) && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {showLosses && (
            <section
              aria-label="Balanço de massa e perdas pós-desossa"
              className={`${
                showChart ? 'xl:col-span-5' : 'xl:col-span-12'
              } saas-card rounded-xl p-4 sm:p-6 flex flex-col justify-between`}
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
                      Balanço de Massa e Perdas Pós-Desossa
                    </h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
                      {summary.template.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenStage(2)}
                    className="text-xs font-medium text-[var(--accent-brand)] dark:text-rose-400 hover:text-[var(--accent-brand-hover)] dark:hover:text-rose-300 whitespace-nowrap shrink-0 transition-colors"
                  >
                    Detalhar perdas →
                  </button>
                </div>

                {/* Highlight Ratio Row */}
                <div className="mt-4 grid grid-cols-2 gap-3 pb-3.5 border-b border-[var(--border-hairline)]">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                      Rendimento Real
                    </span>
                    <span className="mt-0.5 block font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {formatPct(summary.totalYieldPercent)}
                    </span>
                  </div>
                  <div className="min-w-0 text-right">
                    <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                      Perdas Acumuladas
                    </span>
                    <span className="mt-0.5 block font-mono text-lg font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                      {formatPct(summary.totalLossPercent)}
                    </span>
                  </div>
                </div>

                {/* Segmented Composition Bar */}
                <div className="mt-4">
                  <div className="h-3.5 w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-md overflow-hidden flex gap-0.5 p-0.5">
                    <div
                      style={{ width: `${yieldBarPct}%` }}
                      className="bg-emerald-600 dark:bg-emerald-500 h-full rounded-l-[3px] transition-all"
                      title={`Carne vendável: ${formatPct(summary.totalYieldPercent)}`}
                    />
                    {boneBarPct > 0 && (
                      <div
                        style={{ width: `${boneBarPct}%` }}
                        className="bg-zinc-400 dark:bg-zinc-500 h-full transition-all"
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
                        className="bg-rose-500 h-full rounded-r-[3px] transition-all"
                        title={`Exsudação/Evaporação: ${formatPct(evapBarPct)}`}
                      />
                    )}
                  </div>

                  {/* Structured Tabular Breakdown */}
                  <div className="mt-4 divide-y divide-[var(--border-hairline)] text-xs">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5">
                      <span className="flex items-center gap-2.5 min-w-0 text-zinc-800 dark:text-zinc-200 font-medium">
                        <span className="w-2 h-2 rounded-[2px] bg-emerald-600 dark:bg-emerald-500 inline-block shrink-0" />
                        <span className="truncate">Carne Limpa Aproveitável</span>
                      </span>
                      <span className="text-right font-mono font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums whitespace-nowrap">
                        {formatKg(summary.remainingWeightKg)}
                      </span>
                      <span className="w-14 text-right font-mono font-medium text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                        {formatPct(summary.totalYieldPercent)}
                      </span>
                    </div>

                    {summary.boneLostKg > 0 && (
                      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5">
                        <span className="flex items-center gap-2.5 min-w-0 text-zinc-700 dark:text-zinc-300">
                          <span className="w-2 h-2 rounded-[2px] bg-zinc-400 dark:bg-zinc-500 inline-block shrink-0" />
                          <span className="truncate">Ossos e Cartilagens</span>
                        </span>
                        <span className="text-right font-mono text-zinc-800 dark:text-zinc-200 tabular-nums whitespace-nowrap">
                          {formatKg(summary.boneLostKg)}
                        </span>
                        <span className="w-14 text-right font-mono text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                          {formatPct(boneBarPct)}
                        </span>
                      </div>
                    )}

                    {summary.fatTrimLostKg > 0 && (
                      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5">
                        <span className="flex items-center gap-2.5 min-w-0 text-zinc-700 dark:text-zinc-300">
                          <span className="w-2 h-2 rounded-[2px] bg-amber-500 inline-block shrink-0" />
                          <span className="truncate">Sebo, Gordura e Refile</span>
                        </span>
                        <span className="text-right font-mono text-zinc-800 dark:text-zinc-200 tabular-nums whitespace-nowrap">
                          {formatKg(summary.fatTrimLostKg)}
                        </span>
                        <span className="w-14 text-right font-mono text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                          {formatPct(fatBarPct)}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5">
                      <span className="flex items-center gap-2.5 min-w-0 text-zinc-700 dark:text-zinc-300">
                        <span className="w-2 h-2 rounded-[2px] bg-rose-500 inline-block shrink-0" />
                        <span className="truncate">Evaporação / Exsudação</span>
                      </span>
                      <span className="text-right font-mono text-zinc-800 dark:text-zinc-200 tabular-nums whitespace-nowrap">
                        {formatKg(summary.evaporationOrDripLostKg)}
                      </span>
                      <span className="w-14 text-right font-mono text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                        {formatPct(evapBarPct)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)] leading-relaxed">
                <strong className="font-medium text-zinc-800 dark:text-zinc-200">Base Técnica:</strong>{' '}
                {summary.template.sourceSummary}
              </div>
            </section>
          )}

          {showChart && (
            <section
              aria-label="Formação de preço por corte"
              className={`${
                showLosses ? 'xl:col-span-7' : 'xl:col-span-12'
              } saas-card rounded-xl p-4 sm:p-6 flex flex-col justify-between`}
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
                      Formação de Preço por Corte (Custo Real vs. Vitrine)
                    </h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Principais cortes por receita e o spread entre custo alocado e preço final
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)] shrink-0">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-2 h-2 bg-zinc-800 dark:bg-zinc-200 rounded-[2px] inline-block shrink-0" />
                      Custo Real
                    </span>
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-2 h-2 bg-[var(--accent-brand)] dark:bg-rose-400 rounded-[2px] inline-block shrink-0" />
                      Preço Vitrine
                    </span>
                  </div>
                </div>

                <div className="mt-4 divide-y divide-[var(--border-hairline)]">
                  {topCuts.map((cut) => {
                    const costWidth = Math.min(100, (cut.allocatedCostPerKg / maxCutPrice) * 100);
                    const priceWidth = Math.min(100, (cut.practicedPricePerKg / maxCutPrice) * 100);
                    return (
                      <div key={cut.cutId} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4 text-xs">
                          <div className="flex items-baseline gap-2 min-w-0">
                            <span className="font-medium text-zinc-950 dark:text-zinc-50 truncate">
                              {cut.name}
                            </span>
                            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                              {formatKg(cut.remainingWeightKg)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono sm:shrink-0 sm:justify-end tabular-nums">
                            <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                              {formatBRL(cut.allocatedCostPerKg)}
                            </span>
                            <span className="text-[11px] text-zinc-400 dark:text-zinc-600" aria-hidden="true">
                              →
                            </span>
                            <strong className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
                              {formatBRL(cut.practicedPricePerKg)}/kg
                            </strong>
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                              {formatPct(cut.effectiveGrossMarginPercent)} MB
                            </span>
                          </div>
                        </div>

                        {/* Layered Cost -> Markup Spread Bar */}
                        <div className="h-2.5 w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-[4px] relative overflow-hidden">
                          <div
                            style={{ width: `${priceWidth}%` }}
                            className="absolute inset-y-0 left-0 bg-[var(--accent-brand)]/25 dark:bg-rose-500/30 border-r-2 border-[var(--accent-brand)] dark:border-rose-400 transition-all"
                          />
                          <div
                            style={{ width: `${costWidth}%` }}
                            className="absolute inset-y-0 left-0 bg-zinc-800 dark:bg-zinc-200 transition-all"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                <span>
                  Barra escura = Custo real alocado · Extensão em destaque = Margem até a vitrine
                </span>
                <button
                  type="button"
                  onClick={() => onOpenStage(1)}
                  className="font-medium text-[var(--accent-brand)] dark:text-rose-400 hover:text-[var(--accent-brand-hover)] dark:hover:text-rose-300 whitespace-nowrap transition-colors"
                >
                  Abrir etapas da precificação →
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* E. Active Kanban Batches Table & Mobile Cards */}
      {showBatches && (
        <section
          aria-label="Lotes em operação no açougue"
          className="saas-card rounded-xl overflow-hidden"
        >
          <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="font-display text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
                  Lotes em Operação no Açougue
                </h2>
                <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  ({batches.length} lotes)
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  Aproveitável:{' '}
                  <strong className="font-mono text-zinc-800 dark:text-zinc-200 font-medium tabular-nums">
                    {formatKg(totalKanbanSellableKg)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Investimento:{' '}
                  <strong className="font-mono text-zinc-800 dark:text-zinc-200 font-medium tabular-nums">
                    {formatBRL(totalKanbanInvestment)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Lucro líquido est.:{' '}
                  <strong className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                    {formatBRL(totalKanbanNetProfit)}
                  </strong>
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenKanban}
              className="text-xs font-medium text-[var(--accent-brand)] dark:text-rose-400 hover:text-[var(--accent-brand-hover)] dark:hover:text-rose-300 whitespace-nowrap shrink-0 self-start sm:self-auto transition-colors"
            >
              Gerenciar no Quadro Kanban →
            </button>
          </div>

          {/* Mobile (< 768px): cartões individuais por lote sem rolagem horizontal */}
          <div className="md:hidden divide-y divide-[var(--border-hairline)]">
            {allBatchSummaries.map((item) => {
              const isSelected = item.batch.id === summary.batch.id;
              const kanbanMeta = KANBAN_STAGE_META[item.batch.stage as KanbanStage];

              return (
                <div
                  key={item.batch.id}
                  onClick={() => onSelectBatch(item.batch.id)}
                  className={`px-4 py-4 space-y-3 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-brand-soft)]/50'
                      : 'hover:bg-[var(--surface-subtle)]/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums min-w-0">
                        <span
                          className={`shrink-0 ${
                            isSelected
                              ? 'text-[var(--accent-brand)] dark:text-rose-400 font-semibold'
                              : 'text-zinc-700 dark:text-zinc-300 font-medium'
                          }`}
                        >
                          {item.batch.code}
                        </span>
                        <span className="text-[var(--text-muted)] shrink-0" aria-hidden="true">
                          ·
                        </span>
                        <span
                          title={item.batch.supplier}
                          className="text-[var(--text-muted)] font-sans truncate min-w-0"
                        >
                          {item.batch.supplier}
                        </span>
                      </div>
                      <div className="text-[13px] font-semibold text-zinc-950 dark:text-zinc-50 leading-snug mt-0.5">
                        {item.batch.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {PROTEIN_LABELS[item.batch.protein]} ·{' '}
                        {item.batch.mode === 'desossa' ? 'Desossa' : 'Caixaria'}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[11px] font-medium text-[var(--text-muted)]">
                        Lucro Líquido
                      </div>
                      <div className="mt-0.5 text-sm font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                        {formatBRL(item.totalProjectedNetProfit)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-px bg-[var(--border-hairline)] rounded-lg overflow-hidden border border-[var(--border-hairline)]">
                    <div className="bg-[var(--surface-subtle)]/75 px-3 py-2 min-w-0">
                      <div className="text-[11px] font-medium text-[var(--text-muted)]">
                        Peso Entrada
                      </div>
                      <div className="mt-0.5 text-xs font-mono text-zinc-800 dark:text-zinc-200 tabular-nums whitespace-nowrap">
                        {formatKg(item.entryWeightKg)}
                      </div>
                    </div>
                    <div className="bg-[var(--surface-subtle)]/75 px-3 py-2 min-w-0">
                      <div className="text-[11px] font-medium text-[var(--text-muted)]">
                        Peso Restante
                      </div>
                      <div className="mt-0.5 text-xs font-mono font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums whitespace-nowrap">
                        {formatKg(item.remainingWeightKg)}
                      </div>
                    </div>
                    <div className="bg-[var(--surface-subtle)]/75 px-3 py-2 min-w-0">
                      <div className="text-[11px] font-medium text-[var(--text-muted)]">
                        Custo Nota
                      </div>
                      <div className="mt-0.5 text-xs font-mono text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                        {formatBRL(item.entryPricePerKg)}/kg
                      </div>
                    </div>
                    <div className="bg-[var(--surface-subtle)]/75 px-3 py-2 min-w-0">
                      <div className="text-[11px] font-medium text-[var(--text-muted)]">
                        Custo Real
                      </div>
                      <div className="mt-0.5 text-xs font-mono font-semibold text-[var(--accent-brand)] dark:text-rose-400 tabular-nums whitespace-nowrap">
                        {formatBRL(item.averageRealCostPerKg)}/kg
                      </div>
                    </div>
                  </div>

                  <div className="pt-0.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-[var(--text-secondary)] min-w-0">
                      <span className="text-[var(--text-muted)]">Etapa:</span>{' '}
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">
                        {kanbanMeta.step}. {kanbanMeta.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBatch(item.batch.id);
                        }}
                        aria-pressed={isSelected}
                        aria-label={`Selecionar lote ${item.batch.code}: ${item.batch.title}`}
                        className={`h-8 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                          isSelected
                            ? 'text-[var(--accent-brand)] dark:text-rose-300 bg-[var(--accent-brand-soft)] border-[var(--accent-brand)]/35 dark:border-rose-400/40 font-semibold'
                            : 'text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] dark:bg-[var(--surface-elevated)] border-[var(--border-default)] hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {isSelected ? 'Lote ativo' : 'Selecionar'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExportPdf(item);
                        }}
                        aria-label={`Baixar relatório PDF de ${item.batch.title}`}
                        className="h-8 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] dark:bg-[var(--surface-elevated)] border border-[var(--border-default)] rounded-md hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <FileText
                          className="w-3 h-3 text-[var(--accent-brand)] dark:text-rose-400"
                          aria-hidden="true"
                        />
                        PDF
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop (>= 768px): High-Density SaaS Table */}
          <div
            role="region"
            aria-label="Tabela de lotes em operação"
            tabIndex={0}
            className="hidden md:block w-full max-w-full overflow-x-auto overscroll-x-contain focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
          >
            <table className="w-full min-w-[876px] text-left border-collapse">
              <thead>
                <tr className="bg-[var(--surface-subtle)]/75 border-b border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pl-4 xl:pl-5 2xl:pl-6 pr-2.5 w-[190px] 2xl:w-[270px]">
                    Lote / Fornecedor
                  </th>
                  <th className="py-2.5 px-1.5 2xl:px-3 whitespace-nowrap">Proteína / Tipo</th>
                  <th className="py-2.5 px-1.5 2xl:px-3 whitespace-nowrap">Etapa Kanban</th>
                  <th className="py-2.5 px-1.5 2xl:px-3 text-right whitespace-nowrap">Peso Entrada</th>
                  <th className="py-2.5 px-1.5 2xl:px-3 text-right whitespace-nowrap">Peso Restante</th>
                  <th className="py-2.5 px-1.5 2xl:px-3 text-right whitespace-nowrap">Custo Nota</th>
                  <th className="py-2.5 px-1.5 2xl:px-3 text-right whitespace-nowrap">Custo Real</th>
                  <th className="py-2.5 px-1.5 2xl:px-3 text-right whitespace-nowrap">Lucro Líquido</th>
                  <th className="py-2.5 pl-1.5 pr-4 xl:pr-5 2xl:pr-6 text-right whitespace-nowrap">Relatório</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-xs 2xl:text-[13px]">
                {allBatchSummaries.map((item) => {
                  const isSelected = item.batch.id === summary.batch.id;
                  return (
                    <tr
                      key={item.batch.id}
                      onClick={() => onSelectBatch(item.batch.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[var(--accent-brand-soft)]/45'
                          : 'hover:bg-[var(--surface-subtle)]/65'
                      }`}
                    >
                      <td className="py-2.5 pl-4 xl:pl-5 2xl:pl-6 pr-2.5 w-[190px] max-w-[195px] 2xl:w-[270px] 2xl:max-w-[280px] align-middle">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <button
                            type="button"
                            title={item.batch.title}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectBatch(item.batch.id);
                            }}
                            aria-pressed={isSelected}
                            aria-label={`Selecionar lote ${item.batch.code}: ${item.batch.title}`}
                            className="min-w-0 truncate text-left font-medium text-zinc-950 dark:text-zinc-50 hover:text-[var(--accent-brand)] dark:hover:text-rose-400 cursor-pointer transition-colors"
                          >
                            {item.batch.title}
                          </button>
                          {isSelected && (
                            <span className="text-[11px] font-semibold text-[var(--accent-brand)] dark:text-rose-400 shrink-0 whitespace-nowrap">
                              · Ativo
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-mono tabular-nums min-w-0">
                          <span
                            className={`shrink-0 ${
                              isSelected
                                ? 'text-[var(--accent-brand)] dark:text-rose-400 font-semibold'
                                : 'text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            {item.batch.code}
                          </span>
                          <span className="text-[var(--text-muted)] shrink-0" aria-hidden="true">
                            ·
                          </span>
                          <span
                            title={item.batch.supplier}
                            className="font-sans text-[var(--text-muted)] truncate min-w-0"
                          >
                            {item.batch.supplier}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-1.5 2xl:px-3 text-xs text-[var(--text-secondary)] whitespace-nowrap align-middle">
                        {PROTEIN_LABELS[item.batch.protein]} ·{' '}
                        {item.batch.mode === 'desossa' ? 'Desossa' : 'Caixaria'}
                      </td>
                      <td className="py-2.5 px-1.5 2xl:px-3 text-xs text-zinc-700 dark:text-zinc-300 whitespace-nowrap align-middle">
                        {KANBAN_STAGE_META[item.batch.stage as KanbanStage].step}.{' '}
                        {KANBAN_STAGE_META[item.batch.stage as KanbanStage].title}
                      </td>
                      <td className="py-2.5 px-1.5 2xl:px-3 text-right font-mono text-zinc-700 dark:text-zinc-300 whitespace-nowrap tabular-nums align-middle">
                        {formatKg(item.entryWeightKg)}
                      </td>
                      <td className="py-2.5 px-1.5 2xl:px-3 text-right font-mono font-medium text-zinc-950 dark:text-zinc-50 whitespace-nowrap tabular-nums align-middle">
                        {formatKg(item.remainingWeightKg)}
                      </td>
                      <td className="py-2.5 px-1.5 2xl:px-3 text-right font-mono text-[var(--text-muted)] whitespace-nowrap tabular-nums align-middle">
                        {formatBRL(item.entryPricePerKg)}/kg
                      </td>
                      <td className="py-2.5 px-1.5 2xl:px-3 text-right font-mono font-medium text-[var(--accent-brand)] dark:text-rose-400 whitespace-nowrap tabular-nums align-middle">
                        {formatBRL(item.averageRealCostPerKg)}/kg
                      </td>
                      <td className="py-2.5 px-1.5 2xl:px-3 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums align-middle">
                        {formatBRL(item.totalProjectedNetProfit)}
                      </td>
                      <td className="py-2.5 pl-1.5 pr-4 xl:pr-5 2xl:pr-6 text-right whitespace-nowrap align-middle">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleExportPdf(item);
                          }}
                          aria-label={`Baixar relatório PDF de ${item.batch.title}`}
                          className="h-7 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] dark:bg-[var(--surface-elevated)] border border-[var(--border-default)] rounded-md hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] inline-flex items-center gap-1 transition-colors"
                        >
                          <FileText
                            className="w-3 h-3 text-[var(--accent-brand)] dark:text-rose-400"
                            aria-hidden="true"
                          />
                          PDF
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="hidden md:flex xl:hidden items-center justify-between px-4 py-2 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 text-[11px] text-[var(--text-muted)]">
            <span>Deslize horizontalmente na tabela para visualizar todas as colunas e o relatório PDF.</span>
          </div>
        </section>
      )}
    </div>
  );
};
