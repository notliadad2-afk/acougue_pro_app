import React from 'react';
import { Menu, Moon, Plus, Sun } from 'lucide-react';
import { MainViewTab, PricingStageTab } from '../types/butcher';

interface TopBarProps {
  activeTab: MainViewTab;
  activeStage: PricingStageTab;
  activeBatchTitle: string;
  activeBatchCode: string;
  isDark: boolean;
  mobileMenuOpen: boolean;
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
  mobileMenuOpen,
  onToggleTheme,
  onSelectTab,
  onOpenNewBatch,
  onToggleMobileMenu,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/92 dark:bg-slate-900/92 backdrop-blur-md border-b border-slate-200/85 dark:border-slate-800/90 transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark (+ mobile menu trigger) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileMenuOpen ? 'Fechar menu lateral' : 'Abrir menu lateral'}
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center -ml-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Menu className="w-4.5 h-4.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700"
          >
            CorteCerto
          </button>
        </div>

        {/* Zone 2: Clean contextual breadcrumb */}
        <nav
          aria-label="Localização atual"
          className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate min-w-0"
        >
          <span className="font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
            {VIEW_TITLES[activeTab]}
          </span>
          {activeTab === 'stages' && (
            <>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="text-red-700 dark:text-red-400 font-medium whitespace-nowrap">
                {STAGE_NAMES[activeStage]}
              </span>
            </>
          )}
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
            {activeBatchCode} · {activeBatchTitle}
          </span>
        </nav>

        {/* Zone 3: Theme Toggle + Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
            title={isDark ? 'Ativar Modo Claro' : 'Ativar Modo Escuro (ambiente com pouca luz)'}
            className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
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
            className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-white bg-red-700 dark:bg-red-600 rounded-lg shadow-2xs hover:bg-red-800 dark:hover:bg-red-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Novo Lote
          </button>
        </div>
      </div>
    </header>
  );
};
