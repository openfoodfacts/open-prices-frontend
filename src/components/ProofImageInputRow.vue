<template>
  <v-row>
    <v-col>
      <v-row>
        <v-col cols="12">
          <div class="text-body-2 required">
            <span v-if="multiple">{{ $t("Common.Pictures") }}</span>
            <span v-else>{{ $t("Common.Picture") }}</span>
          </div>

          <!-- Selection menu -->
          <v-menu scroll-strategy="close" :disabled="loading">
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                class="text-body-2"
                block
                spaced="end"
                :prepend-icon="PROOF_ICON"
                append-icon="mdi-menu-down"
                :class="
                  hasProofImageSelected ? 'border-success' : 'border-error'
                "
              >
                <span v-if="hasProofImageSelected">{{
                  $t("Common.PictureSelectedCount", {
                    count: proofImagePreviewList.length,
                  })
                }}</span>
                <span v-else-if="multiple">{{
                  $t("Common.PictureSelectMultiple")
                }}</span>
                <span v-else>{{ $t("Common.PictureSelect") }}</span>
              </v-btn>
            </template>
            <v-list>
              <v-list-item
                :slim="true"
                prepend-icon="mdi-camera"
                @click.prevent="$refs.proofCamera.click()"
              >
                <span class="d-sm-none">{{
                  $t("AddPriceSingle.PriceDetails.Picture")
                }}</span>
                <span class="d-none d-sm-inline-flex">{{
                  $t("AddPriceSingle.PriceDetails.TakePicture")
                }}</span>
              </v-list-item>
              <v-divider class="mt-2 mb-2" />
              <v-list-item
                :slim="true"
                prepend-icon="mdi-image-plus"
                @click.prevent="$refs.proofGallery.click()"
              >
                <span class="d-sm-none">{{
                  $t("AddPriceSingle.PriceDetails.Gallery")
                }}</span>
                <span class="d-none d-sm-inline-flex">{{
                  $t("AddPriceSingle.PriceDetails.SelectFromGallery")
                }}</span>
              </v-list-item>
              <v-divider v-if="!typePriceTagOnly" class="mt-2 mb-2" />
              <v-list-item
                v-if="!typePriceTagOnly"
                :slim="true"
                prepend-icon="mdi-file-pdf-box"
                @click.prevent="$refs.proofPdf.click()"
              >
                {{ $t("AddPriceSingle.PriceDetails.SelectPdf") }}
              </v-list-item>
              <v-divider v-if="!hideRecentProofChoice" class="mt-2 mb-2" />
              <v-list-item
                v-if="!hideRecentProofChoice"
                :slim="true"
                prepend-icon="mdi-receipt-text-clock"
                @click="userRecentProofsDialog = true"
              >
                <span class="d-sm-none">{{
                  $t("AddPriceSingle.PriceDetails.RecentProof")
                }}</span>
                <span class="d-none d-sm-inline-flex">{{
                  $t("AddPriceSingle.PriceDetails.SelectRecentProof")
                }}</span>
              </v-list-item>
            </v-list>
          </v-menu>

          <!-- Hidden inputs -->
          <v-file-input
            ref="proofCamera"
            v-model="proofImageList"
            class="d-none overflow-hidden"
            capture="environment"
            accept="image/*"
            :multiple="multiple"
            :loading="loading"
            @click:clear="clearProof"
          />
          <v-file-input
            ref="proofGallery"
            v-model="proofImageList"
            class="d-none overflow-hidden"
            accept="image/*, .heic, .heif"
            :multiple="multiple"
            :loading="loading"
            @click:clear="clearProof"
          />
          <!-- own input: phones may open a file browser instead of the gallery if it also accepts PDFs -->
          <v-file-input
            v-if="!typePriceTagOnly"
            ref="proofPdf"
            v-model="proofImageList"
            class="d-none overflow-hidden"
            accept="application/pdf, .pdf"
            :multiple="multiple"
            :loading="loading"
            @click:clear="clearProof"
          />
        </v-col>
      </v-row>

      <v-row
        v-if="showProofImagePreviewList"
        class="mt-0"
        :dense="$vuetify.display.xs"
      >
        <v-col
          v-for="(proofImagePreview, index) in proofImagePreviewList"
          :key="proofImagePreview"
          :cols="proofImagePreviewList.length === 1 ? 12 : 6"
        >
          <v-card class="d-flex flex-column" height="100%">
            <v-card-text class="flex-grow-1 pa-2">
              <!-- PDF, or the browser can't display this file (ex: HEIC) -->
              <div
                v-if="!hasPreview(index)"
                class="text-center text-medium-emphasis py-4"
                data-name="proof-image-preview-fallback"
              >
                <v-icon
                  size="64"
                  :icon="
                    isPdf(getProofImage(index))
                      ? 'mdi-file-pdf-box'
                      : PROOF_ICON
                  "
                />
                <div class="text-body-2 text-break">
                  {{ getProofImage(index)?.name }}
                </div>
              </div>
              <v-img
                v-else
                :src="proofImagePreview"
                max-height="200px"
                @error="proofImagePreviewErrorList.push(proofImagePreview)"
              />
            </v-card-text>
            <v-divider />
            <v-card-actions>
              <v-spacer />
              <v-btn
                v-if="typeReceiptOnly && hasPreview(index)"
                color="info"
                variant="outlined"
                prepend-icon="mdi-crop"
                size="small"
                @click="cropReceipt"
              >
                {{ $t("Common.Crop") }}
              </v-btn>
              <v-btn
                v-if="typeReceiptOnly"
                color="warning"
                variant="outlined"
                prepend-icon="mdi-account-off"
                size="small"
                @click="anonymizeReceipt"
              >
                {{ $t("ReceiptAnonymize.Anonymize") }}
              </v-btn>
              <v-btn
                color="error"
                variant="outlined"
                prepend-icon="mdi-delete"
                size="small"
                @click="removeImage(index)"
              >
                {{ $t("Common.Delete") }}
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>

      <UserRecentProofsDialog
        v-if="userRecentProofsDialog"
        v-model="userRecentProofsDialog"
        :typePriceTagOnly="typePriceTagOnly"
        :typeReceiptOnly="typeReceiptOnly"
        @recentProofSelected="recentProofSelected($event)"
        @close="userRecentProofsDialog = false"
      />
      <ReceiptCropDialog
        v-if="showReceiptCropDialog"
        v-model="showReceiptCropDialog"
        :proofImage="firstProofImage"
        @done="cropDone"
        @close="showReceiptCropDialog = false"
      />
    </v-col>
  </v-row>
