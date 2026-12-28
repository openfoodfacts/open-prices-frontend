/**
 * The scanner's code (JS, worker or WASM) couldn't be loaded: unlike with a camera error,
 * another library can still work
 */
class ScannerLoadError extends Error {
  constructor(error) {
    super(error?.message || String(error), { cause: error });
    this.name = "ScannerLoadError";
  }
}

function throwScannerLoadError(error) {
  throw new ScannerLoadError(error);
}

// the part of the camera frame that is scanned, in fractions of its width and height.
// Barcodes outside of it (e.g. the neighbours on a shelf) are ignored
const SCAN_REGION = { left: 0.1, top: 0.25, width: 0.8, height: 0.5 };

/**
 * A box drawn over the video, around the scanned region. The video is displayed whole
 * (not cropped), so the same fractions apply to the element
 */
function createScanRegionBox() {
  const box = document.createElement("div");
  Object.assign(box.style, {
    position: "absolute",
    left: `${SCAN_REGION.left * 100}%`,
    top: `${SCAN_REGION.top * 100}%`,
    width: `${SCAN_REGION.width * 100}%`,
    height: `${SCAN_REGION.height * 100}%`,
    boxSizing: "border-box",
    border: "2px solid white",
    // dims the rest of the video
    boxShadow: "0 0 0 100vmax rgba(0, 0, 0, 0.5)",
    pointerEvents: "none",
    // until the video has its size
    display: "none",
  });
  return box;
}

/**
 * Start a Tapirscan camera scanner inside the element with the given id.
 * Same return value as startHtml5QrcodeScanner, except that started also waits for the decoder,
 * and rejects with a ScannerLoadError if it can't be loaded.
 * onError is called if the camera fails after it has started.
 */
function startTapirscanScanner(elementId, onScanSuccess, onError) {
  let stopped = false;
  let scanner;
  let camera;
  let video;
  let container;

  const stop = () => {
    stopped = true;
    camera?.stop();
    scanner?.dispose();
    container?.remove();
  };

  // loaded on demand: the decoder ships a WASM file.
  // "retail" only reads product barcodes (EAN-13, EAN-8, UPC-A, UPC-E): smaller download
  const started = Promise.all([
    import("tapirscan/browser/retail"),
    import("tapirscan/camera"),
  ])
    .catch(throwScannerLoadError)
    .then(([{ Scanner }, { CameraScanner }]) => {
      // stop was requested while the modules were loading
      if (stopped) return;
      video = document.createElement("video");
      video.setAttribute("playsinline", "");
      video.muted = true;
      video.style.width = "100%";
      video.style.display = "block";
      const box = createScanRegionBox();
      video.addEventListener("playing", () => (box.style.display = ""), {
        once: true,
      });
      container = document.createElement("div");
      container.style.position = "relative";
      container.style.overflow = "hidden";
      container.append(video, box);
      document.getElementById(elementId).appendChild(container);
      try {
        // starts the decoder's worker
        scanner = new Scanner();
      } catch (error) {
        throwScannerLoadError(error);
      }
      camera = new CameraScanner(video, scanner, {
        scanInterval: 100,
        confirmations: 2,
        region: SCAN_REGION,
        onDetect: (barcode) => {
          if (!stopped) onScanSuccess(barcode.text);
        },
        onError: (error) => {
          if (stopped) return;
          stop();
          onError(error);
        },
      });
      // the camera opens while the decoder loads. Its errors come first: if it can't be opened,
      // another library wouldn't help
      return camera
        .start()
        .then(() => scanner.ready.catch(throwScannerLoadError));
    })
    .catch((error) => {
      // stopping also cancels the loading: not an error
      if (stopped) return;
      stop();
      throw error;
    });

  return { started, stop };
}

export default {
  ScannerLoadError,
  startTapirscanScanner,
};
