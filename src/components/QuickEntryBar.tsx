import React from 'react';
import { ChevronDown, Pencil, RotateCcw } from 'lucide-react';
import {
  MEAT_TEMPLATES,
  MODE_LABELS,
  PROTEIN_LABELS,
} from '../data/butcherResearchData';
import {
  BatchCalculationSummary,
  MeatBatch,
} from '../types/butcher';
import { formatBRL, formatKg, formatPct } from '../utils/pricingEngine';
import { EditableNumberField } from './EditableNumberField';
import { InfoTooltip } from './InfoTooltip';

interface QuickEntryBarProps {
  activeBatch: MeatBatch;
  summary: BatchCalculationSummary;
  onUpdateBatch: (updated: Partial<MeatBatch>) => void;
  onResetOverrides: () => void;
}

export const QuickEntryBar: React.FC<QuickEntryBarProps> = ({
  activeBatch,
  summary,
  onUpdateBatch,
  onResetOverrides,
}) => {
  const filteredTemplates = MEAT_TEMPLATES.filter(
    (t) => t.protein === activeBatch.protein && t.mode === activeBatch.mode
  );

  const handleTemplateChange = (templateId: string) => {
    const template = MEAT_TEMPLATES.find((t) => t.id === templateId);
    if (template) {
      onUpdateBatch({
        templateId: template.id,
        title: template.name,
        entryWeightKg: template.defaultWeightKg,
        entryPricePerKg: template.defaultPricePerKg,
        cutOverrides: {},
      });
    }
  };

  const hasCustomOverrides = Object.keys(activeBatch.cutOverrides).length > 0;

  return (
    <section
      aria-label="Dados editáveis do lote ativo"
      className="saas-card rounded-xl overflow-hidden"
    >
      {/* Header Row */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
            <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-zinc-800 dark:text-zinc-200 tabular-nums">
              {activeBatch.code}
            </span>
            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
              /
            </span>
            <span className="font-medium text-zinc-700 dark:text-zinc-200">
              {PROTEIN_LABELS[activeBatch.protein]}
            </span>
            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
              ·
            </span>
            <span>{MODE_LABELS[activeBatch.mode]}</span>
            {activeBatch.supplier && (
              <>
                <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline truncate">{activeBatch.supplier}</span>
              </>
            )}
          </div>
          <h2 className="font-display text-sm sm:text-[15px] font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
            Parâmetros de Entrada e Custos da Loja
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Pencil
              className="w-3 h-3 text-zinc-400 dark:text-zinc-500 shrink-0"
              aria-hidden="true"
            />
            <span>Campos editáveis em tempo real</span>
          </div>

          {hasCustomOverrides && (
            <button
              type="button"
              onClick={onResetOverrides}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] dark:bg-[var(--surface-subtle)] border border-[var(--border-default)] rounded-lg shadow-2xs hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Restaurar Padrão
            </button>
          )}
        </div>
      </div>

      {/* Editable Inputs Matrix: symmetric 2x2 under full-width select on tablet, single 12-col row on xl */}
      <div className="px-4 sm:px-6 py-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-x-4 gap-y-3.5 items-end">
        <div className="sm:col-span-2 xl:col-span-4 min-w-0">
          <label
            htmlFor="quick-template-select"
            className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
          >
            <span className="truncate">Peça / Carcaça ({PROTEIN_LABELS[activeBatch.protein]})</span>
            <span className="font-mono text-[11px] font-normal text-[var(--text-muted)] tabular-nums shrink-0">
              Rend. {formatPct(summary.template.totalYieldPercent)}
            </span>
          </label>
          <div className="relative">
            <select
              id="quick-template-select"
              value={activeBatch.templateId}
              onChange={(e) => handleTemplateChange(e.target.value)}
              className="w-full h-9 pl-3 pr-8 appearance-none text-[13px] font-medium bg-white dark:bg-[var(--surface-subtle)] border border-zinc-200/95 dark:border-white/12 hover:border-zinc-300 dark:hover:border-white/24 rounded-lg text-zinc-900 dark:text-zinc-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--accent-brand)] transition-colors cursor-pointer truncate"
            >
              {filteredTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (Rend. {t.totalYieldPercent.toFixed(0)}%)
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="xl:col-span-2 min-w-0">
          <span className="flex items-center justify-between gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            <span className="truncate">Peso Entrada</span>
            <InfoTooltip
              title="Peso Bruto de Entrada (kg)"
              description="Peso total da peça ou carcaça conforme a nota fiscal, antes de descontar ossos, sebo, aparas ou líquido do vácuo."
              formula="Peso Restante = Peso Entrada × Rendimento (%)"
            />
          </span>
          <EditableNumberField
            id="quick-entry-weight"
            ariaLabel="Peso de entrada em kg"
            value={activeBatch.entryWeightKg}
            onChange={(v) => onUpdateBatch({ entryWeightKg: Math.max(0.1, v) })}
            min={0.1}
            step={0.5}
            suffix="kg"
            className="w-full"
          />
        </div>

        <div className="xl:col-span-2 min-w-0">
          <span className="flex items-center justify-between gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            <span className="truncate">Preço Nota</span>
            <InfoTooltip
              title="Preço de Compra na Nota (R$/kg)"
              description="Valor pago ao frigorífico por quilo bruto. O sistema divide o investimento total apenas pelo peso aproveitável para achar o custo real."
              formula="Custo Real/kg = (Peso × Nota) ÷ Peso Restante"
            />
          </span>
          <EditableNumberField
            id="quick-entry-price"
            ariaLabel="Preço pago na nota em reais por kg"
            value={activeBatch.entryPricePerKg}
            onChange={(v) => onUpdateBatch({ entryPricePerKg: Math.max(0.1, v) })}
            min={0.1}
            step={0.1}
            prefix="R$"
            className="w-full"
          />
        </div>

        <div className="xl:col-span-2 min-w-0">
          <span className="flex items-center justify-between gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            <span className="truncate">Despesas Fixas</span>
            <InfoTooltip
              title="Despesas Operacionais da Loja (%)"
              description="Percentual do faturamento destinado a aluguel, energia das câmaras frias, salários, embalagens e manutenção."
              formula="Divisor = 1 − (Despesas + Impostos + Margem Líq.)"
            />
          </span>
          <EditableNumberField
            id="fixed-expenses-input"
            ariaLabel="Despesas fixas da loja em porcentagem"
            value={activeBatch.costSettings.fixedExpensesPercent}
            onChange={(v) =>
              onUpdateBatch({
                costSettings: {
                  ...activeBatch.costSettings,
                  fixedExpensesPercent: Math.max(0, Math.min(45, v)),
                },
              })
            }
            min={0}
            max={45}
            step={0.5}
            suffix="%"
            className="w-full"
          />
        </div>

        <div className="xl:col-span-2 min-w-0">
          <span className="flex items-center justify-between gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            <span className="truncate">Impostos + Cartão</span>
            <InfoTooltip
              title="Impostos e Taxas de Cartão (%)"
              description="Soma da alíquota fiscal (Simples/ICMS) e taxa média de maquininha descontada sobre o preço de venda na vitrine."
              formula="Markup = 1 ÷ [1 − (Despesas + Impostos + Margem)]"
            />
          </span>
          <EditableNumberField
            id="taxes-fees-input"
            ariaLabel="Impostos e taxas de cartão em porcentagem"
            value={activeBatch.costSettings.taxesAndCardFeesPercent}
            onChange={(v) =>
              onUpdateBatch({
                costSettings: {
                  ...activeBatch.costSettings,
                  taxesAndCardFeesPercent: Math.max(0, Math.min(30, v)),
                },
              })
            }
            min={0}
            max={30}
            step={0.5}
            suffix="%"
            className="w-full"
          />
        </div>
      </div>

      {/* Live Automatic Result Telemetry Strip */}
      <div className="bg-[var(--surface-subtle)]/65 border-t border-[var(--border-hairline)] grid grid-cols-2 sm:grid-cols-4 text-xs">
        <div className="min-w-0 px-4 sm:px-6 py-2.5 flex flex-col justify-center">
          <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
            Investimento Total
          </span>
          <div className="mt-0.5 font-mono text-[13px] sm:text-sm font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums whitespace-nowrap">
            {formatBRL(summary.totalInvestment)}
          </div>
        </div>

        <div className="min-w-0 px-4 sm:px-6 py-2.5 border-l border-[var(--border-hairline)] flex flex-col justify-center">
          <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
            Peso Restante Aproveitável
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 font-mono tabular-nums">
            <span className="text-[13px] sm:text-sm font-semibold text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
              {formatKg(summary.remainingWeightKg)}
            </span>
            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium whitespace-nowrap">
              -{formatPct(summary.totalLossPercent)}
            </span>
          </div>
        </div>

        <div className="min-w-0 px-4 sm:px-6 py-2.5 border-t border-[var(--border-hairline)] sm:border-t-0 sm:border-l flex flex-col justify-center">
          <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
            Custo Real Pós-Perda
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 font-mono tabular-nums">
            <span className="text-[13px] sm:text-sm font-semibold text-[var(--accent-brand)] dark:text-rose-400 whitespace-nowrap">
              {formatBRL(summary.averageRealCostPerKg)}/kg
            </span>
            <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
              +{formatPct(summary.costIncreasePercentDueToLoss)}
            </span>
          </div>
        </div>

        <div className="min-w-0 px-4 sm:px-6 py-2.5 border-t border-l border-[var(--border-hairline)] sm:border-t-0 flex flex-col justify-center">
          <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
            Lucro Líquido Projetado
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 font-mono tabular-nums">
            <span className="text-[13px] sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              {formatBRL(summary.totalProjectedNetProfit)}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
              {formatPct(summary.averageNetMarginPercent)} líq.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
