import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { CampusBuilding, VisitorRecord } from '../types/visitor';
import { formatDateShort, formatTimeShort } from './dateHelpers';

export function buildPassQrPayload(visitor: VisitorRecord, building?: CampusBuilding): string {
  return JSON.stringify({
    passCode: visitor.passCode,
    visitor: visitor.fullName,
    org: visitor.organization || 'Independent',
    host: visitor.hostName,
    building: building ? `${building.code} ${building.name}` : visitor.buildingNameFallback || visitor.buildingId,
    date: visitor.scheduledDate,
    gate: visitor.gateName,
    status: visitor.status,
  });
}

export async function generatePassQrDataUrl(
  visitor: VisitorRecord,
  building?: CampusBuilding
): Promise<string> {
  const payload = buildPassQrPayload(visitor, building);
  return QRCode.toDataURL(payload, {
    width: 240,
    margin: 1,
    color: {
      dark: '#13294B',
      light: '#FFFFFF',
    },
  });
}

export async function downloadVisitorPassPdf(
  visitor: VisitorRecord,
  building?: CampusBuilding
): Promise<void> {
  // 4 x 6 inch institutional visitor badge
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'in',
    format: [4, 6],
  });

  const qrDataUrl = await generatePassQrDataUrl(visitor, building);
  const destinationLabel = building
    ? `${building.code} · ${building.name}`
    : visitor.buildingNameFallback || visitor.buildingId || 'Campus Main';

  // Header band
  doc.setFillColor(19, 41, 75);
  doc.rect(0, 0, 4, 0.9, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('CAMPUS VISITOR PASS', 0.28, 0.42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('AUTHORIZED ACCESS CREDENTIAL', 0.28, 0.64);

  // Pass code and status strip
  doc.setFillColor(246, 247, 249);
  doc.rect(0.28, 1.08, 3.44, 0.44, 'F');
  doc.setDrawColor(226, 230, 236);
  doc.rect(0.28, 1.08, 3.44, 0.44, 'S');

  doc.setTextColor(17, 24, 39);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(visitor.passCode, 0.4, 1.35);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(19, 41, 75);
  const statusText = visitor.status.replace('_', ' ').toUpperCase();
  doc.text(statusText, 3.6, 1.34, { align: 'right' });

  // Visitor primary details
  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(visitor.fullName, 0.28, 1.85, { maxWidth: 3.44 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(75, 85, 99);
  doc.text(visitor.organization || 'Independent Guest', 0.28, 2.08, { maxWidth: 3.44 });

  // Divider
  doc.setDrawColor(226, 230, 236);
  doc.line(0.28, 2.25, 3.72, 2.25);

  const drawField = (label: string, value: string, x: number, y: number, maxW: number) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(107, 114, 128);
    doc.text(label, x, y);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(17, 24, 39);
    doc.text(value || '—', x, y + 0.16, { maxWidth: maxW });
  };

  drawField('Destination Building', destinationLabel, 0.28, 2.48, 1.95);
  drawField('Check-In Gate', visitor.gateName, 2.35, 2.48, 1.37);

  drawField('Campus Host', `${visitor.hostName}`, 0.28, 2.94, 1.95);
  drawField('Host Department', visitor.hostDepartment, 2.35, 2.94, 1.37);

  drawField(
    'Visit Date & Time',
    `${formatDateShort(visitor.scheduledDate)} · ${visitor.scheduledStartTime}`,
    0.28,
    3.4,
    1.95
  );
  drawField(
    'Escort Policy',
    visitor.escortRequired ? 'Escort Required' : 'Standard Access',
    2.35,
    3.4,
    1.37
  );

  // QR block & arrival timestamp
  doc.setDrawColor(226, 230, 236);
  doc.line(0.28, 3.82, 3.72, 3.82);

  doc.addImage(qrDataUrl, 'PNG', 0.28, 3.98, 1.35, 1.35);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(17, 24, 39);
  doc.text('Security Verification', 1.8, 4.18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);
  doc.text(`Purpose: ${visitor.purpose}`, 1.8, 4.38, { maxWidth: 1.92 });
  doc.text(
    `ID Check: ${visitor.idType}${visitor.idLast4 ? ` (••${visitor.idLast4})` : ''}`,
    1.8,
    4.58,
    { maxWidth: 1.92 }
  );
  doc.text(
    `Checked In: ${visitor.checkInAt ? formatTimeShort(visitor.checkInAt) : 'Pending Arrival'}`,
    1.8,
    4.78,
    { maxWidth: 1.92 }
  );
  if (visitor.vehiclePlate) {
    doc.text(`Vehicle: ${visitor.vehiclePlate}`, 1.8, 4.98, { maxWidth: 1.92 });
  }

  // Footer instructions
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(107, 114, 128);
  doc.text(
    'Wear visibly while on campus property. Return or check out at reception desk upon departure.',
    0.28,
    5.66,
    { maxWidth: 3.44 }
  );

  doc.save(`${visitor.passCode}-${visitor.fullName.replace(/\s+/g, '_')}.pdf`);
}

export function exportVisitorsCsv(
  visitors: VisitorRecord[],
  buildings: CampusBuilding[]
): void {
  const bldgMap = new Map(buildings.map((b) => [b.id, `${b.code} ${b.name}`]));
  const headers = [
    'Pass Code',
    'Visitor Name',
    'Organization',
    'Email',
    'Purpose',
    'Host Name',
    'Host Department',
    'Building',
    'Gate',
    'Scheduled Date',
    'Arrival Time',
    'Status',
    'Check In Timestamp',
    'Check Out Timestamp',
  ];

  const escapeCsv = (value: string) => {
    const clean = value.replace(/"/g, '""');
    return `"${clean}"`;
  };

  const rows = visitors.map((v) =>
    [
      v.passCode,
      v.fullName,
      v.organization,
      v.email,
      v.purpose,
      v.hostName,
      v.hostDepartment,
      bldgMap.get(v.buildingId) || v.buildingNameFallback || v.buildingId,
      v.gateName,
      v.scheduledDate,
      v.scheduledStartTime,
      v.status,
      v.checkInAt ?? '',
      v.checkOutAt ?? '',
    ]
      .map((cell) => escapeCsv(String(cell ?? '')))
      .join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `campus-visitor-log-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
