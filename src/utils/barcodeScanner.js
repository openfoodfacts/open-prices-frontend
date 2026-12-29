import { browserSupported } from "tapirscan/support";
import html5_qrcode_scanner from "./barcodeScannerHtml5Qrcode.js";
import tapirscan_scanner from "./barcodeScannerTapirscan.js";

// the camera scanner also needs requestVideoFrameCallback (Safari 15.4, Firefox 132)
function getFallbackScannerLibrary() {
  return browserSupported() &&
    "requestVideoFrameCallback" in HTMLVideoElement.prototype
    ? "tapirscan"
    : "html5-qrcode";
}

/**
 * Resolve the barcode scanner library to use ("off-barcode-scanner", "tapirscan" or "html5-qrcode")
 * from the user setting ("auto", or one of the libraries).
 * Auto prefers the native BarcodeDetector, and falls back to Tapirscan
 * (or html5-qrcode in browsers too old for Tapirscan).
 */
function getBarcodeScannerLibrary(userSetting) {
  if (userSetting !== "auto") {
    return Promise.resolve(userSetting);
  }
  if (!window.BarcodeDetector) {
    return Promise.resolve(getFallbackScannerLibrary());
  }
  // BarcodeDetector can exist without a working detection service
  // (e.g. Android without Google Play Services): it then supports no formats
  return window.BarcodeDetector.getSupportedFormats()
    .then((formats) =>
      formats.includes("ean_13")
        ? "off-barcode-scanner"
        : getFallbackScannerLibrary(),
    )
    .catch((error) => {
      console.warn(error);
      return getFallbackScannerLibrary();
    });
}

export default {
  ScannerLoadError: tapirscan_scanner.ScannerLoadError,
  getBarcodeScannerLibrary,
  startHtml5QrcodeScanner: html5_qrcode_scanner.startHtml5QrcodeScanner,
  startTapirscanScanner: tapirscan_scanner.startTapirscanScanner,
};
