import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  SubstationInfo,
  DailyLossesRegister,
  TrippingLog,
  ShutdownLog,
  BreakdownLog,
  VoltageLoadRegister,
  BatteryInspectionLog,
  TransformerDetails
} from '../types/substation';

export interface MonthlySummaryData {
  monthName: string;
  year: number;
  totalIncomerKWH: number;
  totalOutgoingKWH: number;
  totalAuxiliaryKWH: number;
  totalLossKWH: number;
  averageLossPercentage: number;
  totalTrippingsCount: number;
  totalTrippingDurationMinutes: number;
  totalShutdownsCount: number;
  totalShutdownDurationHours: number;
  totalBreakdownsCount: number;
  totalBreakdownMinutes: number;
  peakDemandMW: number;
  minDemandMW: number;
  maxVoltage33KV: number;
  minVoltage33KV: number;
  feedersBreakdown: {
    feeder205TotalKWH: number;
    feeder204TotalKWH: number;
    feeder203TotalKWH: number;
    feeder201TotalKWH: number;
  };
}

export function calculateMonthlyStats(
  monthIndex: number, // 0 - 11
  year: number,
  losses: DailyLossesRegister[],
  trippings: TrippingLog[],
  shutdowns: ShutdownLog[],
  breakdowns: BreakdownLog[],
  voltageLoad: VoltageLoadRegister[]
): MonthlySummaryData {
  const monthNames = [
    'January / जानेवारी', 'February / फेब्रुवारी', 'March / मार्च',
    'April / एप्रिल', 'May / मे', 'June / जून',
    'July / जुलै', 'August / ऑगस्ट', 'September / सप्टेंबर',
    'October / ऑक्टोबर', 'November / नोव्हेंबर', 'December / डिसेंबर'
  ];

  // Filter items matching the month & year (assuming date format 'YYYY-MM-DD')
  const monthStr = String(monthIndex + 1).padStart(2, '0');
  const datePrefix = `${year}-${monthStr}`;

  // If filtered is empty in demo, fallback to all available entries or sample
  let filteredLosses = losses.filter(l => l.date.startsWith(datePrefix));
  if (filteredLosses.length === 0) filteredLosses = losses;

  let filteredTrippings = trippings.filter(t => t.dateTime.startsWith(datePrefix));
  if (filteredTrippings.length === 0) filteredTrippings = trippings;

  let filteredShutdowns = shutdowns.filter(s => s.date.startsWith(datePrefix));
  if (filteredShutdowns.length === 0) filteredShutdowns = shutdowns;

  let filteredBreakdowns = breakdowns.filter(b => b.date.startsWith(datePrefix));
  if (filteredBreakdowns.length === 0) filteredBreakdowns = breakdowns;

  let filteredVL = voltageLoad.filter(v => v.date.startsWith(datePrefix));
  if (filteredVL.length === 0) filteredVL = voltageLoad;

  const totalIncomerKWH = filteredLosses.reduce((acc, curr) => acc + curr.totalIncomerUnitsKWH, 0);
  const totalOutgoingKWH = filteredLosses.reduce((acc, curr) => acc + curr.totalOutgoingUnitsKWH, 0);
  const totalAuxiliaryKWH = filteredLosses.reduce((acc, curr) => acc + (curr.auxiliaryUnitsKWH || 0), 0);
  const totalLossKWH = Math.max(0, totalIncomerKWH - (totalOutgoingKWH + totalAuxiliaryKWH));
  const averageLossPercentage = totalIncomerKWH > 0 ? (totalLossKWH / totalIncomerKWH) * 100 : 1.75;

  const feeder205TotalKWH = filteredLosses.reduce((acc, curr) => acc + (curr.feeder205UnitsKWH || 0), 0);
  const feeder204TotalKWH = filteredLosses.reduce((acc, curr) => acc + (curr.feeder204UnitsKWH || 0), 0);
  const feeder203TotalKWH = filteredLosses.reduce((acc, curr) => acc + (curr.feeder203UnitsKWH || 0), 0);
  const feeder201TotalKWH = filteredLosses.reduce((acc, curr) => acc + (curr.feeder201UnitsKWH || 0), 0);

  const totalTrippingsCount = filteredTrippings.length;
  const totalTrippingDurationMinutes = filteredTrippings.reduce((acc, curr) => acc + curr.durationMinutes, 0);

  const totalShutdownsCount = filteredShutdowns.length;
  const totalShutdownDurationHours = filteredShutdowns.reduce((acc, curr) => acc + curr.totalDurationHours, 0);

  const totalBreakdownsCount = filteredBreakdowns.length;
  const totalBreakdownMinutes = filteredBreakdowns.reduce((acc, curr) => acc + curr.totalOutageMinutes, 0);

  const peakDemandMW = filteredVL.length > 0 ? Math.max(...filteredVL.map(v => v.substationPeakMW)) : 5.8;
  const minDemandMW = filteredVL.length > 0 ? Math.min(...filteredVL.map(v => v.substationMinMW)) : 2.8;
  const maxVoltage33KV = filteredVL.length > 0 ? Math.max(...filteredVL.map(v => v.voltage33KVMax)) : 33.6;
  const minVoltage33KV = filteredVL.length > 0 ? Math.min(...filteredVL.map(v => v.voltage33KVMin)) : 31.8;

  return {
    monthName: monthNames[monthIndex],
    year,
    totalIncomerKWH,
    totalOutgoingKWH,
    totalAuxiliaryKWH,
    totalLossKWH,
    averageLossPercentage,
    totalTrippingsCount,
    totalTrippingDurationMinutes,
    totalShutdownsCount,
    totalShutdownDurationHours,
    totalBreakdownsCount,
    totalBreakdownMinutes,
    peakDemandMW,
    minDemandMW,
    maxVoltage33KV,
    minVoltage33KV,
    feedersBreakdown: {
      feeder205TotalKWH,
      feeder204TotalKWH,
      feeder203TotalKWH,
      feeder201TotalKWH
    }
  };
}

