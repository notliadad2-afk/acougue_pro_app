export enum ProteinType {
  BOVINO = 'bovino',
  SUINO = 'suino',
  FRANGO = 'frango',
}

export enum PurchaseMode {
  DESOSSA = 'desossa',
  CAIXARIA = 'caixaria',
}

export enum KanbanStage {
  ENTRADA = 'entrada',
  DESOSSA = 'desossa',
  PRECIFICACAO = 'precificacao',
  VITRINE = 'vitrine',
}

export type MainViewTab = 'dashboard' | 'stages' | 'kanban' | 'market';

export type PricingStageTab = 1 | 2 | 3 | 4 | 5;

export interface CutDefinition {
  id: string;
  name: string;
  category: 'nobre' | 'primeira' | 'segunda' | 'subproduto';
  /** Percentage of the input batch weight that becomes this sellable cut (0-100) */
  yieldPercent: number;
  /** Relative market value factor used to allocate joint carcass cost across cuts */
  marketValueFactor: number;
  /** Researched retail net margin target (%) for this cut */
  defaultNetMarginPercent: number;
  /** Researched typical market gross margin range (informational) */
  marketGrossMarginRange: string;
  /** Typical retail markup multiplier benchmark */
  marketMarkupBenchmark: string;
  /** Drip/exudation loss (%) for vacuum cuts or process loss notes */
  exudationLossPercent?: number;
  /** Trimming/cleaning loss (%) for vacuum cuts */
  trimLossPercent?: number;
  /** Practical butcher shop tip */
  notes: string;
}

export interface MeatTemplate {
  id: string;
  name: string;
  protein: ProteinType;
  mode: PurchaseMode;
  defaultWeightKg: number;
  defaultPricePerKg: number;
  /** Total non-sellable losses (%) */
  boneLossPercent: number;
  fatAndTrimLossPercent: number;
  evaporationOrDripLossPercent: number;
  /** Total sellable yield (%) */
  totalYieldPercent: number;
  sourceSummary: string;
  cuts: CutDefinition[];
}

export interface StoreCostSettings {
  fixedExpensesPercent: number; // e.g., 16% (rent, staff, cold room energy, packaging)
  taxesAndCardFeesPercent: number; // e.g., 6% (Simples Nacional + card fees)
}

export interface BatchOverrideMap {
  [cutId: string]: {
    customNetMarginPercent?: number;
    customPracticedPricePerKg?: number;
    customYieldPercent?: number;
  };
}

export interface MeatBatch {
  id: string;
  code: string;
  templateId: string;
  title: string;
  protein: ProteinType;
  mode: PurchaseMode;
  supplier: string;
  entryWeightKg: number;
  entryPricePerKg: number;
  stage: KanbanStage;
  createdAt: string;
  finalizedAt?: string;
  costSettings: StoreCostSettings;
  cutOverrides: BatchOverrideMap;
}

export type MarginAlertStatus = 'ok' | 'warning' | 'critical';

export interface CutCalculationResult {
  cutId: string;
  name: string;
  category: CutDefinition['category'];
  yieldPercent: number;
  lossPercentOnCut: number;
  remainingWeightKg: number;
  lostWeightKg: number;
  /** Uniform real cost per kg after total batch yield loss */
  uniformRealCostPerKg: number;
  /** Market-weighted allocated cost per kg (sums exactly to total investment) */
  allocatedCostPerKg: number;
  allocatedTotalCost: number;
  /** Stage 3: Markup */
  fixedExpensesAndTaxesPercent: number;
  netMarginPercent: number;
  grossMarginPercent: number;
  markupMultiplier: number;
  markupPercent: number;
  breakEvenPricePerKg: number;
  /** Stage 4 & 5: Final pricing */
  suggestedPricePerKg: number;
  practicedPricePerKg: number;
  isCustomPrice: boolean;
  projectedRevenue: number;
  projectedGrossProfit: number;
  projectedNetProfit: number;
  netProfitPerKg: number;
  effectiveGrossMarginPercent: number;
  effectiveNetMarginPercent: number;
  marketGrossMarginRange: string;
  marketMarkupBenchmark: string;
  notes: string;
  /** Category recommended minimum margins & visual alert state */
  categoryMinNetMarginPercent: number;
  categoryMinGrossMarginPercent: number;
  marginAlertStatus: MarginAlertStatus;
  marginAlertReason: string | null;
}

export interface BatchCalculationSummary {
  batch: MeatBatch;
  template: MeatTemplate;
  entryWeightKg: number;
  entryPricePerKg: number;
  totalInvestment: number;
  totalYieldPercent: number;
  totalLossPercent: number;
  remainingWeightKg: number;
  totalLostWeightKg: number;
  boneLostKg: number;
  fatTrimLostKg: number;
  evaporationOrDripLostKg: number;
  /** Total Investment / Remaining Sellable Weight */
  averageRealCostPerKg: number;
  costIncreasePercentDueToLoss: number;
  averageMarkupMultiplier: number;
  averageGrossMarginPercent: number;
  averageNetMarginPercent: number;
  totalProjectedRevenue: number;
  totalOperationalAndTaxCost: number;
  totalProjectedGrossProfit: number;
  totalProjectedNetProfit: number;
  belowMinMarginCount: number;
  cuts: CutCalculationResult[];
}
