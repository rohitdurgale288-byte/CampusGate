import { useEffect, useState } from 'react';
import { Download, Printer, ShieldAlert, X } from 'lucide-react';
import { CampusBuilding, VisitorRecord } from '../types/visitor';
import {
  buildPassQrPayload,
  downloadVisitorPassPdf,
  generateQrDataUrl,
} from '../utils/passGenerator';

interface PassModalProps {
  visitor: VisitorRecord | null;
  building?: CampusBuilding;
  onClose: () => void;
}

export function PassModal({ visitor, building, onClose }: PassModalProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!visitor) return;
    let active = true;
    const payload = buildPassQrPayload(visitor, building);
    generateQrDataUrl(payload)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [visitor, building]);

  if (!visitor) return null;

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadVisitorPassPdf(visitor, building);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 print:static print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pass-modal-title"
    >
      <div className="w-full max-w-[440px] bg-white border border-[#E2E6EC] rounded-lg overflow-hidden print:border-0 print:max-w-[400px] print:mx-auto">
        {/* Modal Chrome Header */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-[#E2E6EC] bg-[#F8FAFC]">
          <div>
            <h2 id="pass-modal-title" className="text-sm font-semibold text-[#111827]">
              Visitor Pass Preview
            </h2>
            <p className="text-xs text-[#6B7280] font-mono tabular-nums">{visitor.passCode}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-md hover:bg-slate-200/60 transition-colors"
            aria-label="Close pass preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Institutional Pass */}
        <div className="p-5 bg-[#F6F7F9] print:p-0 print:bg-white">
          <div className="print-only-pass bg-white border border-[#CBD5E1] rounded-md overflow-hidden">
            {/* Institutional Navy Header */}
            <div className="bg-[#13294B] text-white px-5 py-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase text-white">
                  Campus Visitor Pass
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Office of Campus Safety & Reception
                </p>
              </div>
              <span className="font-mono text-sm font-medium tabular-nums text-white shrink-0">
                {visitor.passCode}
              </span>
            </div>

            {/* Pass Body */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#475569] pb-2.5 border-b border-[#E2E6EC]">
                <span>{visitor.purpose}</span>
                {visitor.escortRequired ? (
                  <span className="inline-flex items-center gap-1 text-[#B45309] font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    Escort Required
                  </span>
                ) : (
                  <span>Standard Access</span>
                )}
              </div>

              <div>
                <h3 className="text-xl font-semibold text-[#111827] leading-snug">
                  {visitor.fullName}
                </h3>
                <p className="text-sm text-[#4B5563] mt-0.5">
                  {visitor.organization || 'Independent Visitor'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-3.5 bg-[#F8FAFC] border border-[#E2E6EC] rounded-md text-xs">
                <div className="col-span-2">
                  <div className="text-[11px] text-[#6B7280]">Destination Building</div>
                  <div className="font-medium text-[#111827] mt-0.5">
                    {building ? `${building.code} · ${building.name}` : visitor.buildingId}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6B7280]">Room / Area</div>
                  <div className="font-medium text-[#111827] mt-0.5 truncate">
                    {visitor.roomOrArea || 'Main Reception'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6B7280]">Entry Gate</div>
                  <div className="font-medium text-[#111827] mt-0.5 truncate">
                    {visitor.gateName}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6B7280]">Campus Host</div>
                  <div className="font-medium text-[#111827] mt-0.5 truncate">
                    {visitor.hostName}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6B7280]">Department</div>
                  <div className="font-medium text-[#111827] mt-0.5 truncate">
                    {visitor.hostDepartment}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E2E6EC] flex items-center gap-4">
                <div className="w-24 h-24 shrink-0 border border-[#E2E6EC] rounded bg-white flex items-center justify-center p-1">
                  {qrUrl ? (
                    <img
                      src={qrUrl}
                      alt={`QR verification code for ${visitor.passCode}`}
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-[10px] font-mono text-[#6B7280]">QR</span>
                  )}
                </div>

                <div className="space-y-2 text-xs min-w-0">
                  <div>
                    <div className="text-[11px] text-[#6B7280]">Valid Date</div>
                    <div className="font-mono tabular-nums font-medium text-[#111827]">
                      {visitor.scheduledDate}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#6B7280]">Arrival Window</div>
                    <div className="font-mono tabular-nums font-medium text-[#111827]">
                      {visitor.scheduledStartTime} · {visitor.expectedDurationHours}h
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#6B7280]">Verified ID</div>
                    <div className="font-mono tabular-nums text-[#111827]">
                      {visitor.idType} •••• {visitor.idLast4 || '0000'}
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-[#6B7280] pt-2 border-t border-[#E2E6EC]">
                Display this pass visibly while on campus premises. Non-transferable. Return to gate reception or check out digitally upon departure.
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="no-print flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#E2E6EC] bg-white">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Pass</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{downloading ? 'Generating PDF...' : 'Download PDF Pass'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
