import { CATEGORY_MARGIN_MINIMUMS, getTemplateById } from '../data/butcherResearchData';
import {
  BatchCalculationSummary,
  CutCalculationResult,
  MarginAlertStatus,
  MeatBatch,
} from '../types/butcher';

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatKg(value: number): string {
  return `${new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)} kg`;
}

export function formatPct(value: number): string {
  return `${new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Number.isFinite(value) ? value : 0)}%`;
}

export function normalizeSearchText(text: string | null | undefined): string {
  if (typeof text !== 'string') return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function matchesSearchTokens(
  haystack: string | ReadonlyArray<string | null | undefined> | null | undefined,
  query: string | null | undefined
): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;

  const rawHaystack = Array.isArray(haystack)
    ? haystack
        .filter((part): part is string => typeof part === 'string' && part.length > 0)
        .join(' ')
    : typeof haystack === 'string'
      ? haystack
      : '';

  const normalizedHaystack = normalizeSearchText(rawHaystack);
  if (!normalizedHaystack) return false;

  const tokens = normalizedQuery.split(' ');
  return tokens.every((token) => normalizedHaystack.includes(token));
}

export function calculateBatchPricing(batch: MeatBatch): BatchCalculationSummary {
  const template = getTemplateById(batch.templateId);
  const entryWeightKg = Math.max(0.1, Number(batch.entryWeightKg) || 0);
  const entryPricePerKg = Math.max(0.01, Number(batch.entryPricePerKg) || 0);
  const totalInvestment = entryWeightKg * entryPricePerKg;

  const fixedAndTaxPct =
    Math.max(0, batch.costSettings.fixedExpensesPercent) +
    Math.max(0, batch.costSettings.taxesAndCardFeesPercent);

  // Compute effective yield percentages per cut (respecting any user overrides)
  const cutYields = template.cuts.map((cut) => {
    const overrideYield = batch.cutOverrides[cut.id]?.customYieldPercent;
    const yieldPercent =
      overrideYield !== undefined && Number.isFinite(overrideYield)
        ? Math.max(0.1, Math.min(100, overrideYield))
        : cut.yieldPercent;
    return { cut, yieldPercent };
  });

  const rawTotalYieldPercent = cutYields.reduce((sum, item) => sum + item.yieldPercent, 0);
  const totalYieldPercent = Math.min(100, Math.max(0.1, rawTotalYieldPercent));
  const totalLossPercent = Math.max(0, 100 - totalYieldPercent);

  const remainingWeightKg = entryWeightKg * (totalYieldPercent / 100);
  const totalLostWeightKg = Math.max(0, entryWeightKg - remainingWeightKg);

  // Proportion losses into bones, fat/trim, and evaporation/drip
  const baseTemplateLoss =
    template.boneLossPercent +
    template.fatAndTrimLossPercent +
    template.evaporationOrDripLossPercent;

  const boneRatio = baseTemplateLoss > 0 ? template.boneLossPercent / baseTemplateLoss : 0;
  const fatRatio = baseTemplateLoss > 0 ? template.fatAndTrimLossPercent / baseTemplateLoss : 0.7;
  const evapRatio =
    baseTemplateLoss > 0 ? template.evaporationOrDripLossPercent / baseTemplateLoss : 0.3;

  const boneLostKg = totalLostWeightKg * boneRatio;
  const fatTrimLostKg = totalLostWeightKg * fatRatio;
  const evaporationOrDripLostKg = totalLostWeightKg * evapRatio;

  // Stage 2 core metric: real uniform cost per sellable kg after deboning/trim losses
  const averageRealCostPerKg =
    remainingWeightKg > 0 ? totalInvestment / remainingWeightKg : entryPricePerKg;
  const costIncreasePercentDueToLoss =
    entryPricePerKg > 0
      ? ((averageRealCostPerKg - entryPricePerKg) / entryPricePerKg) * 100
      : 0;

  // Weighted cost allocation across cuts so sum(allocatedCostPerKg * remainingWeight_i) === totalInvestment
  const weightedMassSum = cutYields.reduce((sum, { cut, yieldPercent }) => {
    const cutWeight = entryWeightKg * (yieldPercent / 100);
    return sum + cutWeight * cut.marketValueFactor;
  }, 0);

  const cuts: CutCalculationResult[] = cutYields.map(({ cut, yieldPercent }) => {
    const override = batch.cutOverrides[cut.id] || {};
    const cutRemainingWeightKg = entryWeightKg * (yieldPercent / 100);

    // For single-cut caixaria, lostWeightKg is directly the batch loss; for multi-cut desossa, proportional share of batch loss
    const cutShareOfSellable =
      remainingWeightKg > 0 ? cutRemainingWeightKg / remainingWeightKg : 0;
    const cutLostWeightKg = totalLostWeightKg * cutShareOfSellable;
    const lossPercentOnCut =
      template.cuts.length === 1
        ? totalLossPercent
        : cutRemainingWeightKg + cutLostWeightKg > 0
          ? (cutLostWeightKg / (cutRemainingWeightKg + cutLostWeightKg)) * 100
          : totalLossPercent;

    // Allocated cost per kg preserves joint-cost reality while reflecting commercial value of prime vs secondary cuts
    const allocatedCostPerKg =
      weightedMassSum > 0
        ? (totalInvestment * cut.marketValueFactor) / weightedMassSum
        : averageRealCostPerKg;
    const allocatedTotalCost = allocatedCostPerKg * cutRemainingWeightKg;

    // Stage 3 & 4: Divisor Markup & Margin math
    // Cap net margin so total divisor (fixed + taxes + netMargin) stays safely below 90%
    const rawNetMargin =
      override.customNetMarginPercent !== undefined
        ? override.customNetMarginPercent
        : cut.defaultNetMarginPercent;
    const netMarginPercent = Math.max(0, Math.min(85 - fixedAndTaxPct, rawNetMargin));

    const grossMarginPercent = fixedAndTaxPct + netMarginPercent;
    const divisor = Math.max(0.1, 1 - grossMarginPercent / 100);
    const markupMultiplier = 1 / divisor;
    const markupPercent = (markupMultiplier - 1) * 100;

    // Break-even price covers allocated cost + fixed expenses + taxes (0% net profit)
    const breakEvenDivisor = Math.max(0.1, 1 - fixedAndTaxPct / 100);
    const breakEvenPricePerKg = allocatedCostPerKg / breakEvenDivisor;

    const suggestedPricePerKg = allocatedCostPerKg * markupMultiplier;
    const isCustomPrice =
      override.customPracticedPricePerKg !== undefined &&
      override.customPracticedPricePerKg > 0;
    const practicedPricePerKg = isCustomPrice
      ? override.customPracticedPricePerKg!
      : suggestedPricePerKg;

    const projectedRevenue = practicedPricePerKg * cutRemainingWeightKg;
    const opAndTaxCost = projectedRevenue * (fixedAndTaxPct / 100);
    const projectedGrossProfit = projectedRevenue - allocatedTotalCost;
    const projectedNetProfit = projectedRevenue - allocatedTotalCost - opAndTaxCost;
    const netProfitPerKg =
      cutRemainingWeightKg > 0 ? projectedNetProfit / cutRemainingWeightKg : 0;

    const effectiveGrossMarginPercent =
      projectedRevenue > 0 ? (projectedGrossProfit / projectedRevenue) * 100 : 0;
    const effectiveNetMarginPercent =
      projectedRevenue > 0 ? (projectedNetProfit / projectedRevenue) * 100 : 0;

    const categoryMin = CATEGORY_MARGIN_MINIMUMS[cut.category];
    const roundedEffectiveNet = Math.round(effectiveNetMarginPercent * 100) / 100;
    const roundedEffectiveGross = Math.round(effectiveGrossMarginPercent * 100) / 100;
    const roundedTargetNet = Math.round(netMarginPercent * 100) / 100;

    let marginAlertStatus: MarginAlertStatus = 'ok';
    let marginAlertReason: string | null = null;

    if (roundedEffectiveNet <= 0 || projectedNetProfit < 0) {
      marginAlertStatus = 'critical';
      marginAlertReason = `Prejuízo operacional (${formatPct(effectiveNetMarginPercent)} líq.): preço abaixo do ponto de equilíbrio (${formatBRL(breakEvenPricePerKg)}/kg).`;
    } else if (roundedTargetNet < categoryMin.minNetMarginPercent) {
      marginAlertStatus = 'warning';
      marginAlertReason = `Margem líquida (${formatPct(netMarginPercent)}) abaixo do mínimo recomendado de ${formatPct(categoryMin.minNetMarginPercent)} para ${categoryMin.label}.`;
    } else if (roundedEffectiveNet < categoryMin.minNetMarginPercent) {
      marginAlertStatus = 'warning';
      marginAlertReason = `Margem líquida efetiva (${formatPct(effectiveNetMarginPercent)}) abaixo do mínimo recomendado de ${formatPct(categoryMin.minNetMarginPercent)} para ${categoryMin.label}.`;
    } else if (roundedEffectiveGross < categoryMin.minGrossMarginPercent) {
      marginAlertStatus = 'warning';
      marginAlertReason = `Margem bruta (${formatPct(effectiveGrossMarginPercent)}) abaixo do mínimo recomendado de ${formatPct(categoryMin.minGrossMarginPercent)} para ${categoryMin.label}.`;
    }

    return {
      cutId: cut.id,
      name: cut.name,
      category: cut.category,
      yieldPercent,
      lossPercentOnCut,
      remainingWeightKg: cutRemainingWeightKg,
      lostWeightKg: cutLostWeightKg,
      uniformRealCostPerKg: averageRealCostPerKg,
      allocatedCostPerKg,
      allocatedTotalCost,
      fixedExpensesAndTaxesPercent: fixedAndTaxPct,
      netMarginPercent,
      grossMarginPercent,
      markupMultiplier,
      markupPercent,
      breakEvenPricePerKg,
      suggestedPricePerKg,
      practicedPricePerKg,
      isCustomPrice,
      projectedRevenue,
      projectedGrossProfit,
      projectedNetProfit,
      netProfitPerKg,
      effectiveGrossMarginPercent,
      effectiveNetMarginPercent,
      marketGrossMarginRange: cut.marketGrossMarginRange,
      marketMarkupBenchmark: cut.marketMarkupBenchmark,
      notes: cut.notes,
      categoryMinNetMarginPercent: categoryMin.minNetMarginPercent,
      categoryMinGrossMarginPercent: categoryMin.minGrossMarginPercent,
      marginAlertStatus,
      marginAlertReason,
    };
  });

  const totalProjectedRevenue = cuts.reduce((s, c) => s + c.projectedRevenue, 0);
  const totalOperationalAndTaxCost = totalProjectedRevenue * (fixedAndTaxPct / 100);
  const totalProjectedGrossProfit = totalProjectedRevenue - totalInvestment;
  const totalProjectedNetProfit =
    totalProjectedRevenue - totalInvestment - totalOperationalAndTaxCost;

  const averageMarkupMultiplier =
    totalInvestment > 0 ? totalProjectedRevenue / totalInvestment : 1;
  const averageGrossMarginPercent =
    totalProjectedRevenue > 0 ? (totalProjectedGrossProfit / totalProjectedRevenue) * 100 : 0;
  const averageNetMarginPercent =
    totalProjectedRevenue > 0 ? (totalProjectedNetProfit / totalProjectedRevenue) * 100 : 0;
  const belowMinMarginCount = cuts.filter((c) => c.marginAlertStatus !== 'ok').length;

  return {
    batch,
    template,
    entryWeightKg,
    entryPricePerKg,
    totalInvestment,
    totalYieldPercent,
    totalLossPercent,
    remainingWeightKg,
    totalLostWeightKg,
    boneLostKg,
    fatTrimLostKg,
    evaporationOrDripLostKg,
    averageRealCostPerKg,
    costIncreasePercentDueToLoss,
    averageMarkupMultiplier,
    averageGrossMarginPercent,
    averageNetMarginPercent,
    totalProjectedRevenue,
    totalOperationalAndTaxCost,
    totalProjectedGrossProfit,
    totalProjectedNetProfit,
    belowMinMarginCount,
    cuts,
  };
}
