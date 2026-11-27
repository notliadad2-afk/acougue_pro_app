import React from 'react';
import { Menu, Moon, Plus, Sun } from 'lucide-react';
import { MainViewTab, PricingStageTab } from '../types/butcher';

interface TopBarProps {
  activeTab: MainViewTab;
  activeStage: PricingStageTab;
  activeBatchTitle: string;
  activeBatchCode: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onSelectTab: (tab: MainViewTab) => void;
  onOpenNewBatch: () => void;
  onToggleMobileMenu: () => void;
}

const VIEW_TITLES: Record<MainViewTab, string> = {
  dashboard: 'Visão Geral',
  stages: 'Etapas da Precificação',
  kanban: 'Quadro Kanban',
  market: 'Tabela de Mercado',
};

const STAGE_NAMES: Record<PricingStageTab, string> = {
  1: '01. Preço de Entrada',
  2: '02. Perdas e Rendimento',
  3: '03. Preço de Markup',
  4: '04. Margem Aplicada',
  5: '05. Preço Final a Trabalhar',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  activeStage,
  activeBatchTitle,
  activeBatchCode,
  isDark,
  onToggleTheme,
  onSelectTab,
  onOpenNewBatch,
  onToggleMobileMenu,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark (+ mobile menu trigger) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Abrir menu lateral"
            className="lg:hidden p-2 -ml-2 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700"
          >
            CorteCerto
          </button>
        </div>

        {/* Zone 2: Clean contextual breadcrumb */}
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate min-w-0">
          <span className="font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
            {VIEW_TITLES[activeTab]}
          </span>
          {activeTab === 'stages' && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-red-700 dark:text-red-400 font-medium whitespace-nowrap">
                {STAGE_NAMES[activeStage]}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="truncate font-mono text-slate-600 dark:text-slate-300">
            {activeBatchCode} · {activeBatchTitle}
          </span>
        </div>

        {/* Zone 3: Theme Toggle + Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
            title={isDark ? 'Ativar Modo Claro' : 'Ativar Modo Escuro (ambiente com pouca luz)'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span className="hidden sm:inline">Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                <span className="hidden sm:inline">Escuro</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenNewBatch}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 dark:hover:bg-red-600 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Novo Lote
          </button>
        </div>
      </div>
    </header>
  );
};
