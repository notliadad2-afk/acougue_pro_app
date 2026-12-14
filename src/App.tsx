import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, X } from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { KanbanBoardView } from './components/KanbanBoardView';
import {
  DashboardSectionFilter,
  LeftSidebarMenu,
  MarketModeFilter,
} from './components/LeftSidebarMenu';
import { MarketReferenceView } from './components/MarketReferenceView';
import { NewBatchModal } from './components/NewBatchModal';
import { PricingStagesView } from './components/PricingStagesView';
import { QuickEntryBar } from './components/QuickEntryBar';
import { ToastContainer, ToastItem, ToastTone } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_STORE_COST_SETTINGS,
  INITIAL_BATCHES,
  MEAT_TEMPLATES,
  PROTEIN_LABELS,
  getTemplateById,
} from './data/butcherResearchData';
import { useDialogFocusTrap } from './hooks/useDialogFocusTrap';
import {
  KanbanStage,
  MainViewTab,
  MeatBatch,
  PricingStageTab,
  ProteinType,
  PurchaseMode,
} from './types/butcher';
import { calculateBatchPricing } from './utils/pricingEngine';

interface PendingBatchReplacement {
  actionLabel: string;
  targetDescription: string;
  changesSummary: string[];
  apply: () => void;
}

interface PendingBatchSwitch {
  targetBatchCode: string;
  targetBatchTitle: string;
  changesSummary: string[];
  apply: () => void;
}

const STORAGE_KEY_BATCHES = 'cortecerto_batches_v2';
const STORAGE_KEY_BATCHES_LEGACY = 'cortecerto_batches_v1';
const STORAGE_KEY_ACTIVE_ID = 'cortecerto_active_batch_v1';
const STORAGE_KEY_THEME = 'cortecerto_theme_v1';

