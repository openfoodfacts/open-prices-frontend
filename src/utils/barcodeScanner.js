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
  // in auto mode, html5-qrcode is only used when the native BarcodeDetector isn't usable
  // (see getBarcodeScannerLibrary): don't let it alternate frames with a detector that always fails
  useBarCodeDetectorIfSupported: false,
  verbose: false,
};

const HTML5_QRCODE_CAMERA_CONFIG = {
  fps: 10,
  qrbox: { width: 250, height: 150 },
};

/**
 * Assign a priority score to a camera based on its label.
 * Lower score = higher priority.
 * Standard rear cameras = 0
 * Ultra-wide rear cameras = 1
 * Front / selfie cameras = 2
 */
function getCameraScore(camera) {
  const label = (camera.label || "").toLowerCase();
  const isFront =
    label.includes("front") ||
    label.includes("user") ||
    label.includes("selfie");
  if (isFront) {
    return 2;
  }
  const isUltraWide =
    label.includes("ultra") || label.includes("0.5x") || label.includes("0.5");
  if (isUltraWide) {
    return 1;
  }
  return 0;
}

/**
 * Sort cameras prioritizing non-ultra-wide rear cameras.
 */
function sortCameras(cameras) {
  if (!cameras || !cameras.length) return [];
  return [...cameras].sort((a, b) => getCameraScore(a) - getCameraScore(b));
}

/**
 * Pick the best camera ID, favoring a saved preference or the primary rear camera.
 */
function getPreferredCameraId(cameras, savedCameraId) {
  if (!cameras || !cameras.length) return null;
  if (savedCameraId && cameras.some((c) => c.id === savedCameraId)) {
    return savedCameraId;
  }
  const sorted = sortCameras(cameras);
  return sorted[0]?.id || null;
}

function getVideoInputs(devices) {
  return devices.filter((device) => device.kind === "videoinput");
}

function mapVideoInputs(videoInputs) {
  return videoInputs.map((device, index) => ({
    id: device.deviceId,
    label: device.label || `Camera ${index + 1}`,
  }));
}

function stopMediaStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    track.enabled = false;
    track.stop();
  });
}

/**
 * Query available camera devices.
 * Returns a Promise that resolves to an array of { id: string, label: string }.
 */
function getCameras() {
  if (!navigator?.mediaDevices?.enumerateDevices) {
    if (!navigator?.mediaDevices) {
      return Html5Qrcode.getCameras()
        .then((cameras) => sortCameras(cameras))
        .catch((error) => {
          console.warn(error);
          return [];
        });
    }
    return Promise.resolve([]);
  }

  return navigator.mediaDevices
    .enumerateDevices()
    .then((devices) => {
      const videoInputs = getVideoInputs(devices);
      const videoDevices = mapVideoInputs(videoInputs);
      const hasDeviceLabels = videoInputs.some((device) =>
        Boolean(device.label),
      );
      if (videoDevices.length > 0 && hasDeviceLabels) {
        return sortCameras(videoDevices);
      }
      if (!navigator.mediaDevices.getUserMedia) {
        return sortCameras(videoDevices);
      }
      return navigator.mediaDevices
        .getUserMedia({ audio: false, video: true })
        .then((stream) => {
          return navigator.mediaDevices
            .enumerateDevices()
            .then((refreshedDevices) => {
              const refreshedVideoDevices = mapVideoInputs(
                getVideoInputs(refreshedDevices),
              );
              const list =
                refreshedVideoDevices.length > 0
                  ? refreshedVideoDevices
                  : videoDevices;
              return sortCameras(list);
            })
            .catch(() => sortCameras(videoDevices))
            .finally(() => {
              stopMediaStream(stream);
            });
        })
        .catch(() => sortCameras(videoDevices));
    })
    .catch((error) => {
      console.warn(error);
      return [];
    });
}

/**
 * Resolve the barcode scanner library to use ("off-barcode-scanner" or "html5-qrcode")
 * from the user setting ("auto", or one of the libraries)
 */
function getBarcodeScannerLibrary(userSetting) {
  if (userSetting !== "auto") {
    return Promise.resolve(userSetting);
  }
  if (!window.BarcodeDetector) {
    return Promise.resolve("html5-qrcode");
  }
  // BarcodeDetector can exist without a working detection service
  // (e.g. Android without Google Play Services): it then supports no formats
  return window.BarcodeDetector.getSupportedFormats()
    .then((formats) =>
      formats.includes("ean_13") ? "off-barcode-scanner" : "html5-qrcode",
    )
    .catch((error) => {
      console.warn(error);
      return "html5-qrcode";
    });
}

/**
 * Start an html5-qrcode camera scanner inside the element with the given id.
 * Returns:
 * - started: a Promise that rejects if the camera can't be started
 * - stop(): releases the camera, can be called at any time (even while the camera is starting)
 */
function startHtml5QrcodeScanner(
  elementId,
  onScanSuccess,
  cameraIdOrConfig = { facingMode: "environment" },
) {
  const scanner = new Html5Qrcode(elementId, HTML5_QRCODE_DECODER_CONFIG);
  let stopRequested = false;
  let stopPromise = null;

  const stopScanner = () => {
    if (stopPromise) return stopPromise;
    if (scanner.getState() !== Html5QrcodeScannerState.NOT_STARTED) {
      stopPromise = scanner.stop().catch((error) => console.error(error));
      return stopPromise;
    }
    stopPromise = Promise.resolve();
    return stopPromise;
  };

  const started = scanner
    .start(
      cameraIdOrConfig,
      HTML5_QRCODE_CAMERA_CONFIG,
      (decodedText) => onScanSuccess(decodedText),
      () => {}, // called on every frame without a barcode
    )
    .then(() => {
      // stop was requested while the camera was starting
      if (stopRequested) {
        return stopScanner().then(() => null);
      }
      return scanner;
    });

  return {
    scanner,
    started,
    stop() {
      stopRequested = true;
      // html5-qrcode throws if stop() is called before the camera is started
      if (scanner.getState() !== Html5QrcodeScannerState.NOT_STARTED) {
        return stopScanner();
      }
      return started.catch(() => {}).then(() => stopScanner());
    },
  };
}

export default {
  getBarcodeScannerLibrary,
  getCameras,
  getPreferredCameraId,
  sortCameras,
  startHtml5QrcodeScanner,
};
