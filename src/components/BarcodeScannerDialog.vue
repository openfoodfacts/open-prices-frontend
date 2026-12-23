<template>
  <v-dialog scrollable :height="dialogHeight" :width="dialogWidth">
    <v-card :title="$t('Common.ProductFind')">
      <template #append>
        <v-icon icon="mdi-close" @click="close" />
      </template>

      <v-divider />

      <v-card-text>
        <v-img
          v-if="barcodeManualInputCroppedImage"
          :src="getImageFullUrl"
          contain
          max-height="50%"
        />
        <v-tabs v-model="currentDisplay" :grow="!$vuetify.display.smAndUp">
          <v-tab v-for="item in displayItems" :key="item.key" :value="item.key">
            <v-icon
              :start="$vuetify.display.smAndUp || !!item.valueSmallScreen"
            >
              {{ item.icon }}
            </v-icon>
            <span v-if="$vuetify.display.smAndUp">{{
              $t("Common." + item.value)
            }}</span>
            <span v-else>
              <span v-if="item.valueSmallScreen">{{
                $t("Common." + item.valueSmallScreen)
              }}</span>
            </span>
          </v-tab>
        </v-tabs>

        <v-tabs-window v-model="currentDisplay" disabled>
          <v-tabs-window-item value="scan">
            <template v-if="barcodeScannerLibrary === 'html5-qrcode'">
              <v-alert
                v-if="scannerError"
                type="error"
                variant="outlined"
                density="compact"
                class="mb-2"
                :text="
                  $t('BarcodeScanner.CameraError', { error: scannerError })
                "
              />
              <div
                v-if="cameraList.length > 1"
                class="d-flex align-center mt-2 mb-2"
              >
                <v-select
                  :model-value="selectedCameraId"
                  :items="cameraList"
                  item-title="label"
                  item-value="id"
                  :label="$t('BarcodeScanner.Camera')"
                  density="compact"
                  hide-details
                  :disabled="isSwitchingCamera"
                  prepend-inner-icon="mdi-camera-outline"
                  @update:modelValue="onCameraChange"
                />
                <v-btn
                  class="ml-2"
                  icon="mdi-camera-flip-outline"
                  variant="text"
                  :loading="isSwitchingCamera"
                  :disabled="isSwitchingCamera"
                  :title="$t('BarcodeScanner.SwitchCamera')"
                  :aria-label="$t('BarcodeScanner.SwitchCamera')"
                  @click="switchCameraNext"
                />
              </div>
              <div id="reader" width="500px" />
            </template>
            <barcode-scanner
              v-else-if="barcodeScannerLibrary === 'off-barcode-scanner'"
              runScanner="true"
              @barcode-scanner-state="onScanStateChanged"
            />
          </v-tabs-window-item>

          <v-tabs-window-item value="type">
            <v-form class="mb-4" @submit.prevent="barcodeSearchOrSend">
              <v-text-field
                ref="barcodeManualInput"
                v-model="barcodeManualForm.barcode"
                :label="$t('Common.Barcode')"
                type="text"
                inputmode="numeric"
                :pattern="
                  barcodeManualInputMode === 'search' ? '[0-9*]+' : '[0-9]+'
                "
                prepend-inner-icon="mdi-barcode"
                :hint="barcodeManualInputLength"
                clearable
                persistent-hint
                @update:modelValue="
                  (newValue) =>
                    (barcodeManualForm.barcode =
                      numericAndWildcardOnly(newValue))
                "
              >
                <template #append-inner>
                  <v-btn
                    color="primary"
                    :icon="
                      barcodeManualInputMode === 'search'
                        ? 'mdi-magnify'
                        : 'mdi-plus'
                    "
                    :disabled="!barcodeManualForm.barcode"
                    @click="barcodeSearchOrSend"
                  />
                </template>
              </v-text-field>
            </v-form>

            <!-- results -->
            <ProductCard
              v-for="product in productSearchResultList"
              :key="product"
              :product="product"
              :hideCategoriesAndLabels="true"
              :hideActionMenuButton="true"
              :readonly="true"
              elevation="1"
              @click="barcodeSend(product.code)"
            />

            <div v-if="barcodeManualInputSimilarBarcodeList.length">
              <h3 class="mt-4 mb-1">
                {{ $t("BarcodeScanner.SimilarBarcodes") }}
              </h3>
              <p class="mb-2">
                {{ $t("BarcodeScanner.SimilarBarcodesExplanation") }}
              </p>
              <v-row :dense="$vuetify.display.xs">
                <v-col
                  v-for="similarProduct in productSimilarBarcodeResultList"
                  :key="similarProduct.code"
                  cols="12"
                  sm="6"
                  md="4"
                  xl="3"
                >
                  <ProductCard
                    :product="similarProduct"
                    :hideCategoriesAndLabels="true"
                    :hideActionMenuButton="true"
                    :hideProductBarcode="false"
                    :readonly="true"
                    elevation="1"
                    @click="barcodeSend(similarProduct.code)"
                  />
                </v-col>
              </v-row>
            </div>
          </v-tabs-window-item>
        </v-tabs-window>
      </v-card-text>

      <v-divider v-if="currentDisplay === 'scan'" />

      <v-card-actions v-if="currentDisplay === 'scan'" class="justify-end">
        <div>
          <i18n-t keypath="BarcodeScanner.Htlm5-qrcode.Text" tag="span">
            <template #url>
              <a
                v-if="barcodeScannerLibrary === 'html5-qrcode'"
                :href="HTML5_QRCODE_URL"
                target="_blank"
                rel="noopener noreferrer"
                >{{ HTML5_QRCODE_NAME }}</a
              >
              <a
                v-else
                :href="BARCODE_SCANNER_URL"
                target="_blank"
                rel="noopener noreferrer"
                >{{ BARCODE_SCANNER_NAME }}</a
              >
            </template>
          </i18n-t>
        </div>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import "@webcomponents/webcomponentsjs/webcomponents-loader.js";
