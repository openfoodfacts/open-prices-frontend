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

  const stop = () => {
    stopped = true;
    camera?.stop();
    scanner?.dispose();
    video?.remove();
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
      document.getElementById(elementId).appendChild(video);
      try {
        // starts the decoder's worker
        scanner = new Scanner();
      } catch (error) {
        throwScannerLoadError(error);
      }
      camera = new CameraScanner(video, scanner, {
        scanInterval: 100,
        confirmations: 2,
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
