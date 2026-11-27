import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronRight,
  Kanban,
  Layers,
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
}) => {
  const [batchSelectorOpen, setBatchSelectorOpen] = useState(true);

  const selectAndClose = (fn: () => void) => {
    fn();
    onCloseMobile();
  };

  const searchResults = useMemo(() => {
    const norm = normalizeSearchText(cutSearchQuery);
    if (!norm) return { activeMatches: [], otherMatches: [] };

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
    };
  }, [cutSearchQuery, activeBatch.templateId]);

  const renderMenuContent = () => (
    <div className="flex flex-col gap-2 p-3">
      {/* Global Cut Search Bar */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-2.5 space-y-2 transition-colors">
        <label
          htmlFor="global-cut-search"
          className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
        >
          Buscar Corte na Precificação
        </label>
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="global-cut-search"
            type="text"
            value={cutSearchQuery}
            onChange={(e) => onChangeCutSearchQuery(e.target.value)}
            placeholder="Ex: picanha, acém, lombo..."
            className="w-full h-9 pl-8 pr-7 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700 dark:focus:border-red-400"
          />
          {cutSearchQuery && (
            <button
              type="button"
              onClick={() => onChangeCutSearchQuery('')}
              aria-label="Limpar busca de corte"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {cutSearchQuery.trim().length > 0 && (
          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-2 max-h-60 overflow-y-auto">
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
                    className="w-full px-2.5 py-1.5 text-left text-xs rounded-lg bg-red-50/70 dark:bg-red-950/50 hover:bg-red-100/80 dark:hover:bg-red-900/60 text-slate-900 dark:text-slate-100 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="font-medium truncate">{m.cutName}</span>
                    <span className="font-mono text-[11px] text-red-700 dark:text-red-400 shrink-0">
                      {m.yieldPercent.toFixed(0)}%
                    </span>
                  </button>
                ))}
              </div>
            )}

            {searchResults.otherMatches.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1">
                  Em outras peças / caixarias
                </div>
                {searchResults.otherMatches.map((m) => (
                  <button
                    key={`${m.templateId}-${m.cutId}`}
                    type="button"
                    onClick={() =>
                      selectAndClose(() => onJumpToCutInTemplate(m.templateId, m.cutName))
                    }
                    className="w-full px-2.5 py-1.5 text-left text-xs rounded-lg bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors"
                  >
                    <div className="font-medium truncate">{m.cutName}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {m.proteinLabel} · {m.modeLabel} · {m.templateName}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {searchResults.activeMatches.length === 0 &&
              searchResults.otherMatches.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400 px-1 py-1">
                  Nenhum corte encontrado para "{cutSearchQuery}".
                </p>
              )}
          </div>
        )}
      </div>

      {/* Section 1: Visão Geral (Dashboard) */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
        <button
          type="button"
          onClick={() => {
            onSelectTab('dashboard');
          }}
          className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left text-sm font-semibold transition-colors ${
            activeTab === 'dashboard'
              ? 'bg-red-700 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <span className="inline-flex items-center gap-2.5">
            <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
            Visão Geral
          </span>
          {activeTab === 'dashboard' ? (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          )}
        </button>

        {activeTab === 'dashboard' && (
          <div className="p-2 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 space-y-1">
            {DASHBOARD_OPTIONS.map((opt) => {
              const isSelected = dashboardSection === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => selectAndClose(() => onSelectDashboardSection(opt.id))}
                  className={`w-full px-3 py-2 text-left text-xs font-medium rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/40 shadow-2xs font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Etapas da Precificação (5 stage buttons) */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
        <button
          type="button"
          onClick={() => {
            onSelectTab('stages');
          }}
          className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left text-sm font-semibold transition-colors ${
            activeTab === 'stages'
              ? 'bg-red-700 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <span className="inline-flex items-center gap-2.5">
            <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
            Etapas da Precificação
          </span>
          {activeTab === 'stages' ? (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          )}
        </button>

        {activeTab === 'stages' && (
          <div className="p-2 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 space-y-1">
            {STAGE_OPTIONS.map((stage) => {
              const isSelected = activeStage === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => selectAndClose(() => onSelectStage(stage.id))}
                  className={`w-full px-3 py-2 text-left text-xs font-medium rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/40 shadow-2xs font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {stage.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 3: Quadro Kanban */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
        <button
          type="button"
          onClick={() => {
            onSelectTab('kanban');
          }}
          className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left text-sm font-semibold transition-colors ${
            activeTab === 'kanban'
              ? 'bg-red-700 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <span className="inline-flex items-center gap-2.5">
            <Kanban className="w-4 h-4 shrink-0" aria-hidden="true" />
            Quadro Kanban
          </span>
          {activeTab === 'kanban' ? (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          )}
        </button>

        {activeTab === 'kanban' && (
          <div className="p-2 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 space-y-1">
            <button
              type="button"
              onClick={() => selectAndClose(() => onSelectKanbanProteinFilter('all'))}
              className={`w-full px-3 py-2 text-left text-xs font-medium rounded-lg transition-colors flex items-center justify-between ${
                kanbanProteinFilter === 'all'
                  ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/40 shadow-2xs font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Todos os Lotes</span>
              <span className="font-mono text-slate-500 dark:text-slate-400">{batches.length}</span>
            </button>
            {([ProteinType.BOVINO, ProteinType.SUINO, ProteinType.FRANGO] as ProteinType[]).map(
              (prot) => {
                const count = batches.filter((b) => b.protein === prot).length;
                const isSelected = kanbanProteinFilter === prot;
                return (
                  <button
                    key={prot}
                    type="button"
                    onClick={() => selectAndClose(() => onSelectKanbanProteinFilter(prot))}
                    className={`w-full px-3 py-2 text-left text-xs font-medium rounded-lg transition-colors flex items-center justify-between ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/40 shadow-2xs font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>{PROTEIN_LABELS[prot]}</span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">{count}</span>
                  </button>
                );
              }
            )}
          </div>
        )}
      </div>

      {/* Section 4: Tabela de Mercado */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
        <button
          type="button"
          onClick={() => {
            onSelectTab('market');
          }}
          className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left text-sm font-semibold transition-colors ${
            activeTab === 'market'
              ? 'bg-red-700 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <span className="inline-flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            Tabela de Mercado
          </span>
          {activeTab === 'market' ? (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          )}
        </button>

        {activeTab === 'market' && (
          <div className="p-2 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="space-y-1">
              <div className="px-2 pt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Por Proteína
              </div>
              <button
                type="button"
                onClick={() => selectAndClose(() => onSelectMarketProteinFilter('all'))}
                className={`w-full px-3 py-1.5 text-left text-xs font-medium rounded-lg transition-colors ${
                  marketProteinFilter === 'all'
                    ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/40 shadow-2xs font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70'
                }`}
              >
                Todas as Proteínas
              </button>
              {([ProteinType.BOVINO, ProteinType.SUINO, ProteinType.FRANGO] as ProteinType[]).map(
                (prot) => (
                  <button
                    key={prot}
                    type="button"
                    onClick={() => selectAndClose(() => onSelectMarketProteinFilter(prot))}
                    className={`w-full px-3 py-1.5 text-left text-xs font-medium rounded-lg transition-colors ${
                      marketProteinFilter === prot
                        ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/40 shadow-2xs font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70'
                    }`}
                  >
                    {PROTEIN_LABELS[prot]}
                  </button>
                )
              )}
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="px-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Por Modalidade
              </div>
              <button
                type="button"
                onClick={() => selectAndClose(() => onSelectMarketModeFilter('all'))}
                className={`w-full px-3 py-1.5 text-left text-xs font-medium rounded-lg transition-colors ${
                  marketModeFilter === 'all'
                    ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/40 shadow-2xs font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70'
                }`}
              >
                Desossa + Caixaria
              </button>
              <button
                type="button"
                onClick={() => selectAndClose(() => onSelectMarketModeFilter(PurchaseMode.DESOSSA))}
                className={`w-full px-3 py-1.5 text-left text-xs font-medium rounded-lg transition-colors ${
                  marketModeFilter === PurchaseMode.DESOSSA
                    ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/40 shadow-2xs font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70'
                }`}
              >
                Somente Desossa
              </button>
              <button
                type="button"
                onClick={() => selectAndClose(() => onSelectMarketModeFilter(PurchaseMode.CAIXARIA))}
                className={`w-full px-3 py-1.5 text-left text-xs font-medium rounded-lg transition-colors ${
                  marketModeFilter === PurchaseMode.CAIXARIA
                    ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/40 shadow-2xs font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/70'
                }`}
              >
                Somente Caixaria (Vácuo)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Section 5: Proteína, Modalidade & Lote Ativo Selector */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
        <button
          type="button"
          onClick={() => setBatchSelectorOpen((v) => !v)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <span className="inline-flex items-center gap-2.5">
            <Layers className="w-4 h-4 shrink-0 text-slate-600 dark:text-slate-400" aria-hidden="true" />
            Tipo de Carne &amp; Lote
          </span>
          {batchSelectorOpen ? (
            <ChevronDown className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          )}
        </button>

        {batchSelectorOpen && (
          <div className="p-2.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 space-y-3">
            {/* Protein Buttons */}
            <div className="space-y-1">
              <div className="px-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Proteína do Cálculo
              </div>
              <div className="grid grid-cols-3 gap-1">
                {([ProteinType.BOVINO, ProteinType.SUINO, ProteinType.FRANGO] as ProteinType[]).map(
                  (prot) => {
                    const isSelected = activeBatch.protein === prot;
                    return (
                      <button
                        key={prot}
                        type="button"
                        onClick={() => onChangeProtein(prot)}
                        className={`py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors ${
                          isSelected
                            ? 'bg-slate-900 dark:bg-red-700 text-white border-slate-900 dark:border-red-700'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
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
              <div className="px-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Modalidade de Entrada
              </div>
              <div className="grid grid-cols-1 gap-1">
                <button
                  type="button"
                  onClick={() => onChangeMode(PurchaseMode.DESOSSA)}
                  className={`py-1.5 px-2.5 text-left text-xs font-medium rounded-lg border transition-colors ${
                    activeBatch.mode === PurchaseMode.DESOSSA
                      ? 'bg-slate-900 dark:bg-red-700 text-white border-slate-900 dark:border-red-700'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  Desossa (Carcaça / Quarto)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode(PurchaseMode.CAIXARIA)}
                  className={`py-1.5 px-2.5 text-left text-xs font-medium rounded-lg border transition-colors ${
                    activeBatch.mode === PurchaseMode.CAIXARIA
                      ? 'bg-slate-900 dark:bg-red-700 text-white border-slate-900 dark:border-red-700'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  Caixaria (Embalada a Vácuo)
                </button>
              </div>
            </div>

            {/* Saved Batches quick switch */}
            <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="px-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Lote Selecionado ({batches.length})
              </div>
              <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
                {batches.map((b) => {
                  const isCurrent = b.id === activeBatch.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => selectAndClose(() => onSelectBatch(b.id))}
                      className={`w-full px-2.5 py-1.5 text-left rounded-lg border text-xs transition-colors ${
                        isCurrent
                          ? 'bg-white dark:bg-slate-800 border-red-300 dark:border-red-500/50 text-red-700 dark:text-red-400 font-semibold'
                          : 'bg-white/60 dark:bg-slate-900/60 border-transparent text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-200 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="truncate">{b.title}</div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {b.code} · {b.entryWeightKg} kg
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

  return (
    <>
      {/* Desktop Sticky Left Sidebar */}
      <aside
        aria-label="Menu lateral de navegação e opções"
        className="hidden lg:block w-[280px] shrink-0"
      >
        <div className="sticky top-20 max-h-[calc(100vh-5.5rem)] overflow-y-auto">
          {renderMenuContent()}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 dark:bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-slate-50 dark:bg-slate-950 h-full overflow-y-auto border-r border-slate-200 dark:border-slate-800 shadow-xl">
            <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Menu de Navegação
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-2 py-1"
              >
                Fechar
              </button>
            </div>
            {renderMenuContent()}
          </aside>
        </div>
      )}
    </>
  );
};
