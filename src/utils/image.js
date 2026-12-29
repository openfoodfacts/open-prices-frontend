import Compressor from "compressorjs";

Compressor.setDefaults({
  checkOrientation: true, // default
  retainExif: true,
  // quality: 0.6,
  mimeType: "image/webp",
  // maxWidth: 3000
});

function compressProofImage(proofImage) {
  return new Promise((resolve, reject) => {
    new Compressor(proofImage, {
      success: resolve,
      error: reject,
    });
  }).catch((error) => {
    // the browser can't read this file (ex: PDF, or HEIC outside of Safari):
    // send the original, the backend converts it (or refuses it)
    console.log("Picture not compressed:", error.message);
    return proofImage;
  });
}

export default {
  compressProofImage,
};
