import React from 'react';
import { ArrowRight, TrendingUp } from 'lucide-react';
import { PROTEIN_LABELS } from '../data/butcherResearchData';
import { KanbanStage, MeatBatch } from '../types/butcher';
import { calculateBatchPricing, formatBRL, formatPct } from '../utils/pricingEngine';

// Lazy-loaded or inline chart imports from Recharts
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface FinalizedTrendChartProps {
  batches: MeatBatch[];
  isDark?: boolean;
  onSelectBatch: (batchId: string) => void;
  onOpenKanban: () => void;
}

interface TrendPoint {
  batchId: string;
  code: string;
  label: string;
  title: string;
  protein: string;
  yieldPercent: number;
  batchNetMarginPercent: number;
  batchGrossMarginPercent: number;
  accumulatedGrossMarginPercent: number;
  accumulatedNetMarginPercent: number;
  accumulatedNetProfit: number;
  accumulatedRevenue: number;
}

interface TooltipPayloadItem {
  payload: TrendPoint;
}

const CustomTrendTooltip: React.FC<{
  active?: boolean;
  payload?: TooltipPayloadItem[];
}> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  return (
    <div
      style={{ boxShadow: 'var(--shadow-popover)' }}
      className="bg-[var(--surface-elevated)] border border-[var(--border-default)] rounded-xl p-3.5 text-xs min-w-[260px] max-w-[300px]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display font-semibold text-zinc-950 dark:text-zinc-50 truncate">
            {d.title}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
            {d.protein}
          </div>
        </div>
        <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-zinc-800 dark:text-zinc-200 shrink-0 tabular-nums">
          {d.code}
        </span>
      </div>

      <div className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)] space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200">
            <span className="w-2 h-2 rounded-[2px] bg-emerald-600 dark:bg-emerald-400 shrink-0" />
            Rendimento Total
          </span>
          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatPct(d.yieldPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200">
            <span className="w-2 h-2 rounded-[2px] bg-[var(--accent-brand)] dark:bg-rose-400 shrink-0" />
            Margem Bruta Acum.
          </span>
          <span className="font-mono font-semibold text-[var(--accent-brand)] dark:text-rose-400 tabular-nums">
            {formatPct(d.accumulatedGrossMarginPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200">
            <span className="w-2 h-2 rounded-[2px] bg-zinc-900 dark:bg-zinc-200 shrink-0" />
            Margem Líquida Acum.
          </span>
          <span className="font-mono font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
            {formatPct(d.accumulatedNetMarginPercent)}
          </span>
        </div>
      </div>

      <div className="mt-2.5 pt-2 border-t border-[var(--border-hairline)] space-y-1 text-[11px]">
        <div className="flex items-center justify-between gap-4 text-[var(--text-muted)]">
          <span>Margem Líq. da Batelada</span>
          <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200 tabular-nums">
            {formatPct(d.batchNetMarginPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-[var(--text-muted)]">
          <span>Lucro Líquido Acumulado</span>
          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatBRL(d.accumulatedNetProfit)}
          </span>
        </div>
      </div>
    </div>
  );
};

const MAX_TREND_BATCHES = 5;

function parseFinalizedAtMs(finalizedAt?: string): number | null {
  if (typeof finalizedAt !== 'string' || finalizedAt.trim() === '') {
    return null;
  }
  const timestamp = Date.parse(finalizedAt);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function selectTrendBatches(batches: MeatBatch[]): MeatBatch[] {
  const finalizedBatches = batches.filter((b) => b.stage === KanbanStage.VITRINE);

  const datedBatches: Array<{
    batch: MeatBatch;
    finalizedMs: number;
    originalIndex: number;
  }> = [];
  const historicalWithoutDate: MeatBatch[] = [];

  finalizedBatches.forEach((batch, originalIndex) => {
    const finalizedMs = parseFinalizedAtMs(batch.finalizedAt);
    if (finalizedMs !== null) {
      datedBatches.push({ batch, finalizedMs, originalIndex });
    } else {
      historicalWithoutDate.push(batch);
    }
  });

  const recentDatedAsc = [...datedBatches]
    .sort((a, b) => b.finalizedMs - a.finalizedMs || a.originalIndex - b.originalIndex)
    .slice(0, MAX_TREND_BATCHES)
    .sort((a, b) => a.finalizedMs - b.finalizedMs || a.originalIndex - b.originalIndex)
    .map((entry) => entry.batch);

  const remainingSlots = MAX_TREND_BATCHES - recentDatedAsc.length;
  const legacyFill =
    remainingSlots > 0 ? historicalWithoutDate.slice(-remainingSlots) : [];

  return [...legacyFill, ...recentDatedAsc];
}

export const FinalizedTrendChart: React.FC<FinalizedTrendChartProps> = ({
  batches,
  isDark = false,
  onSelectBatch,
  onOpenKanban,
}) => {
  const lastFive = selectTrendBatches(batches);

  let runningRevenue = 0;
  let runningGrossProfit = 0;
  let runningNetProfit = 0;

  const chartData: TrendPoint[] = lastFive.map((batch) => {
    const summary = calculateBatchPricing(batch);
    runningRevenue += summary.totalProjectedRevenue;
    runningGrossProfit += summary.totalProjectedGrossProfit;
    runningNetProfit += summary.totalProjectedNetProfit;

    const accGross =
      runningRevenue > 0 ? (runningGrossProfit / runningRevenue) * 100 : 0;
    const accNet = runningRevenue > 0 ? (runningNetProfit / runningRevenue) * 100 : 0;

    return {
      batchId: batch.id,
      code: batch.code,
      label: `${batch.code}`,
      title: batch.title,
      protein: `${PROTEIN_LABELS[batch.protein]} · ${
        batch.mode === 'desossa' ? 'Desossa' : 'Caixaria'
      }`,
      yieldPercent: Number(summary.totalYieldPercent.toFixed(1)),
      batchNetMarginPercent: Number(summary.averageNetMarginPercent.toFixed(1)),
      batchGrossMarginPercent: Number(summary.averageGrossMarginPercent.toFixed(1)),
      accumulatedGrossMarginPercent: Number(accGross.toFixed(1)),
      accumulatedNetMarginPercent: Number(accNet.toFixed(1)),
      accumulatedNetProfit: runningNetProfit,
      accumulatedRevenue: runningRevenue,
    };
  });

  const latestPoint = chartData[chartData.length - 1];
  const avgYield =
    chartData.length > 0
      ? chartData.reduce((s, d) => s + d.yieldPercent, 0) / chartData.length
      : 0;

  const gridStroke = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 18, 24, 0.06)';
  const axisTickColor = isDark ? '#8b94a3' : '#6b7280';
  const axisLineColor = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 18, 24, 0.09)';
  const yieldColor = isDark ? '#34d399' : '#059669';
  const grossColor = isDark ? '#f87171' : '#b91c1c';
  const netColor = isDark ? '#e4e4e7' : '#18181b';
  const dotBgStroke = isDark ? '#12141a' : '#ffffff';
  const cursorStroke = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 18, 24, 0.16)';

  return (
    <section
      aria-label="Tendência de lucratividade das últimas bateladas finalizadas"
      className="saas-card rounded-xl overflow-hidden"
    >
      {/* Header & Summary Strip */}
      <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
            Tendência de Lucratividade: Rendimento Total vs. Margem Acumulada
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Evolução das últimas 5 bateladas finalizadas na etapa{' '}
            <strong className="font-medium text-zinc-800 dark:text-zinc-200">
              04. Vitrine / Preço Final
            </strong>
          </p>
        </div>

        {chartData.length > 0 && (
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap sm:items-center gap-3 sm:gap-6 text-xs pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--border-hairline)]">
            <div className="min-w-0">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                <span className="w-2 h-2 rounded-[2px] bg-emerald-600 dark:bg-emerald-400 shrink-0" />
                <span className="truncate">Rend. Médio</span>
              </span>
              <span className="mt-0.5 block font-mono text-sm sm:text-base font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {formatPct(avgYield)}
              </span>
            </div>

            <div className="min-w-0 sm:pl-5 sm:border-l sm:border-[var(--border-hairline)]">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                <span className="w-2 h-2 rounded-[2px] bg-[var(--accent-brand)] dark:bg-rose-400 shrink-0" />
                <span className="truncate">M. Bruta Acum.</span>
              </span>
              <span className="mt-0.5 block font-mono text-sm sm:text-base font-semibold text-[var(--accent-brand)] dark:text-rose-400 tabular-nums">
                {formatPct(latestPoint.accumulatedGrossMarginPercent)}
              </span>
            </div>

            <div className="min-w-0 sm:pl-5 sm:border-l sm:border-[var(--border-hairline)]">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                <span className="w-2 h-2 rounded-[2px] bg-zinc-900 dark:bg-zinc-200 shrink-0" />
                <span className="truncate">M. Líq. Acum.</span>
              </span>
              <span className="mt-0.5 block font-mono text-sm sm:text-base font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                {formatPct(latestPoint.accumulatedNetMarginPercent)}
              </span>
            </div>
          </div>
        )}
      </div>

      {chartData.length === 0 ? (
        <div className="py-12 px-4 text-center flex flex-col items-center">
          <div className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-center mb-3 text-[var(--text-muted)]">
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="text-sm text-zinc-700 dark:text-zinc-200 max-w-md leading-relaxed">
            Nenhuma batelada finalizada na etapa{' '}
            <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
              04. Vitrine / Preço Final
            </strong>{' '}
            ainda.
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm">
            Mova lotes concluídos para a etapa final no Kanban para acompanhar a curva de rendimento e margem acumulada.
          </p>
          <button
            type="button"
            onClick={onOpenKanban}
            className="mt-4 h-9 px-4 text-xs font-semibold text-white bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition-colors"
          >
            Finalizar Lote no Quadro Kanban
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="p-4 sm:p-6">
          {/* Custom Clean Legend Strip */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-4 text-xs text-[var(--text-secondary)]">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span
                  className="w-4 h-0.5 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: yieldColor }}
                  aria-hidden="true"
                />
                Rendimento Total (%)
              </span>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span
                  className="w-4 h-0.5 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: grossColor }}
                  aria-hidden="true"
                />
                Margem Bruta Acumulada (%)
              </span>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span
                  className="w-4 border-t-2 border-dashed inline-block shrink-0"
                  style={{ borderColor: netColor }}
                  aria-hidden="true"
                />
                Margem Líquida Acumulada (%)
              </span>
            </div>
            <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">
              Eixo esq.: Rendimento · Eixo dir.: Margem
            </span>
          </div>

          <div className="h-64 sm:h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height={272}>
              <LineChart
                data={chartData}
                margin={{ top: 10, right: 8, left: -4, bottom: 4 }}
                onClick={(state) => {
                  const idx =
                    typeof state?.activeTooltipIndex === 'number'
                      ? state.activeTooltipIndex
                      : -1;
                  if (idx >= 0 && chartData[idx]) {
                    onSelectBatch(chartData[idx].batchId);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="2 4" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{
                    fill: axisTickColor,
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)',
                  }}
                  tickMargin={10}
                  axisLine={{ stroke: axisLineColor }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="yield"
                  orientation="left"
                  domain={[50, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{
                    fill: yieldColor,
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)',
                  }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <YAxis
                  yAxisId="margin"
                  orientation="right"
                  domain={[0, 45]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{
                    fill: grossColor,
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)',
                  }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  cursor={{ stroke: cursorStroke, strokeWidth: 1, strokeDasharray: '3 3' }}
                  content={<CustomTrendTooltip />}
                />
                <Line
                  yAxisId="yield"
                  type="monotone"
                  dataKey="yieldPercent"
                  name="Rendimento Total (%)"
                  stroke={yieldColor}
                  strokeWidth={2.25}
                  dot={{ r: 3.5, fill: yieldColor, strokeWidth: 2, stroke: dotBgStroke }}
                  activeDot={{ r: 5.5, strokeWidth: 2, stroke: dotBgStroke }}
                />
                <Line
                  yAxisId="margin"
                  type="monotone"
                  dataKey="accumulatedGrossMarginPercent"
                  name="Margem Bruta Acumulada (%)"
                  stroke={grossColor}
                  strokeWidth={2.25}
                  dot={{ r: 3.5, fill: grossColor, strokeWidth: 2, stroke: dotBgStroke }}
                  activeDot={{ r: 5.5, strokeWidth: 2, stroke: dotBgStroke }}
                />
                <Line
                  yAxisId="margin"
                  type="monotone"
                  dataKey="accumulatedNetMarginPercent"
                  name="Margem Líquida Acumulada (%)"
                  stroke={netColor}
                  strokeWidth={1.75}
                  strokeDasharray="5 4"
                  dot={{ r: 3, fill: netColor, strokeWidth: 2, stroke: dotBgStroke }}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: dotBgStroke }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
            <span>
              Selecione um ponto do gráfico ou lote para carregar os parâmetros:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {chartData.map((pt) => (
                <button
                  key={pt.batchId}
                  type="button"
                  onClick={() => onSelectBatch(pt.batchId)}
                  className="h-7 px-2.5 text-[11px] font-mono text-zinc-700 dark:text-zinc-200 bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-default)] hover:bg-[var(--surface-hover)] rounded-md inline-flex items-center gap-1.5 transition-colors tabular-nums"
                >
                  <span className="font-semibold text-zinc-950 dark:text-zinc-50">{pt.code}</span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {formatPct(pt.yieldPercent)}
                  </span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span>{formatPct(pt.batchNetMarginPercent)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
