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
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-3 text-xs min-w-[230px]">
      <div className="font-semibold text-slate-900 dark:text-slate-100">
        {d.code} · {d.title}
      </div>
      <div className="text-slate-500 dark:text-slate-400 mb-2">{d.protein}</div>
      <div className="space-y-1 border-t border-slate-100 dark:border-slate-700 pt-2">
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-700 dark:text-emerald-400 font-medium">Rendimento Total:</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {formatPct(d.yieldPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-red-700 dark:text-red-400 font-medium">Margem Bruta Acum.:</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {formatPct(d.accumulatedGrossMarginPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-800 dark:text-slate-200 font-medium">Margem Líquida Acum.:</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {formatPct(d.accumulatedNetMarginPercent)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300">
          <span>Margem Líq. da Batelada:</span>
          <span className="font-mono">{formatPct(d.batchNetMarginPercent)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300">
          <span>Lucro Acumulado:</span>
          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
            {formatBRL(d.accumulatedNetProfit)}
          </span>
        </div>
      </div>
    </div>
  );
};

export const FinalizedTrendChart: React.FC<FinalizedTrendChartProps> = ({
  batches,
  isDark = false,
  onSelectBatch,
  onOpenKanban,
}) => {
  const finalizedBatches = batches.filter((b) => b.stage === KanbanStage.VITRINE);
  const lastFive = finalizedBatches.slice(-5);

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

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const axisTickColor = isDark ? '#94a3b8' : '#475569';
  const axisLineColor = isDark ? '#334155' : '#cbd5e1';
  const yieldColor = isDark ? '#34d399' : '#15803d';
  const grossColor = isDark ? '#f87171' : '#b91c1c';
  const netColor = isDark ? '#e2e8f0' : '#0f172a';
  const dotBgStroke = isDark ? '#0f172a' : '#ffffff';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Tendência de Lucratividade: Rendimento Total vs. Margem Acumulada (Últimas 5 Finalizadas)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Acompanhamento sequencial das bateladas finalizadas na etapa{' '}
            <strong className="text-slate-700 dark:text-slate-200">04. Vitrine / Preço Final</strong>
          </p>
        </div>

        {chartData.length > 0 && (
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <div>
              <span className="block text-slate-500 dark:text-slate-400">Rendimento Médio</span>
              <span className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                {formatPct(avgYield)}
              </span>
            </div>
            <div>
              <span className="block text-slate-500 dark:text-slate-400">Margem Bruta Acum.</span>
              <span className="font-mono text-sm font-semibold text-red-700 dark:text-red-400">
                {formatPct(latestPoint.accumulatedGrossMarginPercent)}
              </span>
            </div>
            <div>
              <span className="block text-slate-500 dark:text-slate-400">Margem Líquida Acum.</span>
              <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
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
            className="mt-3 px-3.5 py-2 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 dark:hover:bg-red-600"
          >
            Finalizar Lote no Quadro Kanban
          </button>
        </div>
      ) : (
        <>
          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 12, right: 18, left: 4, bottom: 8 }}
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
                  tick={{ fill: axisTickColor, fontSize: 12 }}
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
                  width={44}
                />
                <YAxis
                  yAxisId="margin"
                  orientation="right"
                  domain={[0, 45]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: grossColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip content={<CustomTrendTooltip />} />
                <Legend
                  wrapperStyle={{
                    fontSize: '12px',
                    paddingTop: '8px',
                    color: isDark ? '#cbd5e1' : '#334155',
                  }}
                />
                <Line
                  yAxisId="yield"
                  type="monotone"
                  dataKey="yieldPercent"
                  name="Rendimento Total (%)"
                  stroke={yieldColor}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: yieldColor, strokeWidth: 2, stroke: dotBgStroke }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  yAxisId="margin"
                  type="monotone"
                  dataKey="accumulatedGrossMarginPercent"
                  name="Margem Bruta Acumulada (%)"
                  stroke={grossColor}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: grossColor, strokeWidth: 2, stroke: dotBgStroke }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  yAxisId="margin"
                  type="monotone"
                  dataKey="accumulatedNetMarginPercent"
                  name="Margem Líquida Acumulada (%)"
                  stroke={netColor}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={{ r: 3.5, fill: netColor, strokeWidth: 2, stroke: dotBgStroke }}
                  activeDot={{ r: 5.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Eixo esquerdo: Rendimento aproveitável (%) · Eixo direito: Margem acumulada (%)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {chartData.map((pt) => (
                <button
                  key={pt.batchId}
                  type="button"
                  onClick={() => onSelectBatch(pt.batchId)}
                  className="px-2 py-1 text-xs font-mono text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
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