import "@openfoodfacts/openfoodfacts-webcomponents";
import { defineAsyncComponent } from "vue";
import { mapStores } from "pinia";
import { useAppStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import openFoodFactsApi from "../services/openFoodFactsApi";
import constants from "../constants";
import utils from "../utils.js";
import barcode_scanner_utils from "../utils/barcodeScanner.js";
import proof_utils from "../utils/proof.js";

export default {
  components: {
    ProductCard: defineAsyncComponent(
      () => import("../components/ProductCard.vue"),
    ),
  },
  props: {
    hideBarcodeScannerTab: {
      type: Boolean,
      default: false,
    },
    barcodeManualInputMode: {
      type: String,
      default: "search", // 'add'
    },
    barcodeManualInputPrefillValue: {
      type: String,
      default: "",
    },
    barcodeManualInputCroppedImage: {
      type: String,
      default: "",
    },
    barcodeManualInputSimilarBarcodeList: {
      // backend sometimes returns similar_barcodes, sorted by increasing Levenshtein distance
      type: Array,
      default: () => [],
      example: [
        { barcode: "123", distance: 1 },
        { barcode: "456", distance: 2 },
      ],
    },
  },
  emits: ["barcode", "close"],
  data() {
    return {
      scanner: null,
      scannerStartTimeout: null,
      scannerError: null,
      isUnmounted: false,
      cameraList: [],
      selectedCameraId: null,
      camerasPromise: null,
      scannerSessionId: 0,
      isSwitchingCamera: false,
      barcodeManualForm: {
        barcode: "",
      },
      productSearchResultList: [],
      productSimilarBarcodeResultList: [],
      // config
      currentDisplay: null, // see mounted
      HTML5_QRCODE_URL: "https://github.com/mebjas/html5-qrcode",
      HTML5_QRCODE_NAME: "html5-qrcode",
      BARCODE_SCANNER_URL:
        "https://github.com/openfoodfacts/openfoodfacts-webcomponents",
      BARCODE_SCANNER_NAME: "openfoodfacts-webcomponents",
      barcodeScannerLibrary: null, // see mounted
    };
  },
  computed: {
    ...mapStores(useAppStore),
    dialogHeight() {
      return this.$vuetify.display.smAndUp ? "80%" : "100%";
    },
    dialogWidth() {
      return this.$vuetify.display.smAndUp ? "80%" : "100%";
    },
    displayItems() {
      if (this.hideBarcodeScannerTab) {
        return constants.PRODUCT_SELECTOR_DISPLAY_LIST.filter(
          (item) => item.key !== constants.PRODUCT_SELECTOR_DISPLAY_LIST[0].key,
        );
      }
      return constants.PRODUCT_SELECTOR_DISPLAY_LIST;
    },
    getImageFullUrl() {
      return proof_utils.getImageFullUrl(this.barcodeManualInputCroppedImage);
    },
    barcodeManualInputLength() {
      if (!this.barcodeManualForm.barcode) return "0";
      return this.barcodeManualForm.barcode.length.toString();
    },
    qrcodeScannerActive() {
      // the scan tab and the library are set independently (v-tabs selects a tab on mount,
      // the library is resolved asynchronously): start the scanner once both are known
      return (
        this.currentDisplay ===
          constants.PRODUCT_SELECTOR_DISPLAY_LIST[0].key &&
        !this.hideBarcodeScannerTab &&
        this.barcodeScannerLibrary === "html5-qrcode"
      );
    },
  },
  watch: {
    currentDisplay(value) {
      if (value === constants.PRODUCT_SELECTOR_DISPLAY_LIST[0].key) {
        if (this.hideBarcodeScannerTab) {
          this.currentDisplay = constants.PRODUCT_SELECTOR_DISPLAY_LIST[1].key;
        }
      } else {
        // type
        window.setTimeout(() => this.$refs.barcodeManualInput?.focus?.(), 200);
      }
    },
    qrcodeScannerActive(active) {
      if (active) {
        this.initCameras();
        // wait for the #reader element to be rendered
        this.scannerStartTimeout = window.setTimeout(
          () => this.createQrcodeScanner(),
          200,
        );
      } else {
        this.stopQrcodeScanner();
      }
    },
  },
  mounted() {
    // init tab
    this.currentDisplay = this.appStore.user.barcode_scanner_default_mode;
    // init search(s)
    if (this.barcodeManualInputPrefillValue) {
      this.barcodeManualForm.barcode = this.barcodeManualInputPrefillValue;
      this.barcodeSearchOrSend();
    }
    if (this.barcodeManualInputSimilarBarcodeList.length) {
      for (let barcode of this.barcodeManualInputSimilarBarcodeList) {
        this.productSimilarBarcodeResultList.push({
          code: barcode.barcode,
          price_count: 0,
        });
        this.getProduct(barcode.barcode, false);
      }
    }
    // init library (the qrcodeScannerActive watcher starts the scanner)
    barcode_scanner_utils
      .getBarcodeScannerLibrary(this.appStore.user.barcode_scanner_library)
      .then((barcodeScannerLibrary) => {
        if (this.isUnmounted) return;
        this.barcodeScannerLibrary = barcodeScannerLibrary;
      });
  },
  beforeUnmount() {
    this.isUnmounted = true;
    // the dialog can be unmounted without calling close() (click outside, back button):
    // release the camera, otherwise it stays busy and the next scanner can't start
    this.stopQrcodeScanner();
  },
  methods: {
    initCameras() {
      if (this.camerasPromise && this.cameraList.length > 0) {
        return this.camerasPromise;
      }
      this.camerasPromise = barcode_scanner_utils
        .getCameras()
        .then((cameras) => {
          if (this.isUnmounted) return cameras;
          if (cameras && cameras.length > 0) {
            this.cameraList = cameras;
            const preferredCameraId =
              barcode_scanner_utils.getPreferredCameraId(
                cameras,
                this.appStore.user.barcode_scanner_camera_id,
              );
            if (preferredCameraId && !this.selectedCameraId) {
              this.selectedCameraId = preferredCameraId;
            }
          }
          return cameras;
        })
        .catch(() => []);
      return this.camerasPromise;
    },
    createQrcodeScanner(cameraId = null, isRetry = false) {
      this.scannerStartTimeout = null;
      this.scannerError = null;
      this.scannerSessionId = (this.scannerSessionId || 0) + 1;
      const currentSessionId = this.scannerSessionId;

      return this.resolveTargetCamera(cameraId, isRetry).then(
        (targetCameraId) => {
          if (
            this.isUnmounted ||
            !this.qrcodeScannerActive ||
            this.scannerSessionId !== currentSessionId
          ) {
            return;
          }
          const cameraConfig = targetCameraId || { facingMode: "environment" };
          this.scanner = barcode_scanner_utils.startHtml5QrcodeScanner(
            "reader",
            this.barcodeSend,
            cameraConfig,
          );
          return this.scanner.started
            .then((scannerInstance) => {
              if (
                this.isUnmounted ||
                !scannerInstance ||
                this.scannerSessionId !== currentSessionId
              ) {
                return;
              }
              this.loadCameras(scannerInstance);
            })
            .catch((error) => {
              if (this.scannerSessionId !== currentSessionId) return;
              if (!isRetry && targetCameraId) {
                console.warn(
                  `Failed to start scanner with camera ${targetCameraId}, retrying with fallback`,
                  error,
                );
                const stopPromise = this.stopQrcodeScanner();
                const retrySessionId = this.scannerSessionId;
                return stopPromise.then(() => {
                  if (
                    this.isUnmounted ||
                    !this.qrcodeScannerActive ||
                    this.scannerSessionId !== retrySessionId
                  ) {
                    return;
                  }
                  return this.createQrcodeScanner(null, true);
                });
              }
              this.scannerError = error?.message || String(error);
              console.error(error);
            });
        },
      );
    },
    resolveTargetCamera(cameraId, isRetry) {
      if (isRetry) {
        return Promise.resolve(null);
      }
      if (cameraId) {
        return Promise.resolve(cameraId);
      }
      const savedCameraId = this.appStore.user.barcode_scanner_camera_id;
      if (this.cameraList && this.cameraList.length > 0) {
        if (
          this.selectedCameraId &&
          this.cameraList.some((c) => c.id === this.selectedCameraId)
        ) {
          return Promise.resolve(this.selectedCameraId);
        }
        if (
          savedCameraId &&
          this.cameraList.some((c) => c.id === savedCameraId)
        ) {
          return Promise.resolve(savedCameraId);
        }
        const preferredCameraId = barcode_scanner_utils.getPreferredCameraId(
          this.cameraList,
          savedCameraId,
        );
        return Promise.resolve(preferredCameraId);
      }
      if (this.camerasPromise) {
        return this.camerasPromise.then((cameras) => {
          if (this.isUnmounted) return null;
          if (cameras && cameras.length > 0) {
            return barcode_scanner_utils.getPreferredCameraId(
              cameras,
              savedCameraId,
            );
          }
          return null;
        });
      }
      return Promise.resolve(null);
    },
    loadCameras(scannerInstance) {
      barcode_scanner_utils.getCameras().then((cameras) => {
        if (this.isUnmounted) return;
        if (!cameras || cameras.length === 0) return;
        this.cameraList = cameras;

        let activeDeviceId = null;
        try {
          const settings = scannerInstance?.getRunningTrackSettings?.();
          activeDeviceId = settings?.deviceId;
        } catch (e) {
          console.warn(e);
        }

        if (activeDeviceId && cameras.some((c) => c.id === activeDeviceId)) {
          this.selectedCameraId = activeDeviceId;
        } else if (!this.selectedCameraId) {
          const preferredCameraId = barcode_scanner_utils.getPreferredCameraId(
            cameras,
            this.appStore.user.barcode_scanner_camera_id,
          );
          this.selectedCameraId = preferredCameraId || cameras[0].id;
        }
      });
    },
    onCameraChange(newCameraId) {
      if (!newCameraId) return;
      if (newCameraId === this.selectedCameraId && !this.scannerError) return;
      this.selectedCameraId = newCameraId;
      this.appStore.setBarcodeScannerCameraId(newCameraId);
      this.isSwitchingCamera = true;
      const stopPromise = this.stopQrcodeScanner();
      const switchSessionId = this.scannerSessionId;
      stopPromise
        .then(() => {
          if (
            this.isUnmounted ||
            !this.qrcodeScannerActive ||
            this.scannerSessionId !== switchSessionId
          ) {
            return;
          }
          return this.createQrcodeScanner(newCameraId);
        })
        .finally(() => {
          this.isSwitchingCamera = false;
        });
    },
    switchCameraNext() {
      if (
        !this.cameraList ||
        this.cameraList.length <= 1 ||
        this.isSwitchingCamera
      ) {
        return;
      }
      const currentIndex = this.cameraList.findIndex(
        (camera) => camera.id === this.selectedCameraId,
      );
      const nextIndex =
        currentIndex >= 0 ? (currentIndex + 1) % this.cameraList.length : 0;
      const nextCamera = this.cameraList[nextIndex];
      if (nextCamera) {
        this.onCameraChange(nextCamera.id);
      }
    },
    stopQrcodeScanner() {
      this.scannerSessionId = (this.scannerSessionId || 0) + 1;
      window.clearTimeout(this.scannerStartTimeout);
      this.scannerStartTimeout = null;
      let stopPromise = Promise.resolve();
      if (this.scanner) {
        stopPromise = this.scanner.stop();
        this.scanner = null;
      }
      return stopPromise;
    },
    onScanStateChanged(state) {
      if (state.detail.state === "detected") {
        this.barcodeSend(state.detail.barcode);
      }
    },
    numericAndWildcardOnly(value) {
      return utils.numericAndWildcardOnly(value);
    },
    barcodeSearchOrSend() {
      this.barcodeManualForm.barcode = this.barcodeManualForm.barcode.trim();
      if (this.barcodeManualInputMode === "search") {
        this.$refs.barcodeManualInput?.blur?.();
        if (this.barcodeManualForm.barcode.includes("*")) {
          this.searchProduct(this.barcodeManualForm.barcode);
        } else {
          this.getProduct(this.barcodeManualForm.barcode, true);
        }
      } else {
        this.barcodeSend(this.barcodeManualForm.barcode);
      }
    },
    getProduct(code, search = true) {
      if (search) {
        this.productSearchResultList = [];
      }
      openPricesApi
        .getProductByCode(code)
        .catch((error) => {
          if (error.status === 404) return { code: code, price_count: 0 }; // product not in Open Prices (yet)
          throw error;
        })
        .then((product) => {
          if (search) {
            this.productSearchResultList.push(product);
          } else {
            const similarBarcodeResultIndex =
              this.barcodeManualInputSimilarBarcodeList.findIndex(
                (item) => item.barcode === code,
              );
            this.productSimilarBarcodeResultList[similarBarcodeResultIndex] =
              product;
          }
        })
        .catch((error) => {
          alert(this.$t("Common.ServerError"));
          console.log(error);
        });
    },
    searchProduct(code) {
      this.productSearchResultList = [];
      openFoodFactsApi
        .searchaliciousProductSearch(code)
        .then((data) => {
          for (let product of data["hits"]) {
            if (product["code"]) {
              product["source"] = "off";
              product["brands"] = product["brands"].join(","); // returns an array instead of a string
              // product['product_quantity'] = product['product_quantity'] || product['quantity']  // product_quantity not yet returned
              if (product["quantity"]) {
                product["product_name"] += ` (${product["quantity"]})`;
              }
              this.productSearchResultList.push(product);
            }
          }
        })
        .catch((error) => {
          alert(this.$t("Common.ServerError"));
          console.log(error);
        });
    },
    barcodeSend(barcode) {
      this.$emit("barcode", barcode);
      this.close();
    },
    close() {
      this.stopQrcodeScanner();
      this.$emit("close");
    },
  },
};
</script>
