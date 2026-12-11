import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PROTEIN_LABELS } from '../data/butcherResearchData';
import { KanbanStage, MeatBatch } from '../types/butcher';
import { calculateBatchPricing, formatBRL, formatPct } from '../utils/pricingEngine';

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
      className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-xs min-w-[240px]"
    >
      <div className="font-display font-semibold text-slate-900 dark:text-slate-100">
        {d.code} · {d.title}
      </div>
      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 mb-2.5">
        {d.protein}
      </div>
      <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-700/80 pt-2">
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
            Rendimento Total
          </span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatPct(d.yieldPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-red-700 dark:text-red-400 font-medium">
            Margem Bruta Acum.
          </span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatPct(d.accumulatedGrossMarginPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-700 dark:text-slate-200 font-medium">
            Margem Líquida Acum.
          </span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatPct(d.accumulatedNetMarginPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-slate-100 dark:border-slate-700/80 text-slate-500 dark:text-slate-400">
          <span>Margem Líq. da Batelada</span>
          <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
            {formatPct(d.batchNetMarginPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-slate-500 dark:text-slate-400">
          <span>Lucro Acumulado</span>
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

  const gridStroke = isDark ? '#1e293b' : '#f1f5f9';
  const axisTickColor = isDark ? '#94a3b8' : '#64748b';
  const axisLineColor = isDark ? '#334155' : '#e2e8f0';
  const yieldColor = isDark ? '#34d399' : '#16a34a';
  const grossColor = isDark ? '#f87171' : '#dc2626';
  const netColor = isDark ? '#cbd5e1' : '#0f172a';
  const dotBgStroke = isDark ? '#0d1424' : '#ffffff';

  return (
    <div className="saas-card rounded-xl p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Tendência de Lucratividade: Rendimento Total vs. Margem Acumulada
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Últimas 5 bateladas finalizadas na etapa{' '}
            <strong className="font-medium text-slate-700 dark:text-slate-200">
              04. Vitrine / Preço Final
            </strong>
          </p>
        </div>

        {chartData.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs">
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Rendimento Médio
              </span>
              <span className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {formatPct(avgYield)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Margem Bruta Acum.
              </span>
              <span className="font-mono text-sm font-semibold text-red-700 dark:text-red-400 tabular-nums">
                {formatPct(latestPoint.accumulatedGrossMarginPercent)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Margem Líquida Acum.
              </span>
              <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPct(latestPoint.accumulatedNetMarginPercent)}
              </span>
            </div>
          </div>
        )}
      </div>

      {chartData.length === 0 ? (
        <div className="py-12 px-4 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Nenhuma batelada finalizada na etapa <strong>04. Vitrine / Preço Final</strong> ainda.
          </p>
          <button
            type="button"
            onClick={onOpenKanban}
            className="mt-3 h-9 px-4 text-xs font-semibold text-white bg-red-700 dark:bg-red-600 rounded-lg hover:bg-red-800 dark:hover:bg-red-500 transition-colors"
          >
            Finalizar Lote no Quadro Kanban
          </button>
        </div>
      ) : (
        <>
          <div className="h-72 w-full min-w-0 mt-4">
            <ResponsiveContainer width="100%" height={288}>
              <LineChart
                data={chartData}
                margin={{ top: 12, right: 16, left: 2, bottom: 8 }}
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
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={{ stroke: axisLineColor }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="yield"
                  orientation="left"
                  domain={[50, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: yieldColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                />
                <YAxis
                  yAxisId="margin"
                  orientation="right"
                  domain={[0, 45]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: grossColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                />
                <Tooltip content={<CustomTrendTooltip />} />
                <Legend
                  wrapperStyle={{
                    fontSize: '12px',
                    paddingTop: '10px',
                    color: isDark ? '#cbd5e1' : '#475569',
                  }}
                />
                <Line
                  yAxisId="yield"
                  type="monotone"
                  dataKey="yieldPercent"
                  name="Rendimento Total (%)"
                  stroke={yieldColor}
                  strokeWidth={2.25}
                  dot={{ r: 3.5, fill: yieldColor, strokeWidth: 2, stroke: dotBgStroke }}
                  activeDot={{ r: 5.5 }}
                />
                <Line
                  yAxisId="margin"
                  type="monotone"
                  dataKey="accumulatedGrossMarginPercent"
                  name="Margem Bruta Acumulada (%)"
                  stroke={grossColor}
                  strokeWidth={2.25}
                  dot={{ r: 3.5, fill: grossColor, strokeWidth: 2, stroke: dotBgStroke }}
                  activeDot={{ r: 5.5 }}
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
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Eixo esquerdo: Rendimento aproveitável (%) · Eixo direito: Margem acumulada (%)
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {chartData.map((pt) => (
                <button
                  key={pt.batchId}
                  type="button"
                  onClick={() => onSelectBatch(pt.batchId)}
                  className="h-7 px-2.5 text-[11px] font-mono text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors tabular-nums"
                >
                  {pt.code}: {formatPct(pt.yieldPercent)}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