export default function App() {
  const [batches, setBatches] = useState<MeatBatch[]>(() => {
    try {
      const savedV2 = localStorage.getItem(STORAGE_KEY_BATCHES);
      if (savedV2) {
        const parsed = JSON.parse(savedV2);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
      const savedLegacy = localStorage.getItem(STORAGE_KEY_BATCHES_LEGACY);
      if (savedLegacy) {
        const parsedLegacy = JSON.parse(savedLegacy);
        if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
          const existingIds = new Set(parsedLegacy.map((b: MeatBatch) => b.id));
          const missingHistorical = INITIAL_BATCHES.filter(
            (b) => b.id.startsWith('batch-hist-') && !existingIds.has(b.id)
          );
          return [...missingHistorical, ...parsedLegacy];
        }
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_BATCHES;
  });

  const [activeBatchId, setActiveBatchId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_KEY_ACTIVE_ID);
      if (savedId) return savedId;
    } catch {
      // ignore
    }
    return 'batch-1';
  });

  const [activeTab, setActiveTab] = useState<MainViewTab>('dashboard');
  const [dashboardSection, setDashboardSection] = useState<DashboardSectionFilter>('all');
  const [activeStage, setActiveStage] = useState<PricingStageTab>(2);
  const [kanbanProteinFilter, setKanbanProteinFilter] = useState<'all' | ProteinType>('all');
  const [marketProteinFilter, setMarketProteinFilter] = useState<'all' | ProteinType>('all');
  const [marketModeFilter, setMarketModeFilter] = useState<MarketModeFilter>('all');
  const [cutSearchQuery, setCutSearchQuery] = useState('');
  const [isNewBatchOpen, setIsNewBatchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingReplacement, setPendingReplacement] =
    useState<PendingBatchReplacement | null>(null);
  const [pendingBatchSwitch, setPendingBatchSwitch] =
    useState<PendingBatchSwitch | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<Map<number, number>>(new Map());
  const nextToastIdRef = useRef(1);
  const hasWarnedStorageErrorRef = useRef(false);
  const mainContentRef = useRef<HTMLElement>(null);
  const replaceDialogRef = useRef<HTMLDivElement>(null);
  const replaceCancelBtnRef = useRef<HTMLButtonElement>(null);
  const switchDialogRef = useRef<HTMLDivElement>(null);
  const switchContinueBtnRef = useRef<HTMLButtonElement>(null);

  const dismissToast = useCallback((id: number) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = nextToastIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    return () => {
      toastTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      toastTimersRef.current.clear();
    };
  }, []);

  useDialogFocusTrap({
    isOpen: Boolean(pendingReplacement),
    containerRef: replaceDialogRef,
    initialFocusRef: replaceCancelBtnRef,
    fallbackReturnFocusRef: mainContentRef,
    onClose: () => setPendingReplacement(null),
  });

  useDialogFocusTrap({
    isOpen: Boolean(pendingBatchSwitch),
    containerRef: switchDialogRef,
    initialFocusRef: switchContinueBtnRef,
    fallbackReturnFocusRef: mainContentRef,
    onClose: () => setPendingBatchSwitch(null),
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BATCHES, JSON.stringify(batches));
      hasWarnedStorageErrorRef.current = false;
    } catch {
      if (!hasWarnedStorageErrorRef.current) {
        hasWarnedStorageErrorRef.current = true;
        showToast(
          'Não foi possível salvar seus dados neste navegador. Suas alterações podem ser perdidas ao recarregar a página.',
          'info'
        );
      }
    }
  }, [batches, showToast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE_ID, activeBatchId);
    } catch {
      // ignore
    }
  }, [activeBatchId]);

  const activeBatch = useMemo(() => {
    return batches.find((b) => b.id === activeBatchId) || batches[0] || INITIAL_BATCHES[0];
  }, [batches, activeBatchId]);

  const activeSummary = useMemo(() => {
    return calculateBatchPricing(activeBatch);
  }, [activeBatch]);

  const getManualChangesForReplacement = useCallback((batch: MeatBatch): string[] => {
    const changes: string[] = [];
    const overrideCount = Object.keys(batch.cutOverrides).length;
    if (overrideCount > 0) {
      changes.push(
        overrideCount === 1
          ? '1 ajuste manual em corte (rendimento, margem ou preço)'
          : `${overrideCount} ajustes manuais em cortes (rendimento, margem ou preço)`
      );
    }
    const tpl = getTemplateById(batch.templateId);
    if (batch.entryWeightKg !== tpl.defaultWeightKg) {
      changes.push(`Peso de entrada alterado (${batch.entryWeightKg} kg)`);
    }
    if (batch.entryPricePerKg !== tpl.defaultPricePerKg) {
      changes.push(`Preço da nota alterado (R$ ${batch.entryPricePerKg.toFixed(2)}/kg)`);
    }
    return changes;
  }, []);

  const applyActiveBatchPatch = (patch: Partial<MeatBatch>) => {
    setBatches((prev) =>
      prev.map((b) => (b.id === activeBatch.id ? { ...b, ...patch } : b))
    );
  };

  const confirmReplaceIfModified = (
    actionLabel: string,
    targetDescription: string,
    apply: () => void
  ) => {
    const changesSummary = getManualChangesForReplacement(activeBatch);
    if (changesSummary.length > 0) {
      setPendingReplacement({
        actionLabel,
        targetDescription,
        changesSummary,
        apply,
      });
      return;
    }
    apply();
  };

  const handleSelectBatch = (nextBatchId: string, afterSelect?: () => void) => {
    if (nextBatchId === activeBatch.id) {
      afterSelect?.();
      return;
    }

    const targetBatch = batches.find((b) => b.id === nextBatchId);
    if (!targetBatch) return;

    const applySwitch = () => {
      setActiveBatchId(nextBatchId);
      afterSelect?.();
    };

    const changesSummary = getManualChangesForReplacement(activeBatch);
    if (changesSummary.length > 0) {
      setPendingBatchSwitch({
        targetBatchCode: targetBatch.code,
        targetBatchTitle: targetBatch.title,
        changesSummary,
        apply: applySwitch,
      });
      return;
    }

    applySwitch();
  };

  const handleUpdateActiveBatch = (patch: Partial<MeatBatch>) => {
    if (patch.templateId !== undefined && patch.templateId !== activeBatch.templateId) {
      const nextTpl = getTemplateById(patch.templateId);
      confirmReplaceIfModified(
        'Trocar peça/modelo do lote ativo',
        `O modelo "${nextTpl.name}" substituirá os dados de ${activeBatch.code} (${activeBatch.title}).`,
        () => applyActiveBatchPatch(patch)
      );
      return;
    }
    applyActiveBatchPatch(patch);
  };

  const handleChangeProtein = (protein: ProteinType) => {
    if (protein === activeBatch.protein) return;
    const firstMatch =
      MEAT_TEMPLATES.find((t) => t.protein === protein && t.mode === activeBatch.mode) ||
      MEAT_TEMPLATES.find((t) => t.protein === protein);
    if (firstMatch) {
      confirmReplaceIfModified(
        `Alterar proteína para ${PROTEIN_LABELS[protein]}`,
        `O modelo "${firstMatch.name}" substituirá o lote ativo ${activeBatch.code} (${activeBatch.title}).`,
        () =>
          applyActiveBatchPatch({
            protein: firstMatch.protein,
            mode: firstMatch.mode,
            templateId: firstMatch.id,
            title: firstMatch.name,
            entryWeightKg: firstMatch.defaultWeightKg,
            entryPricePerKg: firstMatch.defaultPricePerKg,
            cutOverrides: {},
          })
      );
    }
  };

  const handleChangeMode = (mode: PurchaseMode) => {
    if (mode === activeBatch.mode) return;
    const firstMatch = MEAT_TEMPLATES.find(
      (t) => t.protein === activeBatch.protein && t.mode === mode
    );
    if (firstMatch) {
      const modeLabel = mode === PurchaseMode.DESOSSA ? 'Desossa' : 'Caixaria';
      confirmReplaceIfModified(
        `Alterar modalidade para ${modeLabel}`,
        `O modelo "${firstMatch.name}" substituirá o lote ativo ${activeBatch.code} (${activeBatch.title}).`,
        () =>
          applyActiveBatchPatch({
            mode: firstMatch.mode,
            templateId: firstMatch.id,
            title: firstMatch.name,
            entryWeightKg: firstMatch.defaultWeightKg,
            entryPricePerKg: firstMatch.defaultPricePerKg,
            cutOverrides: {},
          })
      );
    }
  };

  const handleUpdateCutOverride = (
    cutId: string,
    patch: {
      customYieldPercent?: number;
      customNetMarginPercent?: number;
      customPracticedPricePerKg?: number;
    }
  ) => {
    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== activeBatch.id) return b;
        const currentCutOverride = b.cutOverrides[cutId] || {};
        return {
          ...b,
          cutOverrides: {
            ...b.cutOverrides,
            [cutId]: {
              ...currentCutOverride,
              ...patch,
            },
          },
        };
      })
    );
  };

  const handleResetOverrides = () => {
    applyActiveBatchPatch({
      cutOverrides: {},
      costSettings: { ...DEFAULT_STORE_COST_SETTINGS },
    });
    showToast(`Ajustes de ${activeBatch.code} restaurados ao padrão.`, 'success');
  };

  const handleCreateBatch = (newBatch: MeatBatch) => {
    const batchToAdd =
      newBatch.stage === KanbanStage.VITRINE && !newBatch.finalizedAt
        ? { ...newBatch, finalizedAt: new Date().toISOString() }
        : newBatch;
    setBatches((prev) => [batchToAdd, ...prev]);
    setActiveBatchId(batchToAdd.id);
    setActiveTab('stages');
    setActiveStage(1);
    showToast(`Lote ${batchToAdd.code} (${batchToAdd.title}) criado com sucesso.`, 'success');
  };

  const handleMoveKanbanStage = (batchId: string, nextStage: KanbanStage) => {
    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== batchId || b.stage === nextStage) return b;
        if (nextStage === KanbanStage.VITRINE) {
          return {
            ...b,
            stage: nextStage,
            finalizedAt: new Date().toISOString(),
          };
        }
        return { ...b, stage: nextStage };
      })
    );
  };

  const handleDeleteBatch = (batchId: string) => {
    const target = batches.find((b) => b.id === batchId);
    if (!target || batches.length <= 1) {
      if (batches.length <= 1) {
        showToast('Mantenha pelo menos 1 lote ativo no quadro.', 'info');
      }
      return;
    }
    setBatches((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((b) => b.id !== batchId);
      if (activeBatchId === batchId && filtered.length > 0) {
        setActiveBatchId(filtered[0].id);
      }
      return filtered;
    });
    showToast(`Lote ${target.code} (${target.title}) excluído.`, 'success');
  };

  const handleSimulateTemplate = (templateId: string) => {
    const template = getTemplateById(templateId);
    const applySimulation = () => {
      applyActiveBatchPatch({
        templateId: template.id,
        title: template.name,
        protein: template.protein,
        mode: template.mode,
        entryWeightKg: template.defaultWeightKg,
        entryPricePerKg: template.defaultPricePerKg,
        cutOverrides: {},
      });
      setActiveTab('stages');
      setActiveStage(2);
    };

    if (templateId === activeBatch.templateId && getManualChangesForReplacement(activeBatch).length === 0) {
      applySimulation();
      return;
    }

    confirmReplaceIfModified(
      'Simular modelo no lote ativo',
      `O modelo "${template.name}" substituirá os dados de ${activeBatch.code} (${activeBatch.title}).`,
      applySimulation
    );
  };

  const handleJumpToCutInActiveBatch = (cutName: string) => {
    setCutSearchQuery(cutName);
    setActiveTab('stages');
  };

  const handleJumpToCutInTemplate = (templateId: string, cutName: string) => {
    const template = getTemplateById(templateId);
    confirmReplaceIfModified(
      `Carregar peça com corte "${cutName}"`,
      `O modelo "${template.name}" substituirá o lote ativo ${activeBatch.code} (${activeBatch.title}).`,
      () => {
        applyActiveBatchPatch({
          templateId: template.id,
          title: template.name,
          protein: template.protein,
          mode: template.mode,
          entryWeightKg: template.defaultWeightKg,
          entryPricePerKg: template.defaultPricePerKg,
          cutOverrides: {},
        });
        setCutSearchQuery(cutName);
        setActiveTab('stages');
        setActiveStage(5);
      }
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors">
      <TopBar
        activeTab={activeTab}
        activeStage={activeStage}
        activeBatchTitle={activeBatch.title}
        activeBatchCode={activeBatch.code}
        isDark={isDark}
        mobileMenuOpen={mobileMenuOpen}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onSelectTab={setActiveTab}
        onOpenNewBatch={() => setIsNewBatchOpen(true)}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
      />

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex gap-5 lg:gap-6 items-start">
        {/* Left Navigation Menu: All Tabs & Sub-options as Clickable Buttons */}
        <LeftSidebarMenu
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          dashboardSection={dashboardSection}
          onSelectDashboardSection={setDashboardSection}
          activeStage={activeStage}
          onSelectStage={setActiveStage}
          kanbanProteinFilter={kanbanProteinFilter}
          onSelectKanbanProteinFilter={setKanbanProteinFilter}
          marketProteinFilter={marketProteinFilter}
          onSelectMarketProteinFilter={setMarketProteinFilter}
          marketModeFilter={marketModeFilter}
          onSelectMarketModeFilter={setMarketModeFilter}
          activeBatch={activeBatch}
          batches={batches}
          onSelectBatch={handleSelectBatch}
          onChangeProtein={handleChangeProtein}
          onChangeMode={handleChangeMode}
          cutSearchQuery={cutSearchQuery}
          onChangeCutSearchQuery={setCutSearchQuery}
          onJumpToCutInActiveBatch={handleJumpToCutInActiveBatch}
          onJumpToCutInTemplate={handleJumpToCutInTemplate}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          fallbackReturnFocusRef={mainContentRef}
        />

        {/* Right Visualization Area */}
        <main
          ref={mainContentRef}
          tabIndex={-1}
          className="flex-1 min-w-0 space-y-5 focus:outline-none"
        >
          {(activeTab === 'dashboard' || activeTab === 'stages') && (
            <QuickEntryBar
              activeBatch={activeBatch}
              summary={activeSummary}
              onUpdateBatch={handleUpdateActiveBatch}
              onResetOverrides={handleResetOverrides}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              summary={activeSummary}
              batches={batches}
              sectionFilter={dashboardSection}
              isDark={isDark}
              onSelectBatch={handleSelectBatch}
              onOpenStage={(stage) => {
                setActiveStage(stage);
                setActiveTab('stages');
              }}
              onOpenKanban={() => setActiveTab('kanban')}
              onNotify={showToast}
            />
          )}

          {activeTab === 'stages' && (
            <PricingStagesView
              summary={activeSummary}
              activeStage={activeStage}
              cutSearchQuery={cutSearchQuery}
              onClearCutSearch={() => setCutSearchQuery('')}
              onSelectTemplateFromSearch={(tplId) => handleSimulateTemplate(tplId)}
              onSelectStage={setActiveStage}
              onUpdateCutOverride={handleUpdateCutOverride}
              onResetOverrides={handleResetOverrides}
              onNotify={showToast}
            />
          )}

          {activeTab === 'kanban' && (
            <KanbanBoardView
              batches={batches}
              activeBatchId={activeBatch.id}
              proteinFilter={kanbanProteinFilter}
              onSelectBatchAndInspect={(id) =>
                handleSelectBatch(id, () => {
                  setActiveTab('stages');
                  setActiveStage(2);
                })
              }
              onMoveStage={handleMoveKanbanStage}
              onDeleteBatch={handleDeleteBatch}
              onOpenNewBatch={() => setIsNewBatchOpen(true)}
              onNotify={showToast}
            />
          )}

          {activeTab === 'market' && (
            <MarketReferenceView
              proteinFilter={marketProteinFilter}
              modeFilter={marketModeFilter}
              onSimulateTemplate={handleSimulateTemplate}
            />
          )}
        </main>
      </div>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--surface-card)]/75 mt-auto transition-colors">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-2">
            <span
              className="w-1.5 h-1.5 rounded-full bg-[var(--accent-brand)] shrink-0"
              aria-hidden="true"
            />
            <span>
              CorteCerto · Gestão e Precificação de Açougue (Bovinos, Suínos, Frango e Caixaria a Vácuo)
            </span>
          </span>
          <span>
            Cálculos automáticos baseados em médias técnicas de rendimento e margem de varejo
          </span>
        </div>
      </footer>

      <NewBatchModal
        isOpen={isNewBatchOpen}
        onClose={() => setIsNewBatchOpen(false)}
        onCreateBatch={handleCreateBatch}
        fallbackReturnFocusRef={mainContentRef}
      />

      {pendingReplacement && (
        <div
          ref={replaceDialogRef}
          tabIndex={-1}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="replace-batch-dialog-title"
          aria-describedby="replace-batch-dialog-desc"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setPendingReplacement(null);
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
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <AlertTriangle
                    className="w-4 h-4 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                </div>
                <h2
                  id="replace-batch-dialog-title"
                  className="font-display text-sm sm:text-base font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50"
                >
                  {pendingReplacement.actionLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPendingReplacement(null)}
                aria-label="Cancelar substituição"
                className="shrink-0 h-8 w-8 inline-flex items-center justify-center text-[var(--text-muted)] hover:text-zinc-950 dark:hover:text-zinc-50 rounded-lg hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3 text-xs">
              <p
                id="replace-batch-dialog-desc"
                className="text-[var(--text-secondary)] leading-relaxed"
              >
                {pendingReplacement.targetDescription} As alterações manuais abaixo serão perdidas:
              </p>

              <ul className="p-3 rounded-lg bg-amber-500/8 border border-amber-500/25 space-y-1 text-amber-900 dark:text-amber-200 list-disc list-inside">
                {pendingReplacement.changesSummary.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="shrink-0 px-5 py-3.5 bg-[var(--surface-subtle)]/70 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-end gap-2.5">
              <button
                ref={replaceCancelBtnRef}
                type="button"
                onClick={() => setPendingReplacement(null)}
                className="h-9 px-4 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-lg shadow-2xs hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const applyFn = pendingReplacement.apply;
                  setPendingReplacement(null);
                  applyFn();
                  showToast(`Modelo aplicado ao lote ${activeBatch.code}.`, 'info');
                }}
                className="h-9 px-4 text-xs font-semibold text-white bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] rounded-lg shadow-2xs transition-colors"
              >
                Confirmar Substituição
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingBatchSwitch && (
        <div
          ref={switchDialogRef}
          tabIndex={-1}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="switch-batch-dialog-title"
          aria-describedby="switch-batch-dialog-desc"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setPendingBatchSwitch(null);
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
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <ArrowLeftRight
                    className="w-4 h-4 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                </div>
                <h2
                  id="switch-batch-dialog-title"
                  className="font-display text-sm sm:text-base font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50"
                >
                  Confirmar troca de lote
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPendingBatchSwitch(null)}
                aria-label="Continuar no lote atual"
                className="shrink-0 h-8 w-8 inline-flex items-center justify-center text-[var(--text-muted)] hover:text-zinc-950 dark:hover:text-zinc-50 rounded-lg hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3 text-xs">
              <p
                id="switch-batch-dialog-desc"
                className="text-[var(--text-secondary)] leading-relaxed"
              >
                Você realizou alterações neste lote. Elas já foram salvas automaticamente. Deseja realmente abrir outro lote?
              </p>

              <div className="p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] space-y-1">
                <div className="text-zinc-700 dark:text-zinc-200">
                  <span className="font-medium">Lote atual:</span>{' '}
                  <span className="font-mono font-semibold text-zinc-950 dark:text-zinc-50">
                    {activeBatch.code}
                  </span>{' '}
                  · {activeBatch.title}
                </div>
                <div className="text-zinc-700 dark:text-zinc-200">
                  <span className="font-medium">Abrir lote:</span>{' '}
                  <span className="font-mono font-semibold text-[var(--accent-brand)] dark:text-rose-400">
                    {pendingBatchSwitch.targetBatchCode}
                  </span>{' '}
                  · {pendingBatchSwitch.targetBatchTitle}
                </div>
                <ul className="pt-1 text-[11px] text-[var(--text-muted)] list-disc list-inside space-y-0.5">
                  {pendingBatchSwitch.changesSummary.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 bg-[var(--surface-subtle)]/70 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-end gap-2.5">
              <button
                ref={switchContinueBtnRef}
                type="button"
                onClick={() => setPendingBatchSwitch(null)}
                className="h-9 px-4 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-lg shadow-2xs hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] transition-colors"
              >
                Continuar no lote atual
              </button>
              <button
                type="button"
                onClick={() => {
                  const applyFn = pendingBatchSwitch.apply;
                  setPendingBatchSwitch(null);
                  applyFn();
                }}
                className="h-9 px-4 text-xs font-semibold text-white bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] rounded-lg shadow-2xs transition-colors"
              >
                Trocar de lote
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
