<template>
  <v-card v-if="step !== 3" height="100%">
    <template v-if="!hideHeader" #title>
      {{ cardTitle }}
    </template>
    <template v-if="!hideHeader" #prepend>
      <v-icon>{{ cardPrependIcon }}</v-icon>
    </template>
    <v-divider v-if="!hideHeader" />
    <v-card-text>
      <!-- v-show: keep the form filled, to come back to it if the upload fails -->
      <v-sheet v-show="step === 1">
        <v-row v-if="showTopAlertOrBanner">
          <v-col>
            <template v-if="proofIsTypePriceTag">
              <ProofPriceTagAddMultiplePromoBanner v-if="!multiple" />
              <ProofPriceTagMultipleAlert v-else />
            </template>
            <template v-else-if="proofIsTypeReceipt">
              <ReceiptAssistantPromoBanner v-if="!assistedByAI" class="mb-3" />
              <ProofReceiptWarningAlert />
            </template>
          </v-col>
        </v-row>
        <ErrorBanner
          v-if="draftUploadError"
          class="mb-3"
          :error="draftUploadError"
          :loading="loading"
          @retry="finalizeDraftProof(receiptDraftProof)"
        />
        <v-alert
          v-if="failedProofList.length"
          type="error"
          variant="tonal"
          border="start"
          role="alert"
          data-name="proof-upload-failed-alert"
          class="mb-3"
        >
          <div class="text-subtitle-2 font-weight-bold mb-2">
            {{ $t("ProofAdd.ProofUploadFailedTitle") }}
          </div>
          <div
            v-for="(failedItem, index) in failedProofList"
            :key="`${failedItem.file.name}-${index}`"
            class="d-flex flex-column flex-sm-row align-start align-sm-center justify-space-between ga-2 mb-2"
            data-name="proof-upload-failed-item"
          >
            <div>
              <div class="text-body-2 font-weight-medium">
                {{
                  $t("ProofAdd.ProofUploadFailedItem", {
                    filename: failedItem.file.name,
                  })
                }}
              </div>
              <div class="text-caption">
                {{ getUploadErrorMessage(failedItem.error) }}
              </div>
            </div>
            <v-btn
              color="error"
              variant="outlined"
              size="small"
              prepend-icon="mdi-refresh"
              class="bg-surface flex-shrink-0"
              :loading="failedItem.retrying"
              data-name="proof-upload-retry-btn"
              @click="retryFailedProof(index)"
            >
              {{ $t("Common.Retry") }}
            </v-btn>
          </div>
        </v-alert>
        <ProofTypeInputRow
          :class="showTopAlertOrBanner ? 'mt-0' : ''"
          :proofTypeForm="proofForm"
          :typePriceTagOnly="typePriceTagOnly"
          :typeReceiptOnly="typeReceiptOnly"
        />
        <LocationInputRow
          class="mt-0"
          :locationForm="proofForm"
          @location="locationObject = $event"
        />
        <ProofImageInputRow
          class="mt-0"
          :proofImageForm="proofForm"
          :typePriceTagOnly="typePriceTagOnly"
          :typeReceiptOnly="typeReceiptOnly"
          :hideRecentProofChoice="hideRecentProofChoice"
          :hideProofImagePreview="receiptDraftProof !== null"
          :multiple="multiple"
          @proofList="proofImageList = $event"
          @anonymizeReceipt="showReceiptAnonymizeDialog = true"
        />
        <v-row v-if="receiptDraftProof" class="mt-0">
          <v-col cols="6">
            <v-card class="d-flex flex-column" height="100%">
              <v-card-text class="flex-grow-1 pa-2">
                <v-img
                  :src="receiptDraftProof.imagePreview"
                  max-height="200px"
                />
              </v-card-text>
              <v-divider />
              <v-card-actions>
                <v-btn
                  v-if="!$vuetify.display.smAndUp"
                  color="error"
                  variant="outlined"
                  icon="mdi-delete"
                  size="small"
                  density="comfortable"
                  :aria-label="$t('Common.Delete')"
                  @click="deleteReceiptDraftProof"
                />
                <v-btn
                  v-else
                  color="error"
                  variant="outlined"
                  prepend-icon="mdi-delete"
                  size="small"
                  @click="deleteReceiptDraftProof"
                >
                  {{ $t("Common.Delete") }}
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-col>
        </v-row>
        <ProofMetadataInputRow
          class="mt-0"
          :proofMetadataForm="proofForm"
          :proofType="proofForm.type"
          :multiple="multiple"
          :assistedByAI="assistedByAI"
          :locationType="locationObject?.type"
        />
      </v-sheet>
      <v-sheet v-if="step === 2">
        <v-progress-linear
          v-model="proofObjectList.length"
          :max="proofImageList.length"
          :color="
            proofImageList.length === proofObjectList.length
              ? 'success'
              : 'primary'
          "
          height="25"
          :indeterminate="proofObjectList.length ? false : true"
          :striped="proofImageList.length !== proofObjectList.length"
          rounded
        >
          <strong>{{
            $t("Common.ProofUploadProgress", {
              numberOfProofsUploaded: proofObjectList.length,
              totalNumberOfProofs: proofImageList.length,
            })
          }}</strong>
        </v-progress-linear>
        <v-alert
          class="mt-4"
          type="warning"
          variant="outlined"
          density="compact"
        >
          {{ $t("ProofAdd.ProofUploadProgressWarning") }}
        </v-alert>
      </v-sheet>
    </v-card-text>
    <v-divider v-if="step === 1" />
    <v-card-actions v-if="step === 1">
      <v-spacer v-if="$vuetify.display.smAndUp" />
      <v-btn
        class="float-right"
        color="primary"
        variant="flat"
        type="submit"
        :block="!$vuetify.display.smAndUp"
        :disabled="!proofFormFilled"
        @click="uploadProofList"
      >
        <span v-if="multiple && proofImageList.length">{{
          $t("Common.UploadMultipleProofs", { count: proofImageList.length })
        }}</span>
        <span v-else>{{ $t("Common.Upload") }}</span>
      </v-btn>
    </v-card-actions>
  </v-card>

  <v-sheet v-else>
    <v-alert
      v-if="failedProofList.length && proofObjectList.length"
      type="success"
      variant="outlined"
      density="compact"
      class="mb-3"
      :text="$t('Common.ProofUploadedCount', { count: proofObjectList.length })"
    />
    <v-alert
      v-if="failedProofList.length"
      type="error"
      variant="tonal"
      border="start"
      role="alert"
      data-name="proof-upload-failed-alert"
      class="mb-3"
    >
      <div class="text-subtitle-2 font-weight-bold mb-2">
        {{ $t("ProofAdd.ProofUploadFailedTitle") }}
      </div>
      <div
        v-for="(failedItem, index) in failedProofList"
        :key="`${failedItem.file.name}-${index}`"
        class="d-flex flex-column flex-sm-row align-start align-sm-center justify-space-between ga-2 mb-2"
        data-name="proof-upload-failed-item"
      >
        <div>
          <div class="text-body-2 font-weight-medium">
            {{
              $t("ProofAdd.ProofUploadFailedItem", {
                filename: failedItem.file.name,
              })
            }}
          </div>
          <div class="text-caption">
            {{ getUploadErrorMessage(failedItem.error) }}
          </div>
        </div>
        <v-btn
          color="error"
          variant="outlined"
          size="small"
          prepend-icon="mdi-refresh"
          class="bg-surface flex-shrink-0"
          :loading="failedItem.retrying"
          data-name="proof-upload-retry-btn"
          @click="retryFailedProof(index)"
        >
          {{ $t("Common.Retry") }}
        </v-btn>
      </div>
    </v-alert>
    <ProofCard
      v-for="(proofObject, index) in proofObjectList"
      :key="index"
      mode="Uploaded"
      :proof="proofObject"
      :hideActionMenuButton="true"
      :showImageThumb="proofCardShowImageThumb"
      :readonly="true"
    />
  </v-sheet>

  <ReceiptAnonymizerDialog
    v-if="showReceiptAnonymizeDialog"
    v-model="showReceiptAnonymizeDialog"
    :proofImage="proofImageList[0]"
    @done="receiptAnonymizeDone"
  />
  <v-snackbar v-model="proofDateSuccessMessage" color="primary" :timeout="2000">
    {{ $t("AddPriceSingle.PriceDetails.ProofDateChanged") }}
  </v-snackbar>
  <v-snackbar
    v-model="proofSelectedSuccessMessage"
    color="success"
    :timeout="2000"
  >
    {{ $t("AddPriceSingle.PriceDetails.ProofSelected") }}
  </v-snackbar>
