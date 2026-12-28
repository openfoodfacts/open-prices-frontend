import {
  Html5Qrcode,
  Html5QrcodeScannerState,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode";

const HTML5_QRCODE_DECODER_CONFIG = {
  // product barcodes only: fewer formats for ZXing to try on each frame
  formatsToSupport: [
    Html5QrcodeSupportedFormats.EAN_13,
    Html5QrcodeSupportedFormats.EAN_8,
    Html5QrcodeSupportedFormats.UPC_A,
    Html5QrcodeSupportedFormats.UPC_E,
  ],
  // auto mode picks html5-qrcode only when the native detector can't read EAN-13
  // (see getBarcodeScannerLibrary): don't let it alternate frames with that detector
  useBarCodeDetectorIfSupported: false,
  verbose: false,
};

const HTML5_QRCODE_CAMERA_CONFIG = {
  fps: 10,
  qrbox: { width: 250, height: 150 },
};

/**
 * Start an html5-qrcode camera scanner inside the element with the given id.
 * Returns:
 * - started: a Promise that rejects if the camera can't be started
 * - stop(): releases the camera, can be called at any time (even while the camera is starting)
 */
function startHtml5QrcodeScanner(elementId, onScanSuccess) {
  const scanner = new Html5Qrcode(elementId, HTML5_QRCODE_DECODER_CONFIG);
  let stopRequested = false;
  let stopCalled = false;

  const stopScanner = () => {
    if (stopCalled) return;
    stopCalled = true;
    scanner.stop().catch((error) => console.error(error));
  };

  const started = scanner
    .start(
      { facingMode: "environment" },
      HTML5_QRCODE_CAMERA_CONFIG,
      (decodedText) => onScanSuccess(decodedText),
      () => {}, // called on every frame without a barcode
    )
    .then(() => {
      // stop was requested while the camera was starting
      if (stopRequested) stopScanner();
    });

  return {
    started,
    stop() {
      stopRequested = true;
      // html5-qrcode throws if stop() is called before the camera is started
      if (scanner.getState() !== Html5QrcodeScannerState.NOT_STARTED) {
        stopScanner();
      }
    },
  };
}

export default {
  startHtml5QrcodeScanner,
};
