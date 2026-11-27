import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  KANBAN_STAGE_META,
  MODE_LABELS,
  PROTEIN_LABELS,
} from '../data/butcherResearchData';
import { BatchCalculationSummary, KanbanStage } from '../types/butcher';
import { formatBRL, formatKg, formatPct } from './pricingEngine';

export function generateBatchPdfReport(summary: BatchCalculationSummary): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // Header Banner
  doc.setFillColor(185, 28, 28); // red-700
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('CorteCerto — Relatório Técnico da Batelada', margin, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const nowStr = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date());
  doc.text(
    `Lote: ${summary.batch.code} · ${summary.batch.title} · Emitido em ${nowStr}`,
    margin,
    18
  );

  // Batch Identification & Context Row
  let cursorY = 32;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    `${summary.template.name} (${PROTEIN_LABELS[summary.batch.protein]} · ${MODE_LABELS[summary.batch.mode]})`,
    margin,
    cursorY
  );

  cursorY += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const stageMeta = KANBAN_STAGE_META[summary.batch.stage as KanbanStage];
  doc.text(
    `Fornecedor: ${summary.batch.supplier || 'Não informado'}   |   Etapa Kanban: ${stageMeta.step}. ${stageMeta.title}   |   Despesas Fixas: ${formatPct(summary.batch.costSettings.fixedExpensesPercent)}   |   Impostos/Cartão: ${formatPct(summary.batch.costSettings.taxesAndCardFeesPercent)}`,
    margin,
    cursorY
  );

  // Executive KPI Summary Grid (4 boxes)
  cursorY += 6;
  const boxGap = 4;
  const boxWidth = (pageWidth - margin * 2 - boxGap * 3) / 4;
  const boxHeight = 20;

  const kpis = [
    {
      label: 'Entrada (Nota Fiscal)',
      value: formatBRL(summary.totalInvestment),
      sub: `${formatKg(summary.entryWeightKg)} × ${formatBRL(summary.entryPricePerKg)}/kg`,
    },
    {
      label: 'Rendimento & Peso Restante',
      value: `${formatKg(summary.remainingWeightKg)} (${formatPct(summary.totalYieldPercent)})`,
      sub: `Perda/Quebra: ${formatKg(summary.totalLostWeightKg)} (${formatPct(summary.totalLossPercent)})`,
    },
    {
      label: 'Custo Real Pós-Perda & Markup',
      value: `${formatBRL(summary.averageRealCostPerKg)}/kg`,
      sub: `Markup ${summary.averageMarkupMultiplier.toFixed(2)}x · Bruta ${formatPct(summary.averageGrossMarginPercent)}`,
    },
    {
      label: 'Faturamento & Lucro Líquido',
      value: formatBRL(summary.totalProjectedNetProfit),
      sub: `Receita ${formatBRL(summary.totalProjectedRevenue)} · Líq. ${formatPct(summary.averageNetMarginPercent)}`,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (boxWidth + boxGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, cursorY, boxWidth, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 3, cursorY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(kpi.value, x + 3, cursorY + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(kpi.sub, x + 3, cursorY + 17);
  });

  // Loss composition line
  cursorY += boxHeight + 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Composição das Perdas:', margin, cursorY);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const lossParts: string[] = [];
  if (summary.boneLostKg > 0) lossParts.push(`Ossos: ${formatKg(summary.boneLostKg)}`);
  if (summary.fatTrimLostKg > 0)
    lossParts.push(`Gordura/Sebo/Refile: ${formatKg(summary.fatTrimLostKg)}`);
  lossParts.push(`Evaporação/Exsudação Vácuo: ${formatKg(summary.evaporationOrDripLostKg)}`);
  lossParts.push(
    `Acréscimo de custo pela perda: +${formatPct(summary.costIncreasePercentDueToLoss)}`
  );
  doc.text(lossParts.join('   ·   '), margin + 40, cursorY);

  // Cuts Breakdown Table
  cursorY += 4;
  const tableHead = [
    [
      'Corte',
      'Rend.',
      'Peso Rest.',
      'Perda',
      'Custo Real',
      'Markup',
      'Marg. Bruta',
      'Marg. Líq.',
      'Sugerido',
      'Praticado',
      'Faturamento',
      'Lucro Líq.',
    ],
  ];

  const tableBody = summary.cuts.map((c) => [
    c.name + (c.isCustomPrice ? ' *' : ''),
    formatPct(c.yieldPercent),
    formatKg(c.remainingWeightKg),
    formatKg(c.lostWeightKg),
    formatBRL(c.allocatedCostPerKg),
    `${c.markupMultiplier.toFixed(2)}x`,
    formatPct(c.effectiveGrossMarginPercent),
    formatPct(c.effectiveNetMarginPercent),
    formatBRL(c.suggestedPricePerKg),
    formatBRL(c.practicedPricePerKg),
    formatBRL(c.projectedRevenue),
    formatBRL(c.projectedNetProfit),
  ]);

  const avgPracticed =
    summary.remainingWeightKg > 0
      ? summary.totalProjectedRevenue / summary.remainingWeightKg
      : 0;

  const tableFoot = [
    [
      'TOTAIS / MÉDIAS DO LOTE',
      formatPct(summary.totalYieldPercent),
      formatKg(summary.remainingWeightKg),
      formatKg(summary.totalLostWeightKg),
      formatBRL(summary.averageRealCostPerKg),
      `${summary.averageMarkupMultiplier.toFixed(2)}x`,
      formatPct(summary.averageGrossMarginPercent),
      formatPct(summary.averageNetMarginPercent),
      '—',
      formatBRL(avgPracticed),
      formatBRL(summary.totalProjectedRevenue),
      formatBRL(summary.totalProjectedNetProfit),
    ],
  ];

  autoTable(doc, {
    startY: cursorY,
    head: tableHead,
    body: tableBody,
    foot: tableFoot,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'right',
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'right',
    },
    columnStyles: {
      0: { halign: 'left', cellWidth: 46 },
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
      9: { halign: 'right', fontStyle: 'bold', textColor: [185, 28, 28] },
      10: { halign: 'right' },
      11: { halign: 'right', fontStyle: 'bold', textColor: [21, 128, 61] },
    },
    didParseCell: (data) => {
      if (data.section === 'head' && data.column.index === 0) {
        data.cell.styles.halign = 'left';
      }
      if (data.section === 'foot' && data.column.index === 0) {
        data.cell.styles.halign = 'left';
      }
    },
  });

  // Technical Notes & Footnote below table
  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursorY + 40;
  if (finalY + 14 < pageHeight - 10) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const hasCustom = summary.cuts.some((c) => c.isCustomPrice);
    const noteText = `Base Técnica: ${summary.template.sourceSummary}${hasCustom ? '  |  * Preço praticado ajustado manualmente na vitrine.' : ''}`;
    const wrapped = doc.splitTextToSize(noteText, pageWidth - margin * 2);
    doc.text(wrapped, margin, finalY + 6);
  }

  // Page numbering footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `CorteCerto · Gestão de Açougue — Página ${i} de ${totalPages}`,
      margin,
      pageHeight - 6
    );
  }

  const safeCode = summary.batch.code.toLowerCase().replace(/[^a-z0-9-_]/g, '');
  doc.save(`relatorio_${safeCode || 'batelada'}.pdf`);
}
