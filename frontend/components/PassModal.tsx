import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Loader2, Printer, X } from 'lucide-react';
import type { CampusBuilding, VisitorRecord } from '../types/visitor';
import { formatDateShort, formatTimeShort } from '../utils/dateHelpers';
import { downloadVisitorPassPdf, generatePassQrDataUrl } from '../utils/passGenerator';
import { StatusIndicator } from './StatusIndicator';

interface PassModalProps {
  visitor: VisitorRecord | null;
  building?: CampusBuilding;
  onClose: () => void;
}

export function PassModal({ visitor, building, onClose }: PassModalProps) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!visitor) {
      setQrUrl(null);
      return;
    }
    void generatePassQrDataUrl(visitor, building).then((url) => {
      if (!cancelled) setQrUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [visitor, building]);

  const handleDownloadPdf = async () => {
    if (!visitor) return;
    setDownloading(true);
    try {
      await downloadVisitorPassPdf(visitor, building);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AnimatePresence>
      {visitor && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pass-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#E2E6EC] rounded-lg max-w-md w-full overflow-hidden shadow-lg"
          >
            <div className="no-print px-5 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between">
              <h2 id="pass-modal-title" className="text-sm font-semibold text-[#111827]">
                Campus Visitor Credential
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-[#6B7280] hover:text-[#111827] rounded-md"
                aria-label="Close pass modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5">
              <div className="print-pass-sheet border border-[#E2E6EC] rounded-md overflow-hidden bg-white">
                <div className="bg-[#13294B] text-white px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold tracking-wide">CAMPUS VISITOR PASS</div>
                    <div className="text-[11px] text-slate-200">
                      {visitor.escortRequired ? 'Escort Required on Premises' : 'Standard Access'}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-medium text-white">
                    {visitor.passCode}
                  </span>
                </div>

                <div className="p-4 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-[#111827] truncate">
                        {visitor.fullName}
                      </div>
                      <div className="text-xs text-[#6B7280] truncate">
                        {visitor.organization || 'Independent Guest'} · {visitor.purpose}
                      </div>
                    </div>
                    <StatusIndicator status={visitor.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs border-t border-b border-[#E2E6EC] py-3">
                    <div>
                      <div className="text-[#6B7280]">Destination</div>
                      <div className="font-medium text-[#111827] mt-0.5">
                        {building
                          ? `${building.code} · ${building.name}`
                          : visitor.buildingNameFallback || visitor.buildingId}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#6B7280]">Check-In Gate</div>
                      <div className="font-medium text-[#111827] mt-0.5">{visitor.gateName}</div>
                    </div>
                    <div>
                      <div className="text-[#6B7280]">Campus Host</div>
                      <div className="font-medium text-[#111827] mt-0.5">
                        {visitor.hostName} ({visitor.hostDepartment})
                      </div>
                    </div>
                    <div>
                      <div className="text-[#6B7280]">Scheduled Arrival</div>
                      <div className="font-mono tabular-nums font-medium text-[#111827] mt-0.5">
                        {formatDateShort(visitor.scheduledDate)} · {visitor.scheduledStartTime}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-24 h-24 shrink-0 border border-[#E2E6EC] rounded bg-white flex items-center justify-center p-1">
                      {qrUrl ? (
                        <img
                          src={qrUrl}
                          alt={`QR verification code for ${visitor.passCode}`}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Loader2 className="w-5 h-5 animate-spin text-[#6B7280]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="text-xs text-[#4B5563] space-y-1">
                      <div>
                        Photo ID: {visitor.idType}
                        {visitor.idLast4 ? ` (••${visitor.idLast4})` : ''}
                      </div>
                      <div className="font-mono tabular-nums">
                        Checked In: {visitor.checkInAt ? formatTimeShort(visitor.checkInAt) : 'Pending'}
                      </div>
                      {visitor.vehiclePlate && (
                        <div className="font-mono tabular-nums">
                          Vehicle Plate: {visitor.vehiclePlate}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="no-print px-5 py-3.5 border-t border-[#E2E6EC] bg-[#F9FAFB] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] transition-colors"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print Pass</span>
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() => void handleDownloadPdf()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] disabled:opacity-60 transition-colors"
              >
                {downloading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{downloading ? 'Generating PDF...' : 'Download 4×6 PDF'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
