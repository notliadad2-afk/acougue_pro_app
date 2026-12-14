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
          <h1 className="font-display text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
            Quadro Kanban de Produção e Precificação
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Filtro ativo: {proteinFilter === 'all' ? 'Todos os Lotes' : PROTEIN_LABELS[proteinFilter]} · Arraste os cartões ou use as setas para avançar etapas
          </p>
        </div>

        <div className="w-full sm:w-auto flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-56 min-w-0">
            <Search
              className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
              className="w-full h-9 pl-8.5 pr-9 text-xs bg-[var(--surface-subtle)] border border-[var(--border-default)] rounded-lg text-zinc-950 dark:text-zinc-50 placeholder:text-[var(--text-muted)] focus:bg-[var(--surface-card)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--accent-brand)] transition-colors"
            />
            {searchTerm.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Limpar busca no Kanban"
                title="Limpar busca"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-[var(--surface-hover)] transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            ref={addBatchBtnRef}
            type="button"
            onClick={onOpenNewBatch}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] rounded-lg shadow-2xs transition-colors whitespace-nowrap"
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
          <p className="text-xs text-[var(--text-secondary)]">
            {proteinFilteredBatches.length === 0 && proteinFilter !== 'all' ? (
              <>
                Não há lotes na proteína{' '}
                <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
                  {PROTEIN_LABELS[proteinFilter]}
                </strong>{' '}
                para corresponder à busca{' '}
                <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
                  "{trimmedSearchTerm}"
                </strong>
                . Ajuste o filtro de proteína no menu lateral ou limpe a busca.
              </>
            ) : (
              <>
                Nenhum lote encontrado para{' '}
                <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
                  "{trimmedSearchTerm}"
                </strong>
                {proteinFilter !== 'all' ? (
                  <>
                    {' '}
                    no filtro{' '}
                    <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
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
            className="h-8 px-3 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-subtle)] border border-[var(--border-default)] hover:bg-[var(--surface-hover)] rounded-lg transition-colors whitespace-nowrap"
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
                  ? 'bg-[var(--accent-brand-soft)] border-[var(--accent-brand)]/60 ring-1 ring-[var(--accent-brand)]/20'
                  : 'bg-[var(--surface-subtle)]/75 border-[var(--border-hairline)]'
              }`}
            >
              <div className="pb-3 mb-3 border-b border-[var(--border-hairline)]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-[13px] font-semibold tracking-[-0.01em] text-zinc-950 dark:text-zinc-50">
                    0{meta.step}. {meta.title}
                  </h2>
                  <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-hairline)] text-zinc-700 dark:text-zinc-300 tabular-nums shrink-0">
                    {colBatches.length}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{meta.subtitle}</p>
                <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                  <span>{formatKg(colSellableKg)} líq.</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    {formatBRL(colProfit)} lucro
                  </span>
                </div>
              </div>

              {colBatches.length === 0 ? (
                <div className="py-12 px-4 text-center border border-dashed border-[var(--border-default)] rounded-lg bg-[var(--surface-card)]/55">
                  <p className="text-xs text-[var(--text-muted)]">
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
                        className={`bg-[var(--surface-card)] border rounded-xl p-3.5 shadow-2xs transition-all cursor-grab active:cursor-grabbing ${
                          isSelected
                            ? 'border-[var(--accent-brand)]/70 dark:border-rose-400/60 ring-1 ring-[var(--accent-brand)]/25 dark:ring-rose-400/25'
                            : 'border-[var(--border-default)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                              <span
                                className={`font-mono text-[10px] font-medium px-1.5 py-0.5 rounded border tabular-nums shrink-0 ${
                                  isSelected
                                    ? 'bg-[var(--accent-brand-soft)] border-[var(--accent-brand)]/30 text-[var(--accent-brand)] dark:text-rose-300 font-semibold'
                                    : 'bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-zinc-700 dark:text-zinc-300'
                                }`}
                              >
                                {b.code}
                              </span>
                              <span className="truncate">
                                {PROTEIN_LABELS[b.protein]} ·{' '}
                                {b.mode === 'desossa' ? 'Desossa' : 'Caixaria'}
                              </span>
                            </div>
                            <h3 className="text-[13px] font-semibold text-zinc-950 dark:text-zinc-50 mt-1.5 truncate">
                              {b.title}
                            </h3>
                          </div>
                          {batches.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setBatchPendingDelete(b)}
                              aria-label={`Remover lote ${b.title}`}
                              className="p-1 text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="mt-0.5 text-[11px] text-[var(--text-muted)] truncate">
                          {b.supplier} · {b.createdAt}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-2.5 text-xs">
                          <div>
                            <span className="block text-[11px] text-[var(--text-muted)]">
                              Entrada → Restante
                            </span>
                            <span className="font-mono font-medium text-zinc-950 dark:text-zinc-50 tabular-nums">
                              {item.entryWeightKg.toFixed(0)} → {item.remainingWeightKg.toFixed(1)}{' '}
                              kg
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[11px] text-[var(--text-muted)]">
                              Custo Real / kg
                            </span>
                            <span className="font-mono font-semibold text-[var(--accent-brand)] dark:text-rose-400 tabular-nums">
                              {formatBRL(item.averageRealCostPerKg)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[11px] text-[var(--text-muted)]">
                              Markup / Bruta
                            </span>
                            <span className="font-mono text-zinc-700 dark:text-zinc-300 tabular-nums">
                              {item.averageMarkupMultiplier.toFixed(2)}x ·{' '}
                              {formatPct(item.averageGrossMarginPercent)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[11px] text-[var(--text-muted)]">
                              Lucro Líquido
                            </span>
                            <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {formatBRL(item.totalProjectedNetProfit)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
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
                              className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-[var(--border-default)] bg-white dark:bg-[var(--surface-elevated)] text-zinc-600 dark:text-zinc-300 hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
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
                              className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-[var(--border-default)] bg-white dark:bg-[var(--surface-elevated)] text-zinc-600 dark:text-zinc-300 hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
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
                              className="h-7 px-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[var(--surface-elevated)] border border-[var(--border-default)] hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] rounded-md inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                            >
                              <FileText
                                className="w-3 h-3 text-[var(--accent-brand)] dark:text-rose-400"
                                aria-hidden="true"
                              />
                              PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectBatchAndInspect(b.id)}
                              className={`h-7 px-2.5 text-xs rounded-md border transition-colors whitespace-nowrap ${
                                isSelected
                                  ? 'font-semibold text-[var(--accent-brand)] dark:text-rose-300 bg-[var(--accent-brand-soft)] border-[var(--accent-brand)]/35 dark:border-rose-400/40'
                                  : 'font-medium text-zinc-800 dark:text-zinc-200 bg-[var(--surface-subtle)] border-[var(--border-hairline)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-default)]'
                              }`}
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overscroll-none bg-zinc-950/55 dark:bg-black/75 backdrop-blur-xs"
        >
          <div
            style={{ boxShadow: 'var(--shadow-popover)' }}
            className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col bg-[var(--surface-elevated)] border border-[var(--border-default)] rounded-xl overflow-hidden"
          >
            <div className="shrink-0 px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/25 flex items-center justify-center shrink-0">
                  <AlertTriangle
                    className="w-4 h-4 text-rose-700 dark:text-rose-400"
                    aria-hidden="true"
                  />
                </div>
                <h2
                  id="delete-batch-dialog-title"
                  className="font-display text-sm sm:text-base font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50"
                >
                  Confirmar exclusão do lote
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBatchPendingDelete(null)}
                aria-label="Cancelar exclusão"
                className="shrink-0 h-8 w-8 inline-flex items-center justify-center text-[var(--text-muted)] hover:text-zinc-950 dark:hover:text-zinc-50 rounded-lg hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3 text-xs">
              <p
                id="delete-batch-dialog-desc"
                className="text-[var(--text-secondary)] leading-relaxed"
              >
                Tem certeza de que deseja excluir permanentemente este lote e seus ajustes de precificação?
              </p>

              <div className="p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] space-y-1">
                <div className="font-semibold text-zinc-950 dark:text-zinc-50">
                  <span className="font-mono text-[var(--accent-brand)] dark:text-rose-400 mr-1.5">
                    {batchPendingDelete.code}
                  </span>
                  {batchPendingDelete.title}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {PROTEIN_LABELS[batchPendingDelete.protein]} ·{' '}
                  {batchPendingDelete.supplier || 'Fornecedor Padrão'} ·{' '}
                  {batchPendingDelete.entryWeightKg} kg
                </div>
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 bg-[var(--surface-subtle)]/70 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-end gap-2.5">
              <button
                ref={cancelDeleteBtnRef}
                type="button"
                onClick={() => setBatchPendingDelete(null)}
                className="h-9 px-4 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-lg shadow-2xs hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] transition-colors"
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
