import React from 'react';
import { Pencil, RotateCcw } from 'lucide-react';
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
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {PROTEIN_LABELS[activeBatch.protein]}
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>{MODE_LABELS[activeBatch.mode]}</span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
              {activeBatch.code}
            </span>
          </div>
          <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
            Parâmetros de Entrada e Custos da Loja
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Pencil
              className="w-3 h-3 text-red-600/75 dark:text-red-400/85 shrink-0"
              aria-hidden="true"
            />
            <span>Campos com ícone de lápis são editáveis</span>
          </div>

          {hasCustomOverrides && (
            <button
              type="button"
              onClick={onResetOverrides}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Restaurar Padrão
            </button>
          )}
        </div>
      </div>

      {/* Editable Inputs Grid */}
      <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3.5 items-end">
        <div className="xl:col-span-4">
          <label
            htmlFor="quick-template-select"
            className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Peça / Carcaça ({PROTEIN_LABELS[activeBatch.protein]})
          </label>
          <select
            id="quick-template-select"
            value={activeBatch.templateId}
            onChange={(e) => handleTemplateChange(e.target.value)}
            className="w-full h-9 px-3 text-[13px] bg-white dark:bg-slate-950/90 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 rounded-lg text-slate-900 dark:text-slate-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700 dark:focus:border-red-400 transition-colors"
          >
            {filteredTemplates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (Rend. {t.totalYieldPercent.toFixed(0)}%)
              </option>
            ))}
          </select>
        </div>

        <div className="xl:col-span-2">
          <span className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            <span>Peso Entrada</span>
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

        <div className="xl:col-span-2">
          <span className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            <span>Preço Nota</span>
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

        <div className="xl:col-span-2">
          <span className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            <span>Despesas Fixas</span>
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

        <div className="xl:col-span-2">
          <span className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            <span>Impostos + Cartão</span>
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

      {/* Live Automatic Result Strip */}
      <div className="bg-slate-50/75 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 text-xs">
        <div className="min-w-0 px-4 sm:px-5 py-3">
          <span className="block text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400">
            Investimento Total
          </span>
          <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
            {formatBRL(summary.totalInvestment)}
          </div>
        </div>
        <div className="min-w-0 px-4 sm:px-5 py-3 border-l border-slate-200/70 dark:border-slate-800/80">
          <span className="block text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400">
            Peso Restante Aproveitável
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 font-mono tabular-nums">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {formatKg(summary.remainingWeightKg)}
            </span>
            <span className="text-xs text-amber-700 dark:text-amber-400 font-normal whitespace-nowrap">
              (-{formatPct(summary.totalLossPercent)})
            </span>
          </div>
        </div>
        <div className="min-w-0 px-4 sm:px-5 py-3 border-t border-slate-200/70 dark:border-slate-800/80 sm:border-t-0 sm:border-l">
          <span className="block text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400">
            Custo Real Pós-Perda
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 font-mono tabular-nums">
            <span className="text-sm font-semibold text-red-700 dark:text-red-400 whitespace-nowrap">
              {formatBRL(summary.averageRealCostPerKg)}/kg
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-normal whitespace-nowrap">
              (+{formatPct(summary.costIncreasePercentDueToLoss)})
            </span>
          </div>
        </div>
        <div className="min-w-0 px-4 sm:px-5 py-3 border-t border-l border-slate-200/70 dark:border-slate-800/80 sm:border-t-0">
          <span className="block text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400">
            Lucro Líquido Projetado
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 font-mono tabular-nums">
            <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              {formatBRL(summary.totalProjectedNetProfit)}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-normal whitespace-nowrap">
              ({formatPct(summary.averageNetMarginPercent)})
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
