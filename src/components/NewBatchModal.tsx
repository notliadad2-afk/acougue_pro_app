import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  DEFAULT_STORE_COST_SETTINGS,
  MEAT_TEMPLATES,
  PROTEIN_LABELS,
} from '../data/butcherResearchData';
import {
  KanbanStage,
  MeatBatch,
  ProteinType,
  PurchaseMode,
} from '../types/butcher';

interface NewBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateBatch: (batch: MeatBatch) => void;
}

export const NewBatchModal: React.FC<NewBatchModalProps> = ({
  isOpen,
  onClose,
  onCreateBatch,
}) => {
  const [protein, setProtein] = useState<ProteinType>(ProteinType.BOVINO);
  const [mode, setMode] = useState<PurchaseMode>(PurchaseMode.DESOSSA);
  const initialTemplate = MEAT_TEMPLATES[0];
  const [templateId, setTemplateId] = useState<string>(initialTemplate.id);
  const [title, setTitle] = useState<string>(initialTemplate.name);
  const [supplier, setSupplier] = useState<string>('Frigorífico Regional');
  const [entryWeightKg, setEntryWeightKg] = useState<number>(initialTemplate.defaultWeightKg);
  const [entryPricePerKg, setEntryPricePerKg] = useState<number>(initialTemplate.defaultPricePerKg);
  const [stage, setStage] = useState<KanbanStage>(KanbanStage.ENTRADA);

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
      setEntryWeightKg(match.defaultWeightKg);
      setEntryPricePerKg(match.defaultPricePerKg);
    }
  };

  const handleSelectTemplate = (id: string) => {
    setTemplateId(id);
    const t = MEAT_TEMPLATES.find((item) => item.id === id);
    if (t) {
      setTitle(t.name);
      setEntryWeightKg(t.defaultWeightKg);
      setEntryPricePerKg(t.defaultPricePerKg);
    }
  };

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
      entryWeightKg: Math.max(0.5, entryWeightKg),
      entryPricePerKg: Math.max(0.5, entryPricePerKg),
      stage,
      createdAt: `Hoje · ${hh}:${mm}`,
      costSettings: { ...DEFAULT_STORE_COST_SETTINGS },
      cutOverrides: {},
    };

    onCreateBatch(newBatch);
    onClose();
  };

  const fieldInputClass =
    'w-full h-9 px-3 text-[13px] bg-white dark:bg-slate-950/90 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700 dark:focus:border-red-400 transition-colors';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-batch-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/75 backdrop-blur-xs"
    >
      <div
        style={{ boxShadow: 'var(--shadow-popover)' }}
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2
              id="new-batch-modal-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Lançar Novo Lote de Carne
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Preencha os dados da nota para calcular rendimento e markup automaticamente
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="h-8 w-8 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Proteína
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                {([ProteinType.BOVINO, ProteinType.SUINO, ProteinType.FRANGO] as ProteinType[]).map(
                  (p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleProteinOrMode(p, mode)}
                      className={`py-1.5 text-xs font-medium rounded-md transition-all ${
                        protein === p
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {PROTEIN_LABELS[p]}
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Modalidade
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                <button
                  type="button"
                  onClick={() => handleProteinOrMode(protein, PurchaseMode.DESOSSA)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-all ${
                    mode === PurchaseMode.DESOSSA
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Desossa
                </button>
                <button
                  type="button"
                  onClick={() => handleProteinOrMode(protein, PurchaseMode.CAIXARIA)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-all ${
                    mode === PurchaseMode.CAIXARIA
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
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
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Modelo Técnico de Rendimento <span className="text-red-600">*</span>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="modal-batch-title"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Identificação do Lote <span className="text-red-600">*</span>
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
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Frigorífico / Fornecedor
              </label>
              <input
                id="modal-batch-supplier"
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className={fieldInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label
                htmlFor="modal-batch-weight"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Peso Entrada (kg) <span className="text-red-600">*</span>
              </label>
              <input
                id="modal-batch-weight"
                type="number"
                required
                min={0.5}
                step={0.5}
                value={entryWeightKg}
                onChange={(e) => setEntryWeightKg(parseFloat(e.target.value) || 0)}
                className={`${fieldInputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="modal-batch-price"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Preço Nota (R$/kg) <span className="text-red-600">*</span>
              </label>
              <input
                id="modal-batch-price"
                type="number"
                required
                min={0.5}
                step={0.1}
                value={entryPricePerKg}
                onChange={(e) => setEntryPricePerKg(parseFloat(e.target.value) || 0)}
                className={`${fieldInputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="modal-batch-stage"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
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

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-4 text-xs font-semibold text-white bg-red-700 dark:bg-red-600 rounded-lg shadow-2xs hover:bg-red-800 dark:hover:bg-red-500 transition-colors"
            >
              Criar Lote e Calcular
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
