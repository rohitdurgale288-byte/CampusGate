import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { CampusBuilding, VisitorRecord } from '../types/visitor';

export function buildPassQrPayload(visitor: VisitorRecord, building?: CampusBuilding): string {
  return [
    'CVMS-PASS',
    visitor.passCode,
    visitor.fullName,
    building?.code ?? visitor.buildingId,
    visitor.scheduledDate,
    visitor.scheduledStartTime,
  ].join('|');
}

export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 240,
    margin: 1,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}

export async function downloadVisitorPassPdf(
  visitor: VisitorRecord,
  building?: CampusBuilding
): Promise<void> {
  const qrPayload = buildPassQrPayload(visitor, building);
  const qrDataUrl = await generateQrDataUrl(qrPayload);

  // Standard 4in x 6in institutional badge / pass (101.6mm x 152.4mm)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [101.6, 152.4],
  });

  const pageWidth = 101.6;
  const margin = 7;
  const contentWidth = pageWidth - margin * 2;

  // White background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, 152.4, 'F');

  // Outer institutional border
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.rect(3, 3, pageWidth - 6, 146.4);

  // Top institutional header band
  doc.setFillColor(19, 41, 75); // #13294B
  doc.rect(3, 3, pageWidth - 6, 20, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('CAMPUS VISITOR PASS', margin, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Office of Campus Safety & Reception', margin, 16.5);

  // Pass code on header right
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(visitor.passCode, pageWidth - margin, 13.5, { align: 'right' });

  // Visitor classification & escort indicator line
  let y = 30;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  const accessSummary = visitor.escortRequired
    ? `${visitor.purpose.toUpperCase()}  |  ESCORT REQUIRED`
    : `${visitor.purpose.toUpperCase()}  |  STANDARD ACCESS`;
  doc.text(accessSummary, margin, y);

  // Hairline rule
  y += 3;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);

  // Visitor Name
  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(17, 24, 39);
  const nameLines = doc.splitTextToSize(visitor.fullName, contentWidth);
  doc.text(nameLines, margin, y);
  y += nameLines.length * 5.5;

  // Organization
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);
  const orgLines = doc.splitTextToSize(visitor.organization || 'Independent Visitor', contentWidth);
  doc.text(orgLines, margin, y);
  y += orgLines.length * 4.5 + 3;

  // Structured Detail Grid
  const drawField = (label: string, value: string, xPos: number, yPos: number, maxW: number) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), xPos, yPos);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(value, maxW);
    doc.text(wrapped[0] || '-', xPos, yPos + 4);
  };

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, y, contentWidth, 38, 'FD');

  const col1X = margin + 3;
  const col2X = margin + contentWidth / 2 + 2;
  const colW = contentWidth / 2 - 5;

  drawField('Destination Building', building ? `${building.code} - ${building.name}` : visitor.buildingId, col1X, y + 6, contentWidth - 6);
  drawField('Room / Area', visitor.roomOrArea || 'Main Reception', col1X, y + 17, colW);
  drawField('Entry Gate', visitor.gateName, col2X, y + 17, colW);
  drawField('Campus Host', `${visitor.hostName}`, col1X, y + 28, colW);
  drawField('Department', visitor.hostDepartment, col2X, y + 28, colW);

  y += 44;

  // Validity & QR Code Section
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  const qrSize = 27;
  doc.addImage(qrDataUrl, 'PNG', margin, y, qrSize, qrSize);

  const metaX = margin + qrSize + 5;
  const metaW = contentWidth - qrSize - 5;

  drawField('Valid Date', visitor.scheduledDate, metaX, y + 4, metaW);
  drawField('Arrival Window', `${visitor.scheduledStartTime} (${visitor.expectedDurationHours}h)`, metaX, y + 14, metaW);
  drawField('Verified ID', `${visitor.idType} •••• ${visitor.idLast4 || '0000'}`, metaX, y + 24, metaW);

  // Footer instructions
  const footerY = 136;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY - 3, pageWidth - margin, footerY - 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  const footerText =
    'Display this pass visibly while on campus premises. Non-transferable. Return to gate reception or check out digitally upon departure.';
  const footerLines = doc.splitTextToSize(footerText, contentWidth);
  doc.text(footerLines, margin, footerY + 1);

  doc.save(`${visitor.passCode}-${visitor.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportVisitorsCsv(visitors: VisitorRecord[], buildings: CampusBuilding[]): void {
  const buildingMap = new Map(buildings.map((b) => [b.id, b.name]));
  const headers = [
    'Pass Code',
    'Visitor Name',
    'Organization',
    'Email',
    'Phone',
    'Purpose',
    'Status',
    'Host Name',
    'Host Department',
    'Building',
    'Room/Area',
    'Entry Gate',
    'Scheduled Date',
    'Scheduled Time',
    'Check-In Time',
    'Check-Out Time',
    'Escort Required',
    'Vehicle Plate',
  ];

  const rows = visitors.map((v) => [
    v.passCode,
    v.fullName,
    v.organization,
    v.email,
    v.phone,
    v.purpose,
    v.status,
    v.hostName,
    v.hostDepartment,
    buildingMap.get(v.buildingId) ?? v.buildingId,
    v.roomOrArea,
    v.gateName,
    v.scheduledDate,
    v.scheduledStartTime,
    v.checkInAt ?? '',
    v.checkOutAt ?? '',
    v.escortRequired ? 'Yes' : 'No',
    v.vehiclePlate,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `campus-visitor-log-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
