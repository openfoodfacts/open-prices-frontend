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
    alert("Error: compression");
    console.log(JSON.stringify(error));
  });
}

export default {
  compressProofImage,
};