</template>

<script>
import { defineAsyncComponent } from "vue";
import constants from "../constants";
import proof_utils from "../utils/proof.js";

export default {
  components: {
    UserRecentProofsDialog: defineAsyncComponent(
      () => import("../components/UserRecentProofsDialog.vue"),
    ),
    ReceiptCropDialog: defineAsyncComponent(
      () => import("../components/ReceiptCropDialog.vue"),
    ),
  },
  props: {
    proofImageForm: {
      type: Object,
      default: () => ({
        type: null,
        proof_id: null,
      }),
    },
    typePriceTagOnly: {
      type: Boolean,
      default: false,
    },
    typeReceiptOnly: {
      type: Boolean,
      default: false,
    },
    hideRecentProofChoice: {
      type: Boolean,
      default: false,
    },
    hideProofImagePreview: {
      type: Boolean,
      default: false,
    },
    multiple: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["proofList", "anonymizeReceipt"],
  data() {
    return {
      PROOF_ICON: constants.PROOF_ICON,
      PROOF_TYPE_RECEIPT: constants.PROOF_TYPE_RECEIPT,
      // data
      proofImageList: [],
      proofImagePreviewList: [],
      proofImagePreviewErrorList: [], // previews that the browser can't display
      userRecentProofsDialog: false,
      showReceiptCropDialog: false,
      loading: false,
    };
  },
  computed: {
    proofTypeFormFilled() {
      return !!this.proofImageForm.type;
    },
    proofIsTypePriceTag() {
      return (
        this.proofTypeFormFilled &&
        this.proofImageForm.type === constants.PROOF_TYPE_PRICE_TAG
      );
    },
    proofIsTypeReceipt() {
      return (
        this.proofTypeFormFilled &&
        this.proofImageForm.type === constants.PROOF_TYPE_RECEIPT
      );
    },
    hasProofImageSelected() {
      return Array.isArray(this.proofImageList)
        ? this.proofImageList.length
        : !!this.proofImageList;
    },
    firstProofImage() {
      return Array.isArray(this.proofImageList)
        ? this.proofImageList[0]
        : this.proofImageList;
    },
    showProofImagePreviewList() {
      return !this.hideProofImagePreview && this.proofImagePreviewList.length;
    },
  },
  watch: {
    proofImageList: {
      // eslint-disable-next-line no-unused-vars
      handler(newProofImageList, oldProofImageList) {
        // v-file-input returns an object (single) or an array (multiple)
        if (!Array.isArray(newProofImageList)) {
          newProofImageList = [newProofImageList];
        }
        this.revokeAllPreviewUrls();
        this.proofImagePreviewErrorList = [];
        this.proofImagePreviewList = newProofImageList.map((proofImage) =>
          this.getLocalProofUrl(proofImage),
        );
        this.$emit("proofList", newProofImageList);
      },
      // deep: true
    },
  },
  beforeUnmount() {
    this.revokeAllPreviewUrls();
  },
  methods: {
    anonymizeReceipt() {
      this.$emit("anonymizeReceipt");
    },
    cropReceipt() {
      this.showReceiptCropDialog = true;
    },
    cropDone(croppedProofImage) {
      this.showReceiptCropDialog = false;
      this.proofImageList = [croppedProofImage];
    },
    recentProofSelected(proof) {
      this.proofImageList = [proof];
    },
    removeImage(index) {
      if (!Array.isArray(this.proofImageList)) {
        // Only one proof was selected with v-file-input, so we clear everything
        this.clearProof();
      } else {
        this.proofImageList.splice(index, 1);
        const [removedUrl] = this.proofImagePreviewList.splice(index, 1);
        this.revokePreviewUrl(removedUrl);
        this.$emit("proofList", this.proofImageList);
      }
    },
    clearProof() {
      this.revokeAllPreviewUrls();
      this.proofImageList = [];
      this.proofImagePreviewList = [];
      this.proofImageForm.proof_id = null;
    },
    getProofImage(index) {
      return Array.isArray(this.proofImageList)
        ? this.proofImageList[index]
        : this.proofImageList;
    },
    isPdf(proofImage) {
      return (
        proofImage?.type === "application/pdf" ||
        /\.pdf$/i.test(proofImage?.name || "")
      );
    },
    hasPreview(index) {
      // PDFs: some browsers can display them (Safari), but only the first page
      return (
        !this.isPdf(this.getProofImage(index)) &&
        !this.proofImagePreviewErrorList.includes(
          this.proofImagePreviewList[index],
        )
      );
    },
    getLocalProofUrl(blob) {
      if (blob.image_thumb_path) {
        return proof_utils.getImageFullUrl(blob.image_thumb_path);
      }
      return URL.createObjectURL(blob);
    },
    revokePreviewUrl(url) {
      if (typeof url === "string" && url.startsWith("blob:")) {
        URL.revokeObjectURL(url);
      }
    },
    revokeAllPreviewUrls() {
      this.proofImagePreviewList.forEach((url) => this.revokePreviewUrl(url));
    },
  },
};
</script>
