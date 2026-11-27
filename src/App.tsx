import { useEffect, useMemo, useState } from 'react';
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
import { TopBar } from './components/TopBar';
import {
  DEFAULT_STORE_COST_SETTINGS,
  INITIAL_BATCHES,
  MEAT_TEMPLATES,
  getTemplateById,
} from './data/butcherResearchData';
import {
  KanbanStage,
  MainViewTab,
  MeatBatch,
  PricingStageTab,
  ProteinType,
  PurchaseMode,
} from './types/butcher';
import { calculateBatchPricing } from './utils/pricingEngine';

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
    } catch {
      // ignore
    }
  }, [batches]);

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

  const handleUpdateActiveBatch = (patch: Partial<MeatBatch>) => {
    setBatches((prev) =>
      prev.map((b) => (b.id === activeBatch.id ? { ...b, ...patch } : b))
    );
  };

  const handleChangeProtein = (protein: ProteinType) => {
    const firstMatch =
      MEAT_TEMPLATES.find((t) => t.protein === protein && t.mode === activeBatch.mode) ||
      MEAT_TEMPLATES.find((t) => t.protein === protein);
    if (firstMatch) {
      handleUpdateActiveBatch({
        protein: firstMatch.protein,
        mode: firstMatch.mode,
        templateId: firstMatch.id,
        title: firstMatch.name,
        entryWeightKg: firstMatch.defaultWeightKg,
        entryPricePerKg: firstMatch.defaultPricePerKg,
        cutOverrides: {},
      });
    }
  };

  const handleChangeMode = (mode: PurchaseMode) => {
    const firstMatch = MEAT_TEMPLATES.find(
      (t) => t.protein === activeBatch.protein && t.mode === mode
    );
    if (firstMatch) {
      handleUpdateActiveBatch({
        mode: firstMatch.mode,
        templateId: firstMatch.id,
        title: firstMatch.name,
        entryWeightKg: firstMatch.defaultWeightKg,
        entryPricePerKg: firstMatch.defaultPricePerKg,
        cutOverrides: {},
      });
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
    handleUpdateActiveBatch({
      cutOverrides: {},
      costSettings: { ...DEFAULT_STORE_COST_SETTINGS },
    });
  };

  const handleCreateBatch = (newBatch: MeatBatch) => {
    setBatches((prev) => [newBatch, ...prev]);
    setActiveBatchId(newBatch.id);
    setActiveTab('stages');
    setActiveStage(1);
  };

  const handleMoveKanbanStage = (batchId: string, nextStage: KanbanStage) => {
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, stage: nextStage } : b))
    );
  };

  const handleDeleteBatch = (batchId: string) => {
    setBatches((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((b) => b.id !== batchId);
      if (activeBatchId === batchId && filtered.length > 0) {
        setActiveBatchId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleSimulateTemplate = (templateId: string) => {
    const template = getTemplateById(templateId);
    handleUpdateActiveBatch({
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

  const handleJumpToCutInActiveBatch = (cutName: string) => {
    setCutSearchQuery(cutName);
    setActiveTab('stages');
  };

  const handleJumpToCutInTemplate = (templateId: string, cutName: string) => {
    const template = getTemplateById(templateId);
    handleUpdateActiveBatch({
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
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors">
      <TopBar
        activeTab={activeTab}
        activeStage={activeStage}
        activeBatchTitle={activeBatch.title}
        activeBatchCode={activeBatch.code}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onSelectTab={setActiveTab}
        onOpenNewBatch={() => setIsNewBatchOpen(true)}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
      />

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-6 items-start">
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
          onSelectBatch={setActiveBatchId}
          onChangeProtein={handleChangeProtein}
          onChangeMode={handleChangeMode}
          cutSearchQuery={cutSearchQuery}
          onChangeCutSearchQuery={setCutSearchQuery}
          onJumpToCutInActiveBatch={handleJumpToCutInActiveBatch}
          onJumpToCutInTemplate={handleJumpToCutInTemplate}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Right Visualization Area */}
        <main className="flex-1 min-w-0 space-y-5">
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
              onSelectBatch={(id) => setActiveBatchId(id)}
              onOpenStage={(stage) => {
                setActiveStage(stage);
                setActiveTab('stages');
              }}
              onOpenKanban={() => setActiveTab('kanban')}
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
            />
          )}

          {activeTab === 'kanban' && (
            <KanbanBoardView
              batches={batches}
              activeBatchId={activeBatch.id}
              proteinFilter={kanbanProteinFilter}
              onSelectBatchAndInspect={(id) => {
                setActiveBatchId(id);
                setActiveTab('stages');
                setActiveStage(2);
              }}
              onMoveStage={handleMoveKanbanStage}
              onDeleteBatch={handleDeleteBatch}
              onOpenNewBatch={() => setIsNewBatchOpen(true)}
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

      <footer className="border-t border-slate-200/80 dark:border-slate-800/90 bg-white/80 dark:bg-slate-900/70 mt-auto transition-colors">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>
            CorteCerto · Gestão e Precificação de Açougue (Bovinos, Suínos, Frango e Caixaria a Vácuo)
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
      />
    </div>
  );
}
