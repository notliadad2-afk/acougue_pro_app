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
    <header className="sticky top-0 z-30 bg-white/88 dark:bg-[#0d0f14]/88 backdrop-blur-md border-b border-[var(--border-hairline)] transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Brand wordmark (+ mobile menu trigger) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileMenuOpen ? 'Fechar menu lateral' : 'Abrir menu lateral'}
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center -ml-1.5 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white rounded-lg hover:bg-zinc-100/90 dark:hover:bg-white/8 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outline)]"
          >
            <Menu className="w-4.5 h-4.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="inline-flex items-center gap-2 font-display text-[17px] font-bold tracking-[-0.025em] text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-outline)]"
          >
            <span
              className="w-2.5 h-2.5 rounded-[3px] bg-[var(--accent-brand)] shadow-2xs shrink-0"
              aria-hidden="true"
            />
            <span>CorteCerto</span>
          </button>
          <span
            className="hidden md:block h-4 w-px bg-[var(--border-hairline)] ml-1 shrink-0"
            aria-hidden="true"
          />
        </div>

        {/* Zone 2: Clean contextual breadcrumb */}
        <nav
          aria-label="Localização atual"
          className="hidden md:flex flex-1 items-center gap-2 text-xs text-[var(--text-muted)] truncate min-w-0"
        >
          <span className="font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
            {VIEW_TITLES[activeTab]}
          </span>
          {activeTab === 'stages' && (
            <>
              <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                /
              </span>
              <span className="text-[var(--accent-brand)] dark:text-rose-400 font-medium whitespace-nowrap">
                {STAGE_NAMES[activeStage]}
              </span>
            </>
          )}
          <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
            <span className="font-mono text-[11px] font-medium px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-zinc-700 dark:text-zinc-300 shrink-0 tabular-nums">
              {activeBatchCode}
            </span>
            <span className="truncate text-zinc-600 dark:text-zinc-400">
              {activeBatchTitle}
            </span>
          </span>
        </nav>

        {/* Zone 3: Theme Toggle + Primary CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
            title={isDark ? 'Ativar Modo Claro' : 'Ativar Modo Escuro (ambiente com pouca luz)'}
            className="h-9 inline-flex items-center gap-1.5 px-2.5 sm:px-3 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[var(--surface-card)] border border-[var(--border-default)] rounded-lg shadow-2xs hover:bg-[var(--surface-subtle)] dark:hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outline)]"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span className="hidden sm:inline">Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-zinc-600" aria-hidden="true" />
                <span className="hidden sm:inline">Escuro</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenNewBatch}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-white bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] rounded-lg shadow-2xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outline)]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Novo Lote
          </button>
        </div>
      </div>
    </header>
  );
};
