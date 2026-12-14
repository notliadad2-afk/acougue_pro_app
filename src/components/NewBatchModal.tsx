import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  DEFAULT_STORE_COST_SETTINGS,
  MEAT_TEMPLATES,
  PROTEIN_LABELS,
} from '../data/butcherResearchData';
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap';
import {
  KanbanStage,
  MeatBatch,
  ProteinType,
  PurchaseMode,
} from '../types/butcher';
import { formatBRL } from '../utils/pricingEngine';

interface NewBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateBatch: (batch: MeatBatch) => void;
  fallbackReturnFocusRef?: React.RefObject<HTMLElement | null>;
}

export const NewBatchModal: React.FC<NewBatchModalProps> = ({
  isOpen,
  onClose,
  onCreateBatch,
  fallbackReturnFocusRef,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const firstProteinBtnRef = useRef<HTMLButtonElement>(null);
  const initialTemplate = MEAT_TEMPLATES[0];
  const [protein, setProtein] = useState<ProteinType>(ProteinType.BOVINO);
  const [mode, setMode] = useState<PurchaseMode>(PurchaseMode.DESOSSA);
  const [templateId, setTemplateId] = useState<string>(initialTemplate.id);
  const [title, setTitle] = useState<string>(initialTemplate.name);
  const [supplier, setSupplier] = useState<string>('');
  const [entryWeightInput, setEntryWeightInput] = useState<string>(
    String(initialTemplate.defaultWeightKg)
  );
  const [entryPriceInput, setEntryPriceInput] = useState<string>(
    String(initialTemplate.defaultPricePerKg)
  );
  const [stage, setStage] = useState<KanbanStage>(KanbanStage.ENTRADA);

  useEffect(() => {
    if (!isOpen) return;
    const defaultTpl = MEAT_TEMPLATES[0];
    setProtein(ProteinType.BOVINO);
    setMode(PurchaseMode.DESOSSA);
    setTemplateId(defaultTpl.id);
    setTitle(defaultTpl.name);
    setSupplier('');
    setEntryWeightInput(String(defaultTpl.defaultWeightKg));
    setEntryPriceInput(String(defaultTpl.defaultPricePerKg));
    setStage(KanbanStage.ENTRADA);
  }, [isOpen]);

  useDialogFocusTrap({
    isOpen,
    containerRef: modalRef,
    initialFocusRef: firstProteinBtnRef,
    fallbackReturnFocusRef,
    onClose,
  });

  if (!isOpen) return null;

  const matchingTemplates = MEAT_TEMPLATES.filter(
    (t) => t.protein === protein && t.mode === mode
  );

  const handleProteinOrMode = (nextProt: ProteinType, nextMode: PurchaseMode) => {
    setProtein(nextProt);
    setMode(nextMode);
    const match =
      MEAT_TEMPLATES.find((t) => t.protein === nextProt && t.mode === nextMode) ||
      MEAT_TEMPLATES.find((t) => t.protein === nextProt);
    if (match) {
      setTemplateId(match.id);
      setTitle(match.name);
      setEntryWeightInput(String(match.defaultWeightKg));
      setEntryPriceInput(String(match.defaultPricePerKg));
    }
  };

  const handleSelectTemplate = (id: string) => {
    setTemplateId(id);
    const t = MEAT_TEMPLATES.find((item) => item.id === id);
    if (t) {
      setTitle(t.name);
      setEntryWeightInput(String(t.defaultWeightKg));
      setEntryPriceInput(String(t.defaultPricePerKg));
    }
  };

  const parsedWeightRaw = parseFloat(entryWeightInput.replace(',', '.'));
  const parsedPriceRaw = parseFloat(entryPriceInput.replace(',', '.'));
  const previewWeight = Number.isFinite(parsedWeightRaw) && parsedWeightRaw > 0 ? parsedWeightRaw : 0;
  const previewPrice = Number.isFinite(parsedPriceRaw) && parsedPriceRaw > 0 ? parsedPriceRaw : 0;
  const previewInvestment = previewWeight * previewPrice;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const randomNum = Math.floor(108 + Math.random() * 890);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    const newBatch: MeatBatch = {
      id: `batch-${Date.now()}`,
      code: `LT-${randomNum}`,
      templateId,
      title: title.trim() || 'Novo Lote',
      protein,
      mode,
      supplier: supplier.trim() || 'Fornecedor Padrão',
      entryWeightKg: Math.max(0.5, previewWeight),
      entryPricePerKg: Math.max(0.5, previewPrice),
      stage,
      createdAt: `Hoje · ${hh}:${mm}`,
      costSettings: { ...DEFAULT_STORE_COST_SETTINGS },
      cutOverrides: {},
    };

    onCreateBatch(newBatch);
    onClose();
  };

  const fieldInputClass =
    'w-full h-9 px-3 text-[13px] bg-[var(--surface-card)] dark:bg-[var(--surface-subtle)] border border-[var(--border-default)] hover:border-[var(--border-strong)] rounded-lg text-zinc-950 dark:text-zinc-50 placeholder:text-[var(--text-muted)] shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--accent-brand)] disabled:opacity-50 disabled:cursor-not-allowed invalid:border-rose-500/70 transition-colors';

  return (
    <div
      ref={modalRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-batch-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overscroll-none bg-zinc-950/55 dark:bg-black/75 backdrop-blur-xs"
    >
      <div
        style={{ boxShadow: 'var(--shadow-popover)' }}
        className="w-full max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col bg-[var(--surface-elevated)] border border-[var(--border-default)] rounded-xl overflow-hidden"
      >
        <div className="shrink-0 flex items-start sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)]">
          <div className="min-w-0">
            <h2
              id="new-batch-modal-title"
              className="font-display text-base font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50"
            >
              Lançar Novo Lote de Carne
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Preencha os dados da nota para calcular rendimento e markup automaticamente
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="shrink-0 h-8 w-8 inline-flex items-center justify-center text-[var(--text-muted)] hover:text-zinc-950 dark:hover:text-zinc-50 rounded-lg hover:bg-[var(--surface-subtle)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <span
                  id="modal-protein-label"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  Proteína
                </span>
                <div
                  role="group"
                  aria-labelledby="modal-protein-label"
                  className="grid grid-cols-3 gap-1 p-1 bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg"
                >
                  {([ProteinType.BOVINO, ProteinType.SUINO, ProteinType.FRANGO] as ProteinType[]).map(
                    (p, index) => (
                      <button
                        key={p}
                        ref={index === 0 ? firstProteinBtnRef : undefined}
                        type="button"
                        aria-pressed={protein === p}
                        onClick={() => handleProteinOrMode(p, mode)}
                        className={`py-1.5 text-xs rounded-md transition-all ${
                          protein === p
                            ? 'bg-[var(--surface-card)] text-zinc-950 dark:text-zinc-50 shadow-2xs ring-1 ring-[var(--border-hairline)] font-semibold'
                            : 'text-[var(--text-muted)] font-medium hover:text-zinc-950 dark:hover:text-zinc-50'
                        }`}
                      >
                        {PROTEIN_LABELS[p]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <span
                  id="modal-mode-label"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  Modalidade
                </span>
                <div
                  role="group"
                  aria-labelledby="modal-mode-label"
                  className="grid grid-cols-2 gap-1 p-1 bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg"
                >
                  <button
                    type="button"
                    aria-pressed={mode === PurchaseMode.DESOSSA}
                    onClick={() => handleProteinOrMode(protein, PurchaseMode.DESOSSA)}
                    className={`py-1.5 text-xs rounded-md transition-all ${
                      mode === PurchaseMode.DESOSSA
                        ? 'bg-[var(--surface-card)] text-zinc-950 dark:text-zinc-50 shadow-2xs ring-1 ring-[var(--border-hairline)] font-semibold'
                        : 'text-[var(--text-muted)] font-medium hover:text-zinc-950 dark:hover:text-zinc-50'
                    }`}
                  >
                    Desossa
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === PurchaseMode.CAIXARIA}
                    onClick={() => handleProteinOrMode(protein, PurchaseMode.CAIXARIA)}
                    className={`py-1.5 text-xs rounded-md transition-all ${
                      mode === PurchaseMode.CAIXARIA
                        ? 'bg-[var(--surface-card)] text-zinc-950 dark:text-zinc-50 shadow-2xs ring-1 ring-[var(--border-hairline)] font-semibold'
                        : 'text-[var(--text-muted)] font-medium hover:text-zinc-950 dark:hover:text-zinc-50'
                    }`}
                  >
                    Caixaria
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-template-select"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Modelo Técnico de Rendimento <span className="text-[var(--accent-brand)] dark:text-rose-400">*</span>
              </label>
              <select
                id="modal-template-select"
                value={templateId}
                onChange={(e) => handleSelectTemplate(e.target.value)}
                className={fieldInputClass}
              >
                {matchingTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (Rendimento {t.totalYieldPercent.toFixed(0)}%)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-[var(--border-hairline)]">
              <div>
                <label
                  htmlFor="modal-batch-title"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  Identificação do Lote <span className="text-[var(--accent-brand)] dark:text-rose-400">*</span>
                </label>
                <input
                  id="modal-batch-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={fieldInputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="modal-batch-supplier"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  Frigorífico / Fornecedor
                </label>
                <input
                  id="modal-batch-supplier"
                  type="text"
                  placeholder="Ex: Frigorífico Boi Forte"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className={fieldInputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-3 border-t border-[var(--border-hairline)]">
              <div>
                <label
                  htmlFor="modal-batch-weight"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  Peso Entrada (kg) <span className="text-[var(--accent-brand)] dark:text-rose-400">*</span>
                </label>
                <input
                  id="modal-batch-weight"
                  type="text"
                  inputMode="decimal"
                  required
                  value={entryWeightInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^\d*([.,]\d*)?$/.test(val)) {
                      setEntryWeightInput(val);
                    }
                  }}
                  onBlur={() => {
                    if (!Number.isFinite(parsedWeightRaw) || parsedWeightRaw < 0.5) {
                      setEntryWeightInput('0.5');
                    } else {
                      setEntryWeightInput(String(parsedWeightRaw));
                    }
                  }}
                  className={`${fieldInputClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="modal-batch-price"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  Preço Nota (R$/kg) <span className="text-[var(--accent-brand)] dark:text-rose-400">*</span>
                </label>
                <input
                  id="modal-batch-price"
                  type="text"
                  inputMode="decimal"
                  required
                  value={entryPriceInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^\d*([.,]\d*)?$/.test(val)) {
                      setEntryPriceInput(val);
                    }
                  }}
                  onBlur={() => {
                    if (!Number.isFinite(parsedPriceRaw) || parsedPriceRaw < 0.5) {
                      setEntryPriceInput('0.5');
                    } else {
                      setEntryPriceInput(String(parsedPriceRaw));
                    }
                  }}
                  className={`${fieldInputClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="modal-batch-stage"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  Coluna Kanban
                </label>
                <select
                  id="modal-batch-stage"
                  value={stage}
                  onChange={(e) => setStage(e.target.value as KanbanStage)}
                  className={fieldInputClass}
                >
                  <option value={KanbanStage.ENTRADA}>1. Entrada</option>
                  <option value={KanbanStage.DESOSSA}>2. Desossa</option>
                  <option value={KanbanStage.PRECIFICACAO}>3. Precificação</option>
                  <option value={KanbanStage.VITRINE}>4. Vitrine</option>
                </select>
              </div>
            </div>

            <div className="px-3.5 py-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-medium text-zinc-800 dark:text-zinc-200">
                  Prévia do Investimento Bruto
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5">
                  {previewWeight.toFixed(1)} kg × {formatBRL(previewPrice)}/kg
                </div>
              </div>
              <div className="font-mono text-sm font-bold text-[var(--accent-brand)] dark:text-rose-400 tabular-nums whitespace-nowrap">
                {formatBRL(previewInvestment)}
              </div>
            </div>
          </div>

          <div className="shrink-0 px-5 sm:px-6 py-3.5 bg-[var(--surface-subtle)]/70 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-lg shadow-2xs hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-4 text-xs font-semibold text-white bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] rounded-lg shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Criar Lote e Calcular
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
