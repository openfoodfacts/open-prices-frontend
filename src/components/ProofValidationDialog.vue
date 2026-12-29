<template>
  <v-dialog scrollable :height="dialogHeight" :width="dialogWidth">
    <v-card :title="$t('ProofValidation.Title')">
      <template #append>
        <PriceAddLink
          v-if="proof"
          :proofId="proof.id"
          display="button"
          target="contribution-assistant"
          class="mr-2"
        />
        <v-btn
          icon="mdi-close"
          variant="text"
          :aria-label="$t('ProofValidation.Close')"
          @click="close"
        />
      </template>

      <v-divider />

      <v-card-text>
        <v-row v-if="loading">
          <v-col align="center">
            <v-progress-circular indeterminate :size="30" />
          </v-col>
        </v-row>

        <v-alert
          v-else-if="!productPriceForms.length"
          type="success"
          variant="tonal"
        >
          {{ $t("ProofValidation.Empty") }}
        </v-alert>

        <v-row v-else :dense="$vuetify.display.xs">
          <v-col
            v-for="(productPriceForm, index) in productPriceForms"
            :key="productPriceForm.id"
            cols="12"
            md="6"
          >
            <ContributionAssistantPriceFormCard
              height="100%"
              :productPriceForm="productPriceForm"
              :hideProductBarcodeScannerTab="true"
              :loading="productPriceForm.loading"
              @updatePriceTagStatus="updatePriceTagStatus(index, $event)"
              @validatePriceTag="validatePriceTag(index)"
            />
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script>
import { defineAsyncComponent } from "vue";
import openPricesApi, { OpenPricesApiError } from "../services/openPricesApi";
import error_utils from "../utils/error.js";
import proof_utils from "../utils/proof.js";
import { hasExtractionPrediction } from "../utils/proofValidation.js";

export default {
  components: {
    ContributionAssistantPriceFormCard: defineAsyncComponent(
      () => import("../components/ContributionAssistantPriceFormCard.vue"),
    ),
    PriceAddLink: defineAsyncComponent(
      () => import("../components/PriceAddLink.vue"),
    ),
  },
  props: {
    proof: {
      type: Object,
      default: null,
    },
  },
  emits: ["validated", "close"],
  data() {
    return {
      priceTagList: [],
      productPriceForms: [],
      loading: false,
    };
  },
  computed: {
    dialogHeight() {
      return this.$vuetify.display.smAndUp ? "80%" : "100%";
    },
    dialogWidth() {
      return this.$vuetify.display.smAndUp ? "80%" : "100%";
    },
  },
  mounted() {
    this.loadPriceTags();
  },
  methods: {
    loadPriceTags() {
      if (!this.proof || !this.proof.id) return;
      this.loading = true;
      this.priceTagList = [];
      this.productPriceForms = [];
      openPricesApi
        .getPriceTags({
          proof_id: this.proof.id,
          status__isnull: true,
          prediction_count__gte: 2,
          size: 100,
        })
        .then((data) => {
          const items = (data && data.items) || [];
          this.priceTagList = items;
          for (const priceTag of items) {
            if (hasExtractionPrediction(priceTag)) {
              this.productPriceForms.push(proof_utils.handlePriceTag(priceTag));
            }
          }
        })
        .catch((error) => error_utils.alertApiError(error))
        .finally(() => {
          this.loading = false;
        });
    },
    updatePriceTagStatus(index, status) {
      const productPriceForm = this.productPriceForms[index];
      const priceTag = this.priceTagList[index];
      if (!productPriceForm || !priceTag) return;
      productPriceForm.loading = true;
      openPricesApi
        .updatePriceTag(priceTag.id, { status })
        .then(() => {
          this.removePriceTag(productPriceForm);
        })
        .catch((error) => error_utils.alertApiError(error))
        .finally(() => {
          productPriceForm.loading = false;
        });
    },
    validatePriceTag(index) {
      const productPriceForm = this.productPriceForms[index];
      if (!productPriceForm) return;
      productPriceForm.loading = true;
      const priceData = {
        ...productPriceForm,
        origins_tags: productPriceForm.origins_tags,
        date: productPriceForm.proof.date,
        location_id: productPriceForm.proof.location_id,
        location_osm_id: productPriceForm.proof.location_osm_id,
        location_osm_type: productPriceForm.proof.location_osm_type,
        proof_id: productPriceForm.proof.id,
      };
      openPricesApi
        .createPriceTagPrice(
          productPriceForm.id,
          Object.assign({}, priceData),
          this.$route.path,
        )
        .then(() => {
          this.removePriceTag(productPriceForm);
        })
        .catch((error) => {
          if (error instanceof OpenPricesApiError && error.status === 409) {
            this.removePriceTag(productPriceForm);
          } else {
            error_utils.alertApiError(error);
          }
        })
        .finally(() => {
          productPriceForm.loading = false;
        });
    },
    removePriceTag(productPriceForm) {
      const index = this.productPriceForms.indexOf(productPriceForm);
      if (index === -1) return;
      this.productPriceForms.splice(index, 1);
      this.priceTagList = this.priceTagList.filter(
        (priceTag) => priceTag.id !== productPriceForm.id,
      );
      this.$emit("validated", this.productPriceForms.length);
    },
    close() {
      this.$emit("close");
    },
  },
};
</script>
