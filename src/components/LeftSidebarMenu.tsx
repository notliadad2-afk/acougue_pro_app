import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronRight,
  Kanban,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';
import {
  MEAT_TEMPLATES,
  PROTEIN_LABELS,
  getTemplateById,
} from '../data/butcherResearchData';
import {
  MainViewTab,
  MeatBatch,
  PricingStageTab,
  ProteinType,
  PurchaseMode,
} from '../types/butcher';
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap';
import { normalizeSearchText } from '../utils/pricingEngine';

export type DashboardSectionFilter = 'all' | 'kpis' | 'trend' | 'losses' | 'chart' | 'batches';
export type MarketModeFilter = 'all' | PurchaseMode;

interface LeftSidebarMenuProps {
  activeTab: MainViewTab;
  onSelectTab: (tab: MainViewTab) => void;
  dashboardSection: DashboardSectionFilter;
  onSelectDashboardSection: (section: DashboardSectionFilter) => void;
  activeStage: PricingStageTab;
  onSelectStage: (stage: PricingStageTab) => void;
  kanbanProteinFilter: 'all' | ProteinType;
  onSelectKanbanProteinFilter: (filter: 'all' | ProteinType) => void;
  marketProteinFilter: 'all' | ProteinType;
  onSelectMarketProteinFilter: (filter: 'all' | ProteinType) => void;
  marketModeFilter: MarketModeFilter;
  onSelectMarketModeFilter: (filter: MarketModeFilter) => void;
  activeBatch: MeatBatch;
  batches: MeatBatch[];
  onSelectBatch: (batchId: string) => void;
  onChangeProtein: (protein: ProteinType) => void;
  onChangeMode: (mode: PurchaseMode) => void;
  cutSearchQuery: string;
  onChangeCutSearchQuery: (query: string) => void;
  onJumpToCutInActiveBatch: (cutName: string) => void;
  onJumpToCutInTemplate: (templateId: string, cutName: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  fallbackReturnFocusRef?: React.RefObject<HTMLElement | null>;
}

const STAGE_OPTIONS: { id: PricingStageTab; label: string }[] = [
  { id: 1, label: '01. Preço de Entrada' },
  { id: 2, label: '02. Perdas e Rendimento' },
  { id: 3, label: '03. Preço de Markup' },
  { id: 4, label: '04. Margem Aplicada' },
  { id: 5, label: '05. Preço Final a Trabalhar' },
];

const DASHBOARD_OPTIONS: { id: DashboardSectionFilter; label: string }[] = [
  { id: 'all', label: 'Painel Completo' },
  { id: 'kpis', label: 'Indicadores (KPIs)' },
  { id: 'trend', label: 'Tendência (5 Finalizadas)' },
  { id: 'losses', label: 'Balanço de Perdas' },
  { id: 'chart', label: 'Gráfico Custo × Vitrine' },
  { id: 'batches', label: 'Lotes em Operação' },
];

export const LeftSidebarMenu: React.FC<LeftSidebarMenuProps> = ({
  activeTab,
  onSelectTab,
  dashboardSection,
  onSelectDashboardSection,
  activeStage,
  onSelectStage,
  kanbanProteinFilter,
  onSelectKanbanProteinFilter,
  marketProteinFilter,
  onSelectMarketProteinFilter,
  marketModeFilter,
  onSelectMarketModeFilter,
  activeBatch,
  batches,
  onSelectBatch,
  onChangeProtein,
  onChangeMode,
  cutSearchQuery,
  onChangeCutSearchQuery,
  onJumpToCutInActiveBatch,
  onJumpToCutInTemplate,
  mobileOpen,
  onCloseMobile,
  fallbackReturnFocusRef,
}) => {
  const [batchSelectorOpen, setBatchSelectorOpen] = useState(true);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const [showMobileScrollHint, setShowMobileScrollHint] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const collapseBtnRef = useRef<HTMLButtonElement | null>(null);
  const expandBtnRef = useRef<HTMLButtonElement | null>(null);
  const pendingDesktopFocusRef = useRef<'collapse' | 'expand' | null>(null);
  const mobileDrawerRef = useRef<HTMLElement | null>(null);
  const mobileDrawerCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileBatchSectionRef = useRef<HTMLDivElement | null>(null);
  const mobileBatchPanelRef = useRef<HTMLDivElement | null>(null);
  const mobileBatchToggleRef = useRef<HTMLButtonElement | null>(null);

  useDialogFocusTrap({
    isOpen: mobileOpen,
    containerRef: mobileDrawerRef,
    initialFocusRef: mobileDrawerCloseBtnRef,
    fallbackReturnFocusRef,
    onClose: onCloseMobile,
  });

  useEffect(() => {
    const action = pendingDesktopFocusRef.current;
    if (!action) return;
    pendingDesktopFocusRef.current = null;
    if (action === 'collapse' && desktopCollapsed) {
      expandBtnRef.current?.focus({ preventScroll: true });
    } else if (action === 'expand' && !desktopCollapsed) {
      collapseBtnRef.current?.focus({ preventScroll: true });
    }
  }, [desktopCollapsed]);

  const updateScrollHint = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || desktopCollapsed) {
      setShowScrollHint(false);
      return;
    }
    const remaining = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollHint(remaining > 14);
  }, [desktopCollapsed]);

  useEffect(() => {
    updateScrollHint();
    const el = scrollContainerRef.current;
    const handleResize = () => updateScrollHint();
    window.addEventListener('resize', handleResize);
    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateScrollHint());
      observer.observe(el);
      if (el.firstElementChild) {
        observer.observe(el.firstElementChild);
      }
    }
    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [
    updateScrollHint,
    activeTab,
    cutSearchQuery,
    batchSelectorOpen,
    desktopCollapsed,
    batches.length,
  ]);

  const updateMobileScrollHint = useCallback(() => {
    const el = mobileDrawerRef.current;
    if (!mobileOpen || !el) {
      setShowMobileScrollHint(false);
      return;
    }

    const remaining = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (remaining <= 14) {
      setShowMobileScrollHint(false);
      return;
    }

    const drawerRect = el.getBoundingClientRect();
    const controlsTarget = mobileBatchPanelRef.current ?? mobileBatchSectionRef.current;
    if (controlsTarget && drawerRect.height > 0) {
      const targetRect = controlsTarget.getBoundingClientRect();
      if (targetRect.height > 0) {
        const controlsBottomAccessible = targetRect.bottom <= drawerRect.bottom + 16;
        const visibleHeight =
          Math.min(targetRect.bottom, drawerRect.bottom) -
          Math.max(targetRect.top, drawerRect.top);
        const targetPinnedToTop =
          targetRect.top <= drawerRect.top + 72 && visibleHeight >= targetRect.height * 0.85;

        if (controlsBottomAccessible || targetPinnedToTop) {
          setShowMobileScrollHint(false);
          return;
        }
      }
    }

    setShowMobileScrollHint(true);
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) {
      setShowMobileScrollHint(false);
      return;
    }

    updateMobileScrollHint();
    const rafId = window.requestAnimationFrame(() => updateMobileScrollHint());
    const el = mobileDrawerRef.current;
    const handleResize = () => updateMobileScrollHint();
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateMobileScrollHint());
      observer.observe(el);
      if (el.firstElementChild) {
        observer.observe(el.firstElementChild);
      }
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [
    mobileOpen,
    updateMobileScrollHint,
    activeTab,
    cutSearchQuery,
    batchSelectorOpen,
    batches.length,
  ]);

  const selectAndClose = (fn: () => void) => {
    fn();
    onCloseMobile();
  };

  const searchResults = useMemo(() => {
    const norm = normalizeSearchText(cutSearchQuery);
    if (!norm) {
      return { activeMatches: [], otherMatches: [], totalOtherMatchesCount: 0 };
    }

    const activeTemplate = getTemplateById(activeBatch.templateId);
    const activeMatches = activeTemplate.cuts
      .filter((c) => normalizeSearchText(c.name).includes(norm))
      .map((c) => ({
        cutId: c.id,
        cutName: c.name,
        yieldPercent: c.yieldPercent,
      }));

    const otherMatches: {
      templateId: string;
      templateName: string;
      proteinLabel: string;
      modeLabel: string;
      cutId: string;
      cutName: string;
    }[] = [];

    MEAT_TEMPLATES.forEach((tpl) => {
      if (tpl.id === activeTemplate.id) return;
      tpl.cuts.forEach((c) => {
        if (normalizeSearchText(c.name).includes(norm)) {
          otherMatches.push({
            templateId: tpl.id,
            templateName: tpl.name,
            proteinLabel: PROTEIN_LABELS[tpl.protein],
            modeLabel: tpl.mode === 'desossa' ? 'Desossa' : 'Caixaria',
            cutId: c.id,
            cutName: c.name,
          });
        }
      });
    });

    return {
      activeMatches,
      otherMatches: otherMatches.slice(0, 6),
      totalOtherMatchesCount: otherMatches.length,
    };
  }, [cutSearchQuery, activeBatch.templateId]);

  const hiddenOtherMatchesCount = Math.max(
    0,
    searchResults.totalOtherMatchesCount - searchResults.otherMatches.length
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      if (cutSearchQuery.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        onChangeCutSearchQuery('');
      }
      return;
    }

    if (e.key === 'Enter') {
      if (searchResults.activeMatches.length > 0) {
        e.preventDefault();
        const firstActive = searchResults.activeMatches[0];
        selectAndClose(() => onJumpToCutInActiveBatch(firstActive.cutName));
      } else if (searchResults.otherMatches.length > 0) {
        e.preventDefault();
        const firstOther = searchResults.otherMatches[0];
        selectAndClose(() =>
          onJumpToCutInTemplate(firstOther.templateId, firstOther.cutName)
        );
      }
    }
  };

  const navItemHeaderClass = (isActive: boolean) =>
    `w-full px-2.5 py-2 flex items-center justify-between text-left text-[13px] font-medium rounded-lg transition-colors ${
      isActive
        ? 'bg-[var(--surface-subtle)] text-zinc-950 dark:text-white font-semibold ring-1 ring-[var(--border-hairline)]'
        : 'text-zinc-600 dark:text-zinc-300 hover:bg-[var(--surface-subtle)]/75 hover:text-zinc-950 dark:hover:text-white'
    }`;

  const navItemIconClass = (isActive: boolean) =>
    `w-4 h-4 shrink-0 transition-colors ${
      isActive
        ? 'text-[var(--accent-brand)] dark:text-rose-400'
        : 'text-zinc-400 dark:text-zinc-500'
    }`;

  const subOptionClass = (isSelected: boolean) =>
    `w-full px-2.5 py-1.5 text-left text-xs rounded-md transition-colors flex items-center justify-between ${
      isSelected
        ? 'bg-white dark:bg-[var(--surface-elevated)] text-zinc-950 dark:text-white font-semibold shadow-2xs ring-1 ring-[var(--border-default)]'
        : 'text-zinc-600 dark:text-zinc-400 hover:bg-[var(--surface-subtle)]/70 hover:text-zinc-950 dark:hover:text-zinc-100'
    }`;

  const renderMenuContent = (isDesktopRail: boolean) => {
    const scopePrefix = isDesktopRail ? 'desktop' : 'mobile';
    return (
    <div className="saas-card rounded-xl overflow-hidden flex flex-col divide-y divide-[var(--border-hairline)]">
      {/* Global Cut Search Bar */}
      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={isDesktopRail ? 'global-cut-search-desktop' : 'global-cut-search-mobile'}
            className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]"
          >
            Busca de Cortes
          </label>
          {isDesktopRail && (
            <button
              ref={collapseBtnRef}
              type="button"
              onClick={() => {
                pendingDesktopFocusRef.current = 'collapse';
                setDesktopCollapsed(true);
              }}
              aria-label="Recolher menu lateral"
              title="Recolher menu lateral"
              className="p-1 text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-[var(--surface-subtle)] rounded-md transition-colors"
            >
              <PanelLeftClose className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={isDesktopRail ? 'global-cut-search-desktop' : 'global-cut-search-mobile'}
            type="text"
            value={cutSearchQuery}
            onChange={(e) => onChangeCutSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Ex: picanha, acém, lombo..."
            className="w-full h-9 pl-8 pr-9 text-xs bg-[var(--surface-subtle)] border border-[var(--border-default)] hover:border-[var(--border-strong)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:bg-[var(--surface-card)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--accent-brand)] transition-colors"
          />
          {cutSearchQuery && (
            <button
              type="button"
              onClick={() => onChangeCutSearchQuery('')}
              aria-label="Limpar busca de corte"
              title="Limpar busca"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-white/10 transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {cutSearchQuery.trim().length > 0 && (
          <div className="pt-2.5 border-t border-[var(--border-hairline)] space-y-2 max-h-60 overflow-y-auto sidebar-scroll">
            {searchResults.activeMatches.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 px-1">
                  No lote ativo ({activeBatch.code})
                </div>
                {searchResults.activeMatches.map((m) => (
                  <button
                    key={`active-${m.cutId}`}
                    type="button"
                    onClick={() => selectAndClose(() => onJumpToCutInActiveBatch(m.cutName))}
                    className="w-full px-2.5 py-1.5 text-left text-xs rounded-md bg-[var(--accent-brand-soft)] hover:bg-[var(--accent-brand)]/15 dark:hover:bg-[var(--accent-brand)]/25 text-zinc-950 dark:text-zinc-100 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="font-medium truncate">{m.cutName}</span>
                    <span className="font-mono text-[11px] font-medium text-[var(--accent-brand)] dark:text-rose-400 shrink-0 tabular-nums">
                      {m.yieldPercent.toFixed(0)}%
                    </span>
                  </button>
                ))}
              </div>
            )}

            {searchResults.otherMatches.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-[var(--text-muted)] px-1">
                  Em outras peças / caixarias
                </div>
                {searchResults.otherMatches.map((m) => (
                  <button
                    key={`${m.templateId}-${m.cutId}`}
                    type="button"
                    onClick={() =>
                      selectAndClose(() => onJumpToCutInTemplate(m.templateId, m.cutName))
                    }
                    className="w-full px-2.5 py-1.5 text-left text-xs rounded-md bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-zinc-800 dark:text-zinc-200 transition-colors"
                  >
                    <div className="font-medium truncate">{m.cutName}</div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {m.proteinLabel} · {m.modeLabel} · {m.templateName}
                    </div>
                  </button>
                ))}
                {hiddenOtherMatchesCount > 0 && (
                  <p className="text-[11px] text-[var(--text-muted)] px-1 pt-0.5">
                    Exibindo 6 de {searchResults.totalOtherMatchesCount} cortes encontrados — digite mais para refinar.
                  </p>
                )}
              </div>
            )}

            {searchResults.activeMatches.length === 0 &&
              searchResults.otherMatches.length === 0 && (
                <p className="text-xs text-[var(--text-muted)] px-1 py-1">
                  Nenhum corte encontrado para "{cutSearchQuery}".
                </p>
              )}
          </div>
        )}
      </div>

      {/* Group 1: Main Workspace Navigation */}
      <nav aria-label="Módulos principais" className="p-2.5 space-y-1">
        <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
          Navegação
        </div>

        {/* Section 1: Visão Geral (Dashboard) */}
        <div>
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            aria-current={activeTab === 'dashboard' ? 'page' : undefined}
            aria-expanded={activeTab === 'dashboard'}
            aria-controls={
              activeTab === 'dashboard' ? `${scopePrefix}-nav-dashboard-panel` : undefined
            }
            className={navItemHeaderClass(activeTab === 'dashboard')}
          >
            <span className="inline-flex items-center gap-2.5">
              <BarChart3 className={navItemIconClass(activeTab === 'dashboard')} aria-hidden="true" />
              Visão Geral
            </span>
            {activeTab === 'dashboard' ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-50" aria-hidden="true" />
            )}
          </button>

          {activeTab === 'dashboard' && (
            <div
              id={`${scopePrefix}-nav-dashboard-panel`}
              className="mt-1 ml-3.5 pl-2.5 border-l border-[var(--border-hairline)] space-y-0.5 py-0.5"
            >
              {DASHBOARD_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-current={dashboardSection === opt.id ? 'true' : undefined}
                  onClick={() => selectAndClose(() => onSelectDashboardSection(opt.id))}
                  className={subOptionClass(dashboardSection === opt.id)}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: Etapas da Precificação */}
        <div>
          <button
            type="button"
            onClick={() => onSelectTab('stages')}
            aria-current={activeTab === 'stages' ? 'page' : undefined}
            aria-expanded={activeTab === 'stages'}
            aria-controls={activeTab === 'stages' ? `${scopePrefix}-nav-stages-panel` : undefined}
            className={navItemHeaderClass(activeTab === 'stages')}
          >
            <span className="inline-flex items-center gap-2.5">
              <Calculator className={navItemIconClass(activeTab === 'stages')} aria-hidden="true" />
              Etapas da Precificação
            </span>
            {activeTab === 'stages' ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-50" aria-hidden="true" />
            )}
          </button>

          {activeTab === 'stages' && (
            <div
              id={`${scopePrefix}-nav-stages-panel`}
              className="mt-1 ml-3.5 pl-2.5 border-l border-[var(--border-hairline)] space-y-0.5 py-0.5"
            >
              {STAGE_OPTIONS.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  aria-current={activeStage === stage.id ? 'step' : undefined}
                  onClick={() => selectAndClose(() => onSelectStage(stage.id))}
                  className={subOptionClass(activeStage === stage.id)}
                >
                  <span>{stage.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Section 3: Quadro Kanban */}
        <div>
          <button
            type="button"
            onClick={() => onSelectTab('kanban')}
            aria-current={activeTab === 'kanban' ? 'page' : undefined}
            aria-expanded={activeTab === 'kanban'}
            aria-controls={activeTab === 'kanban' ? `${scopePrefix}-nav-kanban-panel` : undefined}
            className={navItemHeaderClass(activeTab === 'kanban')}
          >
            <span className="inline-flex items-center gap-2.5">
              <Kanban className={navItemIconClass(activeTab === 'kanban')} aria-hidden="true" />
              Quadro Kanban
            </span>
            {activeTab === 'kanban' ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-50" aria-hidden="true" />
            )}
          </button>

          {activeTab === 'kanban' && (
            <div
              id={`${scopePrefix}-nav-kanban-panel`}
              role="group"
              aria-label="Filtrar Quadro Kanban por proteína"
              className="mt-1 ml-3.5 pl-2.5 border-l border-[var(--border-hairline)] space-y-0.5 py-0.5"
            >
              <button
                type="button"
                aria-pressed={kanbanProteinFilter === 'all'}
                onClick={() => selectAndClose(() => onSelectKanbanProteinFilter('all'))}
                className={subOptionClass(kanbanProteinFilter === 'all')}
              >
                <span>Todos os Lotes</span>
                <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  {batches.length}
                </span>
              </button>
              {([ProteinType.BOVINO, ProteinType.SUINO, ProteinType.FRANGO] as ProteinType[]).map(
                (prot) => {
                  const count = batches.filter((b) => b.protein === prot).length;
                  return (
                    <button
                      key={prot}
                      type="button"
                      aria-pressed={kanbanProteinFilter === prot}
                      onClick={() => selectAndClose(() => onSelectKanbanProteinFilter(prot))}
                      className={subOptionClass(kanbanProteinFilter === prot)}
                    >
                      <span>{PROTEIN_LABELS[prot]}</span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {count}
                      </span>
                    </button>
                  );
                }
              )}
            </div>
          )}
        </div>

        {/* Section 4: Tabela de Mercado */}
        <div>
          <button
            type="button"
            onClick={() => onSelectTab('market')}
            aria-current={activeTab === 'market' ? 'page' : undefined}
            aria-expanded={activeTab === 'market'}
            aria-controls={activeTab === 'market' ? `${scopePrefix}-nav-market-panel` : undefined}
            className={navItemHeaderClass(activeTab === 'market')}
          >
            <span className="inline-flex items-center gap-2.5">
              <BookOpen className={navItemIconClass(activeTab === 'market')} aria-hidden="true" />
              Tabela de Mercado
            </span>
            {activeTab === 'market' ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-50" aria-hidden="true" />
            )}
          </button>

          {activeTab === 'market' && (
            <div
              id={`${scopePrefix}-nav-market-panel`}
              className="mt-1 ml-3.5 pl-2.5 border-l border-[var(--border-hairline)] space-y-2 py-1"
            >
              <div
                role="group"
                aria-labelledby={`${scopePrefix}-market-protein-label`}
                className="space-y-0.5"
              >
                <div
                  id={`${scopePrefix}-market-protein-label`}
                  className="px-2 text-[11px] font-medium text-[var(--text-muted)]"
                >
                  Por Proteína
                </div>
                <button
                  type="button"
                  aria-pressed={marketProteinFilter === 'all'}
                  onClick={() => selectAndClose(() => onSelectMarketProteinFilter('all'))}
                  className={subOptionClass(marketProteinFilter === 'all')}
                >
                  <span>Todas as Proteínas</span>
                </button>
                {([ProteinType.BOVINO, ProteinType.SUINO, ProteinType.FRANGO] as ProteinType[]).map(
                  (prot) => (
                    <button
                      key={prot}
                      type="button"
                      aria-pressed={marketProteinFilter === prot}
                      onClick={() => selectAndClose(() => onSelectMarketProteinFilter(prot))}
                      className={subOptionClass(marketProteinFilter === prot)}
                    >
                      <span>{PROTEIN_LABELS[prot]}</span>
                    </button>
                  )
                )}
              </div>

              <div
                role="group"
                aria-labelledby={`${scopePrefix}-market-mode-label`}
                className="space-y-0.5 pt-1.5 border-t border-[var(--border-hairline)]"
              >
                <div
                  id={`${scopePrefix}-market-mode-label`}
                  className="px-2 text-[11px] font-medium text-[var(--text-muted)]"
                >
                  Por Modalidade
                </div>
                <button
                  type="button"
                  aria-pressed={marketModeFilter === 'all'}
                  onClick={() => selectAndClose(() => onSelectMarketModeFilter('all'))}
                  className={subOptionClass(marketModeFilter === 'all')}
                >
                  <span>Desossa + Caixaria</span>
                </button>
                <button
                  type="button"
                  aria-pressed={marketModeFilter === PurchaseMode.DESOSSA}
                  onClick={() => selectAndClose(() => onSelectMarketModeFilter(PurchaseMode.DESOSSA))}
                  className={subOptionClass(marketModeFilter === PurchaseMode.DESOSSA)}
                >
                  <span>Somente Desossa</span>
                </button>
                <button
                  type="button"
                  aria-pressed={marketModeFilter === PurchaseMode.CAIXARIA}
                  onClick={() => selectAndClose(() => onSelectMarketModeFilter(PurchaseMode.CAIXARIA))}
                  className={subOptionClass(marketModeFilter === PurchaseMode.CAIXARIA)}
                >
                  <span>Somente Caixaria (Vácuo)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Group 2: Proteína, Modalidade & Lote Ativo */}
      <div
        ref={isDesktopRail ? undefined : mobileBatchSectionRef}
        className="p-2.5 bg-[var(--surface-subtle)]/50"
      >
        <button
          ref={isDesktopRail ? undefined : mobileBatchToggleRef}
          type="button"
          onClick={() => setBatchSelectorOpen((v) => !v)}
          aria-expanded={batchSelectorOpen}
          aria-controls={isDesktopRail ? 'batch-selector-panel-desktop' : 'batch-selector-panel-mobile'}
          className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-[var(--surface-hover)]/75 rounded-lg transition-colors"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 shrink-0 text-[var(--accent-brand)] dark:text-rose-400" aria-hidden="true" />
            <span className="truncate">Tipo de Carne &amp; Lote</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] shrink-0">
            <span>{batchSelectorOpen ? 'Recolher' : 'Expandir'}</span>
            {batchSelectorOpen ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
          </span>
        </button>

        {!batchSelectorOpen && (
          <button
            type="button"
            onClick={() => setBatchSelectorOpen(true)}
            className="mt-1.5 w-full px-2.5 py-2 text-left rounded-lg bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:border-[var(--border-default)] transition-colors"
          >
            <div className="text-[11px] font-mono font-medium text-zinc-800 dark:text-zinc-200 truncate">
              {activeBatch.code} · {PROTEIN_LABELS[activeBatch.protein]} ·{' '}
              {activeBatch.mode === PurchaseMode.DESOSSA ? 'Desossa' : 'Caixaria'}
            </div>
            <div className="text-[11px] text-[var(--accent-brand)] dark:text-rose-400 mt-0.5 font-medium">
              Mostrar controles do lote
            </div>
          </button>
        )}

        {batchSelectorOpen && (
          <div
            ref={isDesktopRail ? undefined : mobileBatchPanelRef}
            id={isDesktopRail ? 'batch-selector-panel-desktop' : 'batch-selector-panel-mobile'}
            className="mt-2 px-1 space-y-2.5"
          >
            {/* Protein Segmented Control */}
            <div className="space-y-1">
              <div
                id={`${scopePrefix}-batch-protein-label`}
                className="text-[11px] font-medium text-[var(--text-muted)]"
              >
                Proteína do lote ({activeBatch.code})
              </div>
              <div
                role="group"
                aria-labelledby={`${scopePrefix}-batch-protein-label`}
                className="grid grid-cols-3 gap-1 p-1 bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg"
              >
                {([ProteinType.BOVINO, ProteinType.SUINO, ProteinType.FRANGO] as ProteinType[]).map(
                  (prot) => {
                    const isSelected = activeBatch.protein === prot;
                    return (
                      <button
                        key={prot}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onChangeProtein(prot)}
                        className={`py-1.5 px-1.5 text-xs font-medium rounded-md transition-all ${
                          isSelected
                            ? 'bg-white dark:bg-[var(--surface-elevated)] text-zinc-950 dark:text-white shadow-2xs ring-1 ring-[var(--border-hairline)] font-semibold'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                        }`}
                      >
                        {PROTEIN_LABELS[prot]}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Mode Buttons */}
            <div className="space-y-1">
              <div
                id={`${scopePrefix}-batch-mode-label`}
                className="text-[11px] font-medium text-[var(--text-muted)]"
              >
                Modalidade do lote ({activeBatch.code})
              </div>
              <div
                role="group"
                aria-labelledby={`${scopePrefix}-batch-mode-label`}
                className="grid grid-cols-1 gap-1 p-1 bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg"
              >
                <button
                  type="button"
                  aria-pressed={activeBatch.mode === PurchaseMode.DESOSSA}
                  onClick={() => onChangeMode(PurchaseMode.DESOSSA)}
                  className={`py-1.5 px-2.5 text-left text-xs font-medium rounded-md transition-all ${
                    activeBatch.mode === PurchaseMode.DESOSSA
                      ? 'bg-white dark:bg-[var(--surface-elevated)] text-zinc-950 dark:text-white shadow-2xs ring-1 ring-[var(--border-hairline)] font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                  }`}
                >
                  Desossa (Carcaça / Quarto)
                </button>
                <button
                  type="button"
                  aria-pressed={activeBatch.mode === PurchaseMode.CAIXARIA}
                  onClick={() => onChangeMode(PurchaseMode.CAIXARIA)}
                  className={`py-1.5 px-2.5 text-left text-xs font-medium rounded-md transition-all ${
                    activeBatch.mode === PurchaseMode.CAIXARIA
                      ? 'bg-white dark:bg-[var(--surface-elevated)] text-zinc-950 dark:text-white shadow-2xs ring-1 ring-[var(--border-hairline)] font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                  }`}
                >
                  Caixaria (Embalada a Vácuo)
                </button>
              </div>
            </div>

            {/* Saved Batches Quick Switch */}
            <div className="space-y-1.5 pt-2.5 border-t border-[var(--border-hairline)]">
              <div
                id={`${scopePrefix}-batch-list-label`}
                className="text-[11px] font-medium text-[var(--text-muted)]"
              >
                Lote Selecionado ({batches.length})
              </div>
              <div
                role="group"
                aria-labelledby={`${scopePrefix}-batch-list-label`}
                className="space-y-1 max-h-36 overflow-y-auto sidebar-scroll pr-1"
              >
                {batches.map((b) => {
                  const isCurrent = b.id === activeBatch.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      aria-current={isCurrent ? 'true' : undefined}
                      onClick={() => selectAndClose(() => onSelectBatch(b.id))}
                      className={`w-full px-2.5 py-1.5 text-left rounded-lg text-xs transition-colors ${
                        isCurrent
                          ? 'bg-[var(--surface-card)] ring-1 ring-[var(--accent-brand)]/40 dark:ring-rose-400/45 text-zinc-950 dark:text-white font-semibold shadow-2xs'
                          : 'text-zinc-700 dark:text-zinc-300 hover:bg-[var(--surface-card)]/85 hover:ring-1 hover:ring-[var(--border-hairline)]'
                      }`}
                    >
                      <div className="truncate">{b.title}</div>
                      <div className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                        <span
                          className={
                            isCurrent
                              ? 'text-[var(--accent-brand)] dark:text-rose-400 font-semibold'
                              : undefined
                          }
                        >
                          {b.code}
                        </span>{' '}
                        · {b.entryWeightKg} kg
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Left Sidebar (Expanded or Collapsed Rail) */}
      <aside
        aria-label="Menu lateral de navegação e opções"
        className={`hidden lg:block lg:self-stretch shrink-0 transition-all duration-200 ${
          desktopCollapsed ? 'w-14' : 'w-[276px]'
        }`}
      >
        <div className="sticky top-[4.5rem]">
          <div
            ref={scrollContainerRef}
            onScroll={updateScrollHint}
            className="max-h-[calc(100vh-5.5rem)] overflow-y-auto overscroll-contain sidebar-scroll pr-1"
          >
            {desktopCollapsed ? (
              <div className="saas-card rounded-xl p-2 flex flex-col items-center gap-1.5">
                <button
                  ref={expandBtnRef}
                  type="button"
                  onClick={() => {
                    pendingDesktopFocusRef.current = 'expand';
                    setDesktopCollapsed(false);
                  }}
                  aria-label="Expandir menu lateral"
                  title="Expandir menu lateral"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                </button>
                <div className="w-6 h-px bg-[var(--border-hairline)] my-0.5" />
                {(
                  [
                    { id: 'dashboard', label: 'Visão Geral', Icon: BarChart3 },
                    { id: 'stages', label: 'Etapas da Precificação', Icon: Calculator },
                    { id: 'kanban', label: 'Quadro Kanban', Icon: Kanban },
                    { id: 'market', label: 'Tabela de Mercado', Icon: BookOpen },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectTab(id)}
                      aria-label={label}
                      aria-current={isActive ? 'page' : undefined}
                      title={label}
                      className={`w-9 h-9 inline-flex items-center justify-center rounded-lg transition-colors ${
                        isActive
                          ? 'bg-[var(--surface-subtle)] text-[var(--accent-brand)] dark:text-rose-400 ring-1 ring-[var(--border-default)]'
                          : 'text-zinc-500 dark:text-zinc-400 hover:bg-[var(--surface-subtle)] hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            ) : (
              renderMenuContent(true)
            )}
          </div>

          {!desktopCollapsed && showScrollHint && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-6 pb-2 px-2 flex justify-center rounded-b-xl bg-gradient-to-t from-[var(--surface-canvas)] via-[var(--surface-canvas)]/92 to-transparent">
              <button
                type="button"
                onClick={() => {
                  scrollContainerRef.current?.scrollTo({
                    top: scrollContainerRef.current.scrollHeight,
                    behavior: 'smooth',
                  });
                }}
                className="pointer-events-auto h-7 px-2.5 rounded-lg text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 bg-[var(--surface-elevated)] border border-[var(--border-default)] shadow-sm hover:border-[var(--accent-brand)] hover:text-[var(--accent-brand)] dark:hover:text-rose-400 inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Controles do lote abaixo</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-zinc-950/55 dark:bg-black/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            ref={mobileDrawerRef}
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-drawer-title"
            tabIndex={-1}
            onScroll={updateMobileScrollHint}
            style={{ boxShadow: 'var(--shadow-popover)' }}
            className="relative z-50 w-76 max-w-[86vw] bg-[var(--surface-canvas)] h-full overflow-y-auto overscroll-contain border-r border-[var(--border-hairline)]"
          >
            <div className="p-3 space-y-3">
              <div className="px-2 py-1.5 flex items-center justify-between">
                <span
                  id="mobile-drawer-title"
                  className="font-display text-sm font-semibold text-zinc-950 dark:text-zinc-100"
                >
                  Menu de Navegação
                </span>
                <button
                  ref={mobileDrawerCloseBtnRef}
                  type="button"
                  onClick={onCloseMobile}
                  className="h-8 px-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/10 rounded-lg transition-colors"
                >
                  Fechar
                </button>
              </div>
              {renderMenuContent(false)}
            </div>

            {showMobileScrollHint && (
              <div className="pointer-events-none sticky inset-x-0 bottom-0 z-10 -mt-14 pt-4 pb-3 px-3 flex justify-center bg-gradient-to-t from-[var(--surface-canvas)] via-[var(--surface-canvas)]/92 to-transparent">
                <button
                  type="button"
                  onClick={(e) => {
                    const isKeyboardActivation = e.detail === 0;
                    const drawer = mobileDrawerRef.current;
                    const section = mobileBatchSectionRef.current;
                    if (drawer && section) {
                      const drawerRect = drawer.getBoundingClientRect();
                      const sectionRect = section.getBoundingClientRect();
                      const targetTop =
                        drawer.scrollTop + (sectionRect.top - drawerRect.top) - 12;
                      drawer.scrollTo({
                        top: Math.max(0, targetTop),
                        behavior: 'smooth',
                      });
                    } else {
                      drawer?.scrollTo({
                        top: drawer.scrollHeight,
                        behavior: 'smooth',
                      });
                    }
                    if (isKeyboardActivation) {
                      mobileBatchToggleRef.current?.focus({ preventScroll: true });
                    }
                  }}
                  className="pointer-events-auto h-7 px-2.5 rounded-lg text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 bg-[var(--surface-elevated)] border border-[var(--border-default)] shadow-sm hover:border-[var(--accent-brand)] hover:text-[var(--accent-brand)] dark:hover:text-rose-400 inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Controles do lote abaixo</span>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
};
