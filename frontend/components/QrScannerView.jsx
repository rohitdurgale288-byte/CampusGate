import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  Check,
  FileBadge2,
  ImageUp,
  Loader2,
  LogIn,
  LogOut,
  QrCode,
  Search,
} from 'lucide-react';
import { apiClient } from '../api/client.js';
import { formatDateShort, formatDateTimeShort } from '../utils/dateHelpers.js';
import { StatusIndicator } from './StatusIndicator.jsx';

const READER_ELEMENT_ID = 'campusgate-qr-reader';
const FILE_READER_ELEMENT_ID = 'campusgate-qr-file-reader';

export function QrScannerView({
  onCheckIn,
  onCheckOut,
  onApprove,
  onOpenPass,
  onSelectVisitor,
}) {
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);

  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState(null);
  const [scannedResult, setScannedResult] = useState(null);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) {
      setCameraActive(false);
      return;
    }
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors if stream already closed
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const verifyCode = useCallback(async (rawText) => {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return;
    setLookupError(null);
    setLookingUp(true);
    try {
      const res = await apiClient.lookupPassByCode(trimmed);
      setScannedResult(res);
      setManualInput(res.visitor.passCode);
    } catch (err) {
      setScannedResult(null);
      setLookupError(
        err instanceof Error ? err.message : 'Unable to verify pass credential.'
      );
    } finally {
      setLookingUp(false);
    }
  }, []);

  const pickPreferredCamera = (deviceList) => {
    if (!deviceList || deviceList.length === 0) return null;
    if (selectedCameraId && deviceList.some((d) => d.id === selectedCameraId)) {
      return selectedCameraId;
    }
    const backCam = deviceList.find((d) => /back|rear|environment/i.test(d.label || ''));
    if (backCam) return backCam.id;
    const builtInCam = deviceList.find((d) => !/iphone|continuity|virtual|obs/i.test(d.label || ''));
    return (builtInCam || deviceList[0]).id;
  };

  const startCamera = async (overrideCameraId) => {
    setLookupError(null);
    setCameraBusy(true);
    try {
      await stopCamera();

      let cameraSource = overrideCameraId || selectedCameraId || null;
      try {
        const detected = await Html5Qrcode.getCameras();
        if (Array.isArray(detected) && detected.length > 0) {
          setCameras(detected);
          if (!cameraSource || !detected.some((d) => d.id === cameraSource)) {
            cameraSource = pickPreferredCamera(detected);
          }
          if (cameraSource) {
            setSelectedCameraId(cameraSource);
          }
        }
      } catch {
        // Permission may prompt on qr.start() if enumerateDevices didn't populate labels yet
      }

      const containerEl = document.getElementById(READER_ELEMENT_ID);
      const containerWidth = containerEl?.clientWidth || 360;
      const boxSize = Math.min(220, Math.max(150, Math.floor(containerWidth * 0.6)));

      const qr = new Html5Qrcode(READER_ELEMENT_ID, { verbose: false });
      scannerRef.current = qr;

      const scanConfig = {
        fps: 10,
        qrbox: { width: boxSize, height: boxSize },
        aspectRatio: 1.333334,
      };

      const onDecoded = (decodedText) => {
        void stopCamera();
        void verifyCode(decodedText);
      };

      try {
        await qr.start(
          cameraSource || { facingMode: 'environment' },
          scanConfig,
          onDecoded,
          () => {}
        );
      } catch {
        await qr.start({ facingMode: 'user' }, scanConfig, onDecoded, () => {});
      }

      // Refresh camera list after permission is granted so labels populate
      try {
        const postPermCameras = await Html5Qrcode.getCameras();
        if (Array.isArray(postPermCameras) && postPermCameras.length > 0) {
          setCameras(postPermCameras);
          if (!cameraSource) {
            setSelectedCameraId(postPermCameras[0].id);
          }
        }
      } catch {
        // Ignore
      }

      setCameraActive(true);
    } catch (err) {
      scannerRef.current = null;
      setCameraActive(false);
      setLookupError(
        err instanceof Error
          ? `Camera unavailable (${err.message}). Upload a QR image or enter Pass ID below.`
          : 'Camera permission denied or unavailable. Upload a QR image or enter Pass ID below.'
      );
    } finally {
      setCameraBusy(false);
    }
  };

  const handleCameraSwitch = async (nextId) => {
    setSelectedCameraId(nextId);
    if (cameraActive) {
      await startCamera(nextId);
    }
  };

  const handleScanImageFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLookupError(null);
    setLookingUp(true);
    try {
      await stopCamera();
      const qr = new Html5Qrcode(FILE_READER_ELEMENT_ID, { verbose: false });
      const decoded = await qr.scanFile(file, false);
      qr.clear();
      await verifyCode(decoded);
    } catch {
      setLookupError('No valid CampusGate QR credential detected in the selected image.');
      setLookingUp(false);
    }
  };

  const handleManualLookup = (e) => {
    e.preventDefault();
    void verifyCode(manualInput);
  };

  const handleActionRefresh = async (actionFn) => {
    if (!scannedResult) return;
    await actionFn(scannedResult.visitor.id);
    await verifyCode(scannedResult.visitor.passCode);
  };

  const visitor = scannedResult?.visitor || null;
  const building = scannedResult?.building || null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-6 framer-surface rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Gate QR Pass Scanner
            </h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Scan printed or digital visitor badges via camera, image upload, or pass code.
            </p>
          </div>
          <QrCode className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
        </div>

        <div className="p-5 space-y-4">
          <div className="relative border border-white/10 rounded-lg bg-[#050507] overflow-hidden min-h-[260px]">
            <div id={READER_ELEMENT_ID} className="w-full min-h-[260px]" />
            <div id={FILE_READER_ELEMENT_ID} className="hidden" />
            {!cameraActive && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#070709] p-6 text-center pointer-events-none">
                <div className="space-y-2">
                  <QrCode className="w-8 h-8 text-[#52525B] mx-auto framer-float" aria-hidden="true" />
                  <p className="text-xs text-[#71717A]">
                    {cameraBusy
                      ? 'Initializing camera feed...'
                      : 'Camera scanner standby. Activate camera or scan a badge code below.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {cameras.length > 1 && (
            <div>
              <label htmlFor="camera-device-select" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Camera Source
              </label>
              <select
                id="camera-device-select"
                value={selectedCameraId}
                onChange={(e) => void handleCameraSwitch(e.target.value)}
                className="w-full px-3 py-2 text-xs text-white border border-white/15 rounded-lg bg-[#111218]"
              >
                {cameras.map((cam, idx) => (
                  <option key={cam.id} value={cam.id}>
                    {cam.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            {!cameraActive ? (
              <button
                type="button"
                disabled={cameraBusy}
                onClick={() => void startCamera()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)] disabled:opacity-60 transition-all"
              >
                {cameraBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{cameraBusy ? 'Starting Camera...' : 'Start Camera Scan'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void stopCamera()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#181920] border border-white/15 rounded-lg hover:bg-white/[0.08]"
              >
                <CameraOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Stop Camera</span>
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleScanImageFile(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08]"
            >
              <ImageUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Scan QR Image</span>
            </button>
          </div>

          <form onSubmit={handleManualLookup} className="pt-3 border-t border-white/[0.08] space-y-2">
            <label htmlFor="manual-pass-code" className="block text-xs font-medium text-[#D4D4D8]">
              Manual Pass ID Lookup
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="manual-pass-code"
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="CV-1234-ABCD"
                  className="w-full pl-9 pr-3 py-2 text-xs font-mono uppercase text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
                />
              </div>
              <button
                type="submit"
                disabled={lookingUp || !manualInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] disabled:opacity-50 whitespace-nowrap"
              >
                {lookingUp && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>Verify Pass</span>
              </button>
            </div>
          </form>

          {lookupError && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-[#FCA5A5]"
            >
              {lookupError}
            </div>
          )}
        </div>
      </section>

      <section className="lg:col-span-6 framer-surface rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08]">
          <h2 className="text-sm font-semibold text-white">
            Verified Credential Details
          </h2>
          <p className="text-xs text-[#71717A] mt-0.5">
            Real-time clearance status and gate check-in/out controls.
          </p>
        </div>

        {!visitor ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-white">No badge scanned yet</p>
            <p className="text-xs text-[#71717A] mt-1">
              Scan a visitor QR pass or enter a Pass ID to inspect authorization and log entry.
            </p>
          </div>
        ) : (
          <div className="p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono tabular-nums text-xs text-[#38BDF8]">
                  {visitor.passCode}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectVisitor(visitor)}
                  className="text-base font-semibold text-white hover:text-[#38BDF8] text-left transition-colors"
                >
                  {visitor.fullName}
                </button>
                <div className="text-xs text-[#71717A]">
                  {visitor.organization || 'Independent Guest'} · {visitor.purpose}
                </div>
              </div>
              <StatusIndicator status={visitor.status} />
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs border border-white/[0.08] rounded-lg p-3.5 bg-[#111218]">
              <div>
                <dt className="text-[#71717A]">Destination</dt>
                <dd className="text-white font-medium mt-0.5">
                  {building
                    ? `${building.code} · ${building.name}`
                    : visitor.buildingNameFallback || visitor.buildingId}
                </dd>
              </div>
              <div>
                <dt className="text-[#71717A]">Entry Gate</dt>
                <dd className="text-white font-medium mt-0.5">{visitor.gateName}</dd>
              </div>
              <div>
                <dt className="text-[#71717A]">Campus Host</dt>
                <dd className="text-[#D4D4D8] mt-0.5">
                  {visitor.hostName} ({visitor.hostDepartment})
                </dd>
              </div>
              <div>
                <dt className="text-[#71717A]">Scheduled</dt>
                <dd className="text-[#D4D4D8] font-mono tabular-nums mt-0.5">
                  {formatDateShort(visitor.scheduledDate)} · {visitor.scheduledStartTime}
                </dd>
              </div>
              <div>
                <dt className="text-[#71717A]">Photo ID</dt>
                <dd className="text-[#D4D4D8] mt-0.5">
                  {visitor.idType}
                  {visitor.idLast4 ? ` · ••${visitor.idLast4}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-[#71717A]">Escort Policy</dt>
                <dd className="text-[#D4D4D8] mt-0.5">
                  {visitor.escortRequired ? 'Escort Required' : 'Standard Access'}
                </dd>
              </div>
              <div>
                <dt className="text-[#71717A]">Checked In</dt>
                <dd className="text-[#D4D4D8] font-mono tabular-nums mt-0.5">
                  {formatDateTimeShort(visitor.checkInAt)}
                </dd>
              </div>
              <div>
                <dt className="text-[#71717A]">Checked Out</dt>
                <dd className="text-[#D4D4D8] font-mono tabular-nums mt-0.5">
                  {formatDateTimeShort(visitor.checkOutAt)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/[0.08]">
              {visitor.status === 'pending_approval' && (
                <button
                  type="button"
                  onClick={() => void handleActionRefresh((id) => onApprove(id, 'Cleared at Gate Scanner'))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE]"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Approve Visit</span>
                </button>
              )}

              {visitor.status === 'expected' && (
                <button
                  type="button"
                  onClick={() => void handleActionRefresh(onCheckIn)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)]"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Check In Visitor</span>
                </button>
              )}

              {visitor.status === 'checked_in' && (
                <button
                  type="button"
                  onClick={() => void handleActionRefresh(onCheckOut)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#181920] border border-white/15 rounded-lg hover:bg-white/[0.08]"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Check Out Visitor</span>
                </button>
              )}

              {(visitor.status === 'expected' || visitor.status === 'checked_in') && (
                <button
                  type="button"
                  onClick={() => onOpenPass(visitor)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08]"
                >
                  <FileBadge2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>View 4×6 Pass</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