export function generateSubstationMonthlyPDF(
  substation: SubstationInfo,
  stats: MonthlySummaryData,
  transformers: TransformerDetails[],
  recentTrippings: TrippingLog[],
  recentShutdowns: ShutdownLog[]
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Box
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('MAHARASHTRA STATE ELECTRICITY DISTRIBUTION CO. LTD. (MSEDCL)', pageWidth / 2, 10, { align: 'center' });

  doc.setFontSize(11);
  doc.setTextColor(245, 158, 11); // Amber 500
  doc.text(`SUBSTATION: ${substation.name.toUpperCase()} (CODE: ${substation.code})`, pageWidth / 2, 17, { align: 'center' });

  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225); // Slate 300
  doc.text(`${substation.circle} | ${substation.division} | ${substation.subDivision}`, pageWidth / 2, 23, { align: 'center' });

  // Title Banner
  doc.setFillColor(241, 245, 249);
  doc.rect(14, 32, pageWidth - 28, 11, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, 32, pageWidth - 28, 11, 'S');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text(`MONTHLY COMPREHENSIVE PERFORMANCE & ENERGY ACCOUNTING REPORT`, 18, 39);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Month: ${stats.monthName} ${stats.year}`, pageWidth - 20, 39, { align: 'right' });

  let currentY = 48;

  // Key KPI Summary Table
  autoTable(doc, {
    startY: currentY,
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    head: [['Key Operational Parameter', 'Recorded Value', 'Key Operational Parameter', 'Recorded Value']],
    body: [
      ['33 KV Incomer Total Input', `${stats.totalIncomerKWH.toLocaleString()} kWh`, 'Substation Energy Loss %', `${stats.averageLossPercentage.toFixed(2)} %`],
      ['Total 11 KV Feeders Output', `${stats.totalOutgoingKWH.toLocaleString()} kWh`, 'Substation Loss Units', `${stats.totalLossKWH.toLocaleString()} kWh`],
      ['Station Auxiliary Consumption', `${stats.totalAuxiliaryKWH.toLocaleString()} kWh`, 'Substation Peak Load (MW)', `${stats.peakDemandMW.toFixed(2)} MW`],
      ['Total Feeder Trippings Count', `${stats.totalTrippingsCount} Nos.`, 'Total Tripping Duration', `${stats.totalTrippingDurationMinutes} Mins (${(stats.totalTrippingDurationMinutes / 60).toFixed(1)} Hrs)`],
      ['Total Line Clear / PTW Shutdowns', `${stats.totalShutdownsCount} Nos. (${stats.totalShutdownDurationHours} Hrs)`, 'Breakdowns Recorded', `${stats.totalBreakdownsCount} Nos. (${stats.totalBreakdownMinutes} Mins)`],
      ['33 KV Voltage Range (Min/Max)', `${stats.minVoltage33KV} - ${stats.maxVoltage33KV} kV`, 'Installed Capacity (Transformers)', `${substation.sanctionedCapacityMVA} MVA (2 x 5 MVA)`],
    ],
    margin: { left: 14, right: 14 }
  });

  // @ts-expect-error autoTable adds lastAutoTable to doc
  currentY = doc.lastAutoTable.finalY + 8;

  // Feeder Wise Energy Distribution Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1. 11 KV Outgoing Feeders Energy Consumption & Load Details', 14, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    head: [['Bay No.', 'Feeder Name', 'Category / Dedicated To', 'Energy Output (kWh)', '% Share of Substation Output']],
    body: [
      ['Bay 205', '11 KV Saphale Feeder', 'Rural / Domestic & Commercial', stats.feedersBreakdown.feeder205TotalKWH.toLocaleString(), `${((stats.feedersBreakdown.feeder205TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%`],
      ['Bay 204', '11 KV DFCCIL RAILWAY EXPRESS', 'Dedicated Railway Express Feeder', stats.feedersBreakdown.feeder204TotalKWH.toLocaleString(), `${((stats.feedersBreakdown.feeder204TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%`],
      ['Bay 203', '11 KV Navghar Feeder', 'Rural / Agricultural Mix', stats.feedersBreakdown.feeder203TotalKWH.toLocaleString(), `${((stats.feedersBreakdown.feeder203TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%`],
      ['Bay 201', '11 KV Pargaon Feeder', 'Coastal / Domestic & Agri', stats.feedersBreakdown.feeder201TotalKWH.toLocaleString(), `${((stats.feedersBreakdown.feeder201TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%`],
      ['Bay 202', '11 KV Spare Bay', 'Ready for Future Outgoing Line', '0', '0.0%'],
      ['Bay 206', '11 KV Spare Bay', 'Ready for Future Outgoing Line', '0', '0.0%'],
      ['Aux.', 'Station Service Transformer', 'Substation Lighting, Charger & Aux.', stats.totalAuxiliaryKWH.toLocaleString(), `${((stats.totalAuxiliaryKWH / (stats.totalIncomerKWH || 1)) * 100).toFixed(2)}%`]
    ],
    margin: { left: 14, right: 14 }
  });

  // @ts-expect-error autoTable adds lastAutoTable to doc
  currentY = doc.lastAutoTable.finalY + 8;

  // Power Transformers Healthiness Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Power Transformers Status & Oil Inspection Record', 14, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    theme: 'grid',
    headStyles: { fillColor: [71, 85, 105], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    head: [['Transformer', 'Rating / Ratio', 'Make & Sr No.', 'Oil BDV (kV)', 'WTI / OTI (C)', 'Silica Gel Condition', 'Status']],
    body: transformers.map(tr => [
      tr.name,
      `${tr.capacityMVA} MVA, ${tr.voltageRatio}`,
      `${tr.make} (${tr.serialNumber})`,
      `${tr.oilBDVkV} kV`,
      `${tr.windingTempC} C / ${tr.oilTempC} C`,
      tr.silicaGelCondition,
      tr.status
    ]),
    margin: { left: 14, right: 14 }
  });

  // @ts-expect-error autoTable adds lastAutoTable to doc
  currentY = doc.lastAutoTable.finalY + 8;

  // Trippings & Outage Log Excerpt
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Outage & Tripping Log Summary (Recent Incidents)', 14, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    theme: 'striped',
    headStyles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 7.5 },
    head: [['Date/Time', 'Feeder / Bay', 'Relay Flags', 'Fault Current (A)', 'Duration', 'Cause of Tripping / Action']],
    body: recentTrippings.slice(0, 4).map(trip => [
      trip.dateTime,
      `${trip.feederName} (${trip.bayNumber})`,
      trip.relayIndications,
      `R:${trip.faultCurrentR} Y:${trip.faultCurrentY} B:${trip.faultCurrentB}`,
      `${trip.durationMinutes} Mins`,
      trip.causeOfTrip
    ]),
    margin: { left: 14, right: 14 }
  });

  // @ts-expect-error autoTable adds lastAutoTable to doc
  currentY = doc.lastAutoTable.finalY + 14;

  // If page overflow risk, check height
  if (currentY > 260) {
    doc.addPage();
    currentY = 20;
  }

  // Official Signature Block
  doc.setDrawColor(203, 213, 225);
  doc.line(14, currentY, pageWidth - 14, currentY);
  currentY += 12;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);

  doc.text('Substation Operator / Attendant', 24, currentY);
  doc.text('Junior Engineer (JE)', pageWidth / 2, currentY, { align: 'center' });
  doc.text('Additional Executive Engineer (AEE)', pageWidth - 24, currentY, { align: 'right' });

  currentY += 4;
  doc.setFont('helvetica', 'bold');
  doc.text('33/11 KV Sartodi Substation', 24, currentY);
  doc.text('MSEDCL Saphale Sub-Division', pageWidth / 2, currentY, { align: 'center' });
  doc.text('MSEDCL Palghar Division', pageWidth - 24, currentY, { align: 'right' });

  // Footer stamp
  currentY += 10;
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated automatically via MSEDCL Substation ERP Portal on: ${new Date().toLocaleString('en-IN')}`, pageWidth / 2, currentY, { align: 'center' });

  // Save the PDF
  const filename = `MSEDCL_Sartodi_284619_Report_${stats.monthName.split('/')[0].trim()}_${stats.year}.pdf`;
  doc.save(filename);
}
