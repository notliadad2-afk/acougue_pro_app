import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Plus, Search, Trash2 } from 'lucide-react';
import { KANBAN_STAGE_META, PROTEIN_LABELS } from '../data/butcherResearchData';
import { KanbanStage, MeatBatch, ProteinType } from '../types/butcher';
import { generateBatchPdfReport } from '../utils/pdfReportGenerator';
import { calculateBatchPricing, formatBRL, formatKg, formatPct } from '../utils/pricingEngine';

interface KanbanBoardViewProps {
  batches: MeatBatch[];
  activeBatchId: string;
  proteinFilter: 'all' | ProteinType;
  onSelectBatchAndInspect: (batchId: string) => void;
  onMoveStage: (batchId: string, nextStage: KanbanStage) => void;
  onDeleteBatch: (batchId: string) => void;
  onOpenNewBatch: () => void;
}

const ORDERED_STAGES: KanbanStage[] = [
  KanbanStage.ENTRADA,
  KanbanStage.DESOSSA,
  KanbanStage.PRECIFICACAO,
  KanbanStage.VITRINE,
];

export const KanbanBoardView: React.FC<KanbanBoardViewProps> = ({
  batches,
  activeBatchId,
  proteinFilter,
  onSelectBatchAndInspect,
  onMoveStage,
  onDeleteBatch,
  onOpenNewBatch,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [draggedBatchId, setDraggedBatchId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<KanbanStage | null>(null);

  const filteredBatches = batches.filter((b) => {
    const matchesProtein = proteinFilter === 'all' || b.protein === proteinFilter;
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      b.title.toLowerCase().includes(term) ||
      b.supplier.toLowerCase().includes(term) ||
      b.code.toLowerCase().includes(term);
    return matchesProtein && matchesSearch;
  });

  const handleDrop = (stage: KanbanStage) => {
    if (draggedBatchId) {
      onMoveStage(draggedBatchId, stage);
    }
    setDraggedBatchId(null);
    setDragOverStage(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & Search Toolbar */}
      <div className="saas-card rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            Quadro Kanban de Produção e Precificação
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Filtro ativo: {proteinFilter === 'all' ? 'Todos os Lotes' : PROTEIN_LABELS[proteinFilter]} · Arraste os cartões ou use as setas para avançar etapas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Buscar lote ou fornecedor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-9 pl-8.5 pr-3 text-xs bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 w-56 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700 dark:focus:border-red-400 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={onOpenNewBatch}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-red-700 dark:bg-red-600 rounded-lg shadow-2xs hover:bg-red-800 dark:hover:bg-red-500 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Adicionar Lote
          </button>
        </div>
      </div>

      {/* 4-Column Kanban Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4 items-start">
        {ORDERED_STAGES.map((stage, colIndex) => {
          const meta = KANBAN_STAGE_META[stage];
          const colBatches = filteredBatches.filter((b) => b.stage === stage);
          const colSummaries = colBatches.map((b) => calculateBatchPricing(b));
          const colSellableKg = colSummaries.reduce((s, x) => s + x.remainingWeightKg, 0);
          const colProfit = colSummaries.reduce((s, x) => s + x.totalProjectedNetProfit, 0);
          const isDropTarget = dragOverStage === stage;

          return (
            <div
              key={stage}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={() => handleDrop(stage)}
              className={`rounded-xl border p-3.5 min-h-[440px] transition-colors ${
                isDropTarget
                  ? 'bg-red-50/50 dark:bg-red-950/30 border-red-400 dark:border-red-500/70'
                  : 'bg-slate-100/75 dark:bg-slate-900/55 border-slate-200/80 dark:border-slate-800/80'
              }`}
            >
              <div className="pb-3 mb-3 border-b border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                    0{meta.step}. {meta.title}
                  </h2>
                  <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {colBatches.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{meta.subtitle}</p>
                <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                  <span>{formatKg(colSellableKg)} líq.</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    {formatBRL(colProfit)} lucro
                  </span>
                </div>
              </div>

              {colBatches.length === 0 ? (
                <div className="py-12 px-4 text-center border border-dashed border-slate-300/80 dark:border-slate-700/80 rounded-lg bg-white/50 dark:bg-slate-950/35">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nenhum lote nesta etapa. Arraste um card para cá ou crie um novo lote.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {colSummaries.map((item) => {
                    const b = item.batch;
                    const isSelected = b.id === activeBatchId;
                    const prevStage = colIndex > 0 ? ORDERED_STAGES[colIndex - 1] : null;
                    const nextStage =
                      colIndex < ORDERED_STAGES.length - 1 ? ORDERED_STAGES[colIndex + 1] : null;

                    return (
                      <article
                        key={b.id}
                        draggable
                        onDragStart={() => setDraggedBatchId(b.id)}
                        onDragEnd={() => {
                          setDraggedBatchId(null);
                          setDragOverStage(null);
                        }}
                        className={`bg-white dark:bg-slate-900 border rounded-lg p-3.5 shadow-2xs transition-all cursor-grab active:cursor-grabbing ${
                          isSelected
                            ? 'border-red-600 dark:border-red-500 ring-1 ring-red-600/20 dark:ring-red-500/20'
                            : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {PROTEIN_LABELS[b.protein]} ·{' '}
                              {b.mode === 'desossa' ? 'Desossa' : 'Caixaria'} ·{' '}
                              <span className="font-mono">{b.code}</span>
                            </div>
                            <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                              {b.title}
                            </h3>
                          </div>
                          {batches.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteBatch(b.id)}
                              aria-label={`Remover lote ${b.title}`}
                              className="p-1 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {b.supplier} · {b.createdAt}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Entrada → Restante
                            </span>
                            <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                              {item.entryWeightKg.toFixed(0)} → {item.remainingWeightKg.toFixed(1)}{' '}
                              kg
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Custo Real / kg
                            </span>
                            <span className="font-mono font-semibold text-red-700 dark:text-red-400 tabular-nums">
                              {formatBRL(item.averageRealCostPerKg)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Markup / Bruta
                            </span>
                            <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                              {item.averageMarkupMultiplier.toFixed(2)}x ·{' '}
                              {formatPct(item.averageGrossMarginPercent)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Lucro Líquido
                            </span>
                            <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {formatBRL(item.totalProjectedNetProfit)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={!prevStage}
                              onClick={() => prevStage && onMoveStage(b.id, prevStage)}
                              aria-label="Mover para etapa anterior"
                              className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!nextStage}
                              onClick={() => nextStage && onMoveStage(b.id, nextStage)}
                              aria-label="Avançar para próxima etapa"
                              className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => generateBatchPdfReport(item)}
                              aria-label={`Baixar relatório PDF de ${b.title}`}
                              className="h-7 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                            >
                              <FileText className="w-3 h-3 text-red-700 dark:text-red-400" aria-hidden="true" />
                              PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectBatchAndInspect(b.id)}
                              className="h-7 px-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
                            >
                              {isSelected ? 'Editando' : 'Etapas'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