</template>

<script>
import ExifReader from "exifreader";
import { defineAsyncComponent } from "vue";
import { mapStores } from "pinia";
import { useAppStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import date_utils from "../utils/date.js";
import error_utils from "../utils/error.js";
import image_utils from "../utils/image.js";
import proof_utils from "../utils/proof.js";

export default {
  components: {
    ErrorBanner: defineAsyncComponent(
      () => import("../components/ErrorBanner.vue"),
    ),
    ProofPriceTagAddMultiplePromoBanner: defineAsyncComponent(
      () => import("../components/ProofPriceTagAddMultiplePromoBanner.vue"),
    ),
    ProofPriceTagMultipleAlert: defineAsyncComponent(
      () => import("../components/ProofPriceTagMultipleAlert.vue"),
    ),
    ReceiptAssistantPromoBanner: defineAsyncComponent(
      () => import("../components/ReceiptAssistantPromoBanner.vue"),
    ),
    ProofReceiptWarningAlert: defineAsyncComponent(
      () => import("../components/ProofReceiptWarningAlert.vue"),
    ),
    ProofTypeInputRow: defineAsyncComponent(
      () => import("../components/ProofTypeInputRow.vue"),
    ),
    LocationInputRow: defineAsyncComponent(
      () => import("../components/LocationInputRow.vue"),
    ),
    ProofImageInputRow: defineAsyncComponent(
      () => import("../components/ProofImageInputRow.vue"),
    ),
    ProofMetadataInputRow: defineAsyncComponent(
      () => import("../components/ProofMetadataInputRow.vue"),
    ),
    ProofCard: defineAsyncComponent(
      () => import("../components/ProofCard.vue"),
    ),
    ReceiptAnonymizerDialog: defineAsyncComponent(
      () => import("../components/ReceiptAnonymizerDialog.vue"),
    ),
  },
  props: {
    hideHeader: {
      type: Boolean,
      default: false,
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
    multiple: {
      type: Boolean,
      default: false,
    },
    assistedByAI: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["proof", "done"],
  data() {
    return {
      step: 1, // 1: form; 2: uploading; 3: done
      // form
      proofForm: {
        type: null, // see initProofForm
        location_id: null,
        location_osm_id: null,
        location_osm_type: "",
        date: date_utils.currentDate(),
        currency: null, // see initProofForm
        receipt_price_count: null,
        receipt_price_total: null,
        receipt_online_delivery_costs: null,
        owner_consumption: true, // will be ignored if type is not receipt
        owner_comment: null,
        ready_for_price_tag_validation: null, // see initProofForm
        proof_id: null,
      },
      // data
      locationObject: null, // location selected
      proofDateSuccessMessage: false,
      proofSelectedSuccessMessage: false,
      proofSuccessMessage: false,
      proofImageList: [], // images to upload
      proofObjectList: [], // images uploaded
      failedProofList: [], // { file, error, retrying }
      draftUploadError: null,
      loading: false,
      receiptDraftProof: null,
      showReceiptAnonymizeDialog: false,
    };
  },
  computed: {
    ...mapStores(useAppStore),
    cardTitle() {
      return this.multiple ? this.$t("Common.Proofs") : this.$t("Common.Proof");
    },
    cardPrependIcon() {
      return this.multiple ? "mdi-image-multiple" : "mdi-image";
    },
    proofTypeFormFilled() {
      return !!this.proofForm.type;
    },
    proofIsTypePriceTag() {
      return (
        this.proofTypeFormFilled &&
        this.proofForm.type === constants.PROOF_TYPE_PRICE_TAG
      );
    },
    proofIsTypeReceipt() {
      return (
        this.proofTypeFormFilled &&
        this.proofForm.type === constants.PROOF_TYPE_RECEIPT
      );
    },
    showTopAlertOrBanner() {
      return this.proofIsTypePriceTag || this.proofIsTypeReceipt;
    },
    proofImageFormFilled() {
      return !!this.proofImageList.length;
    },
    proofLocationFormFilled() {
      let keysOSM = ["location_osm_id", "location_osm_type"];
      let keysONLINE = ["location_id"];
      return (
        Object.keys(this.proofForm)
          .filter((k) => keysOSM.includes(k))
          .every((k) => !!this.proofForm[k]) ||
        Object.keys(this.proofForm)
          .filter((k) => keysONLINE.includes(k))
          .every((k) => !!this.proofForm[k])
      );
    },
    proofMetadataFormFilled() {
      let keys = ["date", "currency"];
      return Object.keys(this.proofForm)
        .filter((k) => keys.includes(k))
        .every((k) => !!this.proofForm[k]);
    },
    proofFormFilled() {
      return (
        this.proofTypeFormFilled &&
        this.proofImageFormFilled &&
        this.proofLocationFormFilled &&
        this.proofMetadataFormFilled
      );
    },
    proofCardShowImageThumb() {
      return this.multiple ? true : false;
    },
  },
  watch: {
    // eslint-disable-next-line no-unused-vars
    proofImageList(newProofImageList, oldProofImageList) {
      this.handleProofImageList();
    },
    // eslint-disable-next-line no-unused-vars
    proofObjectList(newProofObjectList, oldProofObjectList) {
      // proof uploaded
      this.$emit("proof", newProofObjectList[0]);
      this.proofForm.proof_id = newProofObjectList[0].id;
      this.proofForm.location_id = newProofObjectList[0].location_id;
      // all proofs uploaded
      if (this.proofObjectList.length === this.proofImageList.length) {
        this.step = 3;
        this.$emit("done", this.proofObjectList.length);
      }
    },
    // eslint-disable-next-line no-unused-vars
    typePriceTagOnly(newTypePriceTagOnly, oldTypePriceTagOnly) {
      this.initProofForm();
    },
    // eslint-disable-next-line no-unused-vars
    typeReceiptOnly(newTypeReceiptOnly, oldTypeReceiptOnly) {
      this.initProofForm();
    },
  },
  mounted() {
    this.initProofForm();
  },
  methods: {
    initProofForm() {
      if (this.typePriceTagOnly) {
        this.proofForm.type = constants.PROOF_TYPE_PRICE_TAG;
        if (this.multiple) {
          this.proofForm.ready_for_price_tag_validation = true;
        }
      }
      if (this.typeReceiptOnly) {
        this.proofForm.type = constants.PROOF_TYPE_RECEIPT;
      }
      this.proofForm.currency = this.appStore.getUserLastCurrencyUsed;
    },
    handleProofImageList() {
      if (this.proofImageList.length === 0) {
        // The list was fully cleared, nothing to do
        return;
      }
      // can be an existing proof, or a file
      // existing proof: update proofForm + set proofObject
      if (this.proofImageList[0].id) {
        // update proofForm
        this.proofForm.type = this.proofImageList[0].type;
        this.proofForm.proof_id = this.proofImageList[0].id;
        if (this.proofImageList[0].location) {
          this.proofForm.location_id = this.proofImageList[0].location.id;
          this.proofForm.location_osm_id =
            this.proofImageList[0].location.type === constants.LOCATION_TYPE_OSM
              ? this.proofImageList[0].location_osm_id
              : null;
          this.proofForm.location_osm_type =
            this.proofImageList[0].location.type === constants.LOCATION_TYPE_OSM
              ? this.proofImageList[0].location_osm_type
              : "";
        }
        if (this.proofImageList[0].date) {
          this.proofForm.date = this.proofImageList[0].date;
        }
        if (this.proofImageList[0].currency) {
          this.proofForm.currency = this.proofImageList[0].currency;
        }
        // set proofObject
        this.proofSelectedSuccessMessage = true;
        this.proofObjectList = [this.proofImageList[0]];
      }
      // new proof: extract exif data from file
      else {
        ExifReader.load(this.proofImageList[0])
          .then((tags) => {
            if (
              tags["DateTimeOriginal"] &&
              tags["DateTimeOriginal"].description
            ) {
              // exif DateTimeOriginal format: '2024:01:31 20:23:52'
              const imageDateString = tags["DateTimeOriginal"].description
                .substring(0, 10)
                .replaceAll(":", "-");
              if (imageDateString !== this.proofForm.date) {
                this.proofForm.date = imageDateString;
                this.proofDateSuccessMessage = true;
              }
            }
          })
          .catch((error) => {
            // file without exif data
            console.log("No exif data:", error.message);
          });
      }
    },
    getUploadErrorMessage(error) {
      return error_utils.getApiErrorMessage(error);
    },
    uploadProofList() {
      this.step = 2;
      this.failedProofList = [];
      this.draftUploadError = null;
      if (this.receiptDraftProof) {
        this.finalizeDraftProof(this.receiptDraftProof);
        return;
      }
      // chain uploads sequentially (a failed upload doesn't stop the next ones)
      this.proofImageList
        .reduce((promise, proofImage) => {
          return promise.then(() =>
            this.uploadProof(proofImage)
              .then((data) => {
                if (data.id) {
                  this.proofObjectList = this.proofObjectList.concat(data);
                }
              })
              .catch((error) => {
                this.failedProofList.push({
                  file: proofImage,
                  error,
                  retrying: false,
                });
                console.error(error);
              }),
          );
        }, Promise.resolve())
        .then(() => {
          this.loading = false;
          if (this.proofObjectList.length === 0) {
            // all uploads failed: back to the form with inline per-photo error & retry
            this.step = 1;
          } else if (this.proofObjectList.length < this.proofImageList.length) {
            // some uploads failed: keep card mounted on step 3 with inline retry for failed photos
            // (all uploaded: see the proofObjectList watcher which emits done)
            this.step = 3;
          }
        });
    },
    retryFailedProof(index) {
      const failedItem = this.failedProofList[index];
      if (!failedItem || failedItem.retrying) return;
      failedItem.retrying = true;
      this.uploadProof(failedItem.file)
        .then((data) => {
          if (data.id) {
            this.failedProofList.splice(index, 1);
            this.proofObjectList = this.proofObjectList.concat(data);
            if (this.step === 1 && this.failedProofList.length === 0) {
              this.step = 3;
            }
          }
        })
        .catch((error) => {
          failedItem.error = error;
          failedItem.retrying = false;
          console.error(error);
        })
        .finally(() => {
          this.loading = false;
        });
    },
    uploadProof(proofImage) {
      this.loading = true;
      return image_utils
        .compressProofImage(proofImage)
        .then((proofImageCompressed) =>
          openPricesApi.createProof(
            proofImageCompressed,
            this.proofForm,
            this.$route.path,
          ),
        );
    },
    finalizeDraftProof(proofDraft) {
      this.loading = true;
      this.draftUploadError = null;
      openPricesApi
        .finalizeDraftProof(proofDraft.id, this.proofForm, this.$route.path)
        .then((data) => {
          this.loading = false;
          this.proofObjectList = this.proofObjectList.concat(data);
        })
        .catch((error) => {
          this.draftUploadError = error;
          console.error(error);
          this.loading = false;
          this.step = 1; // back to the form (the draft is kept)
        });
    },
    receiptAnonymizeDone(draftProof) {
      this.showReceiptAnonymizeDialog = false;
      this.receiptDraftProof = draftProof;
      this.receiptDraftProof.imagePreview = proof_utils.getImageFullUrl(
        this.receiptDraftProof.file_path,
      );
    },
    deleteReceiptDraftProof() {
      this.receiptDraftProof = null;
      this.proofImageList = [];
      // TODO: API call to delete draft proof. Should be clear, even if unused drafts are deleted after an hour
    },
  },
};
</script>
