import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { KANBAN_STAGE_META, MODE_LABELS, PROTEIN_LABELS } from '../data/butcherResearchData';
import { KanbanStage, MeatBatch, ProteinType } from '../types/butcher';
import { generateBatchPdfReport } from '../utils/pdfReportGenerator';
import {
  calculateBatchPricing,
  formatBRL,
  formatKg,
  formatPct,
  matchesSearchTokens,
} from '../utils/pricingEngine';
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap';
import { ToastTone } from './ToastContainer';

interface KanbanBoardViewProps {
  batches: MeatBatch[];
  activeBatchId: string;
  proteinFilter: 'all' | ProteinType;
  onSelectBatchAndInspect: (batchId: string) => void;
  onMoveStage: (batchId: string, nextStage: KanbanStage) => void;
  onDeleteBatch: (batchId: string) => void;
  onOpenNewBatch: () => void;
  onNotify?: (message: string, tone?: ToastTone) => void;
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
  onNotify,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [draggedBatchId, setDraggedBatchId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<KanbanStage | null>(null);
  const [batchPendingDelete, setBatchPendingDelete] = useState<MeatBatch | null>(null);
  const addBatchBtnRef = useRef<HTMLButtonElement>(null);
  const deleteDialogRef = useRef<HTMLDivElement>(null);
  const cancelDeleteBtnRef = useRef<HTMLButtonElement>(null);
  const prevMoveBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const nextMoveBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pendingMoveFocusRef = useRef<{ batchId: string; direction: 'prev' | 'next' } | null>(null);

  useEffect(() => {
    prevMoveBtnRefs.current.forEach((el, id) => {
      if (!el.isConnected) prevMoveBtnRefs.current.delete(id);
    });
    nextMoveBtnRefs.current.forEach((el, id) => {
      if (!el.isConnected) nextMoveBtnRefs.current.delete(id);
    });

    const pending = pendingMoveFocusRef.current;
    if (!pending) return;
    pendingMoveFocusRef.current = null;

    const prevBtn = prevMoveBtnRefs.current.get(pending.batchId);
    const nextBtn = nextMoveBtnRefs.current.get(pending.batchId);
    const primary = pending.direction === 'prev' ? prevBtn : nextBtn;
    const fallback = pending.direction === 'prev' ? nextBtn : prevBtn;

    const target =
      primary && primary.isConnected && !primary.disabled
        ? primary
        : fallback && fallback.isConnected && !fallback.disabled
          ? fallback
          : null;

    target?.focus({ preventScroll: true });
  }, [batches]);

  useDialogFocusTrap({
    isOpen: Boolean(batchPendingDelete),
    containerRef: deleteDialogRef,
    initialFocusRef: cancelDeleteBtnRef,
    fallbackReturnFocusRef: addBatchBtnRef,
    onClose: () => setBatchPendingDelete(null),
  });

  const trimmedSearchTerm = searchTerm.trim();
  const hasSearchTerm = trimmedSearchTerm.length > 0;
  const proteinFilteredBatches = batches.filter(
    (b) => proteinFilter === 'all' || b.protein === proteinFilter
  );
  const filteredBatches = proteinFilteredBatches.filter((b) =>
    matchesSearchTokens(
      [
        b.title,
        b.code,
        b.supplier,
        b.protein,
        PROTEIN_LABELS[b.protein],
        b.mode,
        MODE_LABELS[b.mode],
      ],
      searchTerm
    )
  );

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
      <div className="saas-card rounded-xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            Quadro Kanban de Produção e Precificação
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Filtro ativo: {proteinFilter === 'all' ? 'Todos os Lotes' : PROTEIN_LABELS[proteinFilter]} · Arraste os cartões ou use as setas para avançar etapas
          </p>
        </div>

        <div className="w-full sm:w-auto flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-56 min-w-0">
            <Search
              className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Buscar lote ou fornecedor"
              placeholder="Buscar lote ou fornecedor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && searchTerm.length > 0) {
                  e.preventDefault();
                  setSearchTerm('');
                }
              }}
              className="w-full h-9 pl-8.5 pr-9 text-xs bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700 dark:focus:border-red-400 transition-colors"
            />
            {searchTerm.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Limpar busca no Kanban"
                title="Limpar busca"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            ref={addBatchBtnRef}
            type="button"
            onClick={onOpenNewBatch}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-red-700 dark:bg-red-600 rounded-lg shadow-2xs hover:bg-red-800 dark:hover:bg-red-500 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Adicionar Lote
          </button>
        </div>
      </div>

      {/* Empty Search Banner (preserves 4 columns below) */}
      {hasSearchTerm && filteredBatches.length === 0 && (
        <div
          role="status"
          className="saas-card rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {proteinFilteredBatches.length === 0 && proteinFilter !== 'all' ? (
              <>
                Não há lotes na proteína{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  {PROTEIN_LABELS[proteinFilter]}
                </strong>{' '}
                para corresponder à busca{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  "{trimmedSearchTerm}"
                </strong>
                . Ajuste o filtro de proteína no menu lateral ou limpe a busca.
              </>
            ) : (
              <>
                Nenhum lote encontrado para{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  "{trimmedSearchTerm}"
                </strong>
                {proteinFilter !== 'all' ? (
                  <>
                    {' '}
                    no filtro{' '}
                    <strong className="font-semibold text-slate-900 dark:text-slate-100">
                      {PROTEIN_LABELS[proteinFilter]}
                    </strong>
                  </>
                ) : null}
                .
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="h-8 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Limpar busca
          </button>
        </div>
      )}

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
                              onClick={() => setBatchPendingDelete(b)}
                              aria-label={`Remover lote ${b.title}`}
                              className="p-1 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition-colors shrink-0"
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
                              ref={(el) => {
                                if (el) {
                                  prevMoveBtnRefs.current.set(b.id, el);
                                }
                              }}
                              type="button"
                              disabled={!prevStage}
                              onClick={() => {
                                if (!prevStage) return;
                                pendingMoveFocusRef.current = {
                                  batchId: b.id,
                                  direction: 'prev',
                                };
                                onMoveStage(b.id, prevStage);
                              }}
                              aria-label={
                                prevStage
                                  ? `Mover lote ${b.code} (${b.title}) para etapa anterior: ${KANBAN_STAGE_META[prevStage].title}`
                                  : `Etapa anterior indisponível para lote ${b.code} (${b.title})`
                              }
                              className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              ref={(el) => {
                                if (el) {
                                  nextMoveBtnRefs.current.set(b.id, el);
                                }
                              }}
                              type="button"
                              disabled={!nextStage}
                              onClick={() => {
                                if (!nextStage) return;
                                pendingMoveFocusRef.current = {
                                  batchId: b.id,
                                  direction: 'next',
                                };
                                onMoveStage(b.id, nextStage);
                              }}
                              aria-label={
                                nextStage
                                  ? `Avançar lote ${b.code} (${b.title}) para próxima etapa: ${KANBAN_STAGE_META[nextStage].title}`
                                  : `Próxima etapa indisponível para lote ${b.code} (${b.title})`
                              }
                              className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                try {
                                  generateBatchPdfReport(item);
                                  onNotify?.(
                                    `Relatório PDF de ${b.code} exportado com sucesso.`,
                                    'success'
                                  );
                                } catch {
                                  onNotify?.('Não foi possível gerar o relatório PDF.', 'error');
                                }
                              }}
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

      {/* Delete Batch Confirmation Dialog */}
      {batchPendingDelete && (
        <div
          ref={deleteDialogRef}
          tabIndex={-1}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-batch-dialog-title"
          aria-describedby="delete-batch-dialog-desc"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setBatchPendingDelete(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overscroll-none bg-slate-900/50 dark:bg-black/75 backdrop-blur-xs"
        >
          <div
            style={{ boxShadow: 'var(--shadow-popover)' }}
            className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
          >
            <div className="shrink-0 px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 flex items-center justify-center shrink-0">
                  <AlertTriangle
                    className="w-4 h-4 text-rose-700 dark:text-rose-400"
                    aria-hidden="true"
                  />
                </div>
                <h2
                  id="delete-batch-dialog-title"
                  className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Confirmar exclusão do lote
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBatchPendingDelete(null)}
                aria-label="Cancelar exclusão"
                className="shrink-0 h-8 w-8 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3 text-xs">
              <p
                id="delete-batch-dialog-desc"
                className="text-slate-600 dark:text-slate-300 leading-relaxed"
              >
                Tem certeza de que deseja excluir permanentemente este lote e seus ajustes de precificação?
              </p>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-0.5">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  <span className="font-mono text-red-700 dark:text-red-400 mr-1.5">
                    {batchPendingDelete.code}
                  </span>
                  {batchPendingDelete.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {PROTEIN_LABELS[batchPendingDelete.protein]} ·{' '}
                  {batchPendingDelete.supplier || 'Fornecedor Padrão'} ·{' '}
                  {batchPendingDelete.entryWeightKg} kg
                </div>
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 bg-slate-50/70 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5">
              <button
                ref={cancelDeleteBtnRef}
                type="button"
                onClick={() => setBatchPendingDelete(null)}
                className="h-9 px-4 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const idToDelete = batchPendingDelete.id;
                  setBatchPendingDelete(null);
                  onDeleteBatch(idToDelete);
                }}
                className="h-9 px-4 text-xs font-semibold text-white bg-rose-700 dark:bg-rose-600 rounded-lg shadow-2xs hover:bg-rose-800 dark:hover:bg-rose-500 transition-colors"
              >
                Excluir Lote
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
