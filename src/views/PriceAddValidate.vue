<template>
  <v-row v-if="!loading">
    <v-col>
      <v-chip
        label
        variant="text"
        prepend-icon="mdi-checkbox-marked-circle-plus-outline"
      >
        {{ $t("Common.PriceToValidateCount", { count: priceTagTotal }) }}
      </v-chip>
      <FilterMenu
        kind="priceTag"
        :currentFilterList="currentFilterList"
        @update:currentFilterList="updateFilterList($event)"
      />
      <CountryFilter
        :currentCountry="countryFilter"
        @update:currentCountry="updateCountryFilter($event)"
      />
      <v-btn
        v-if="$vuetify.display.mdAndUp"
        size="x-small"
        prepend-icon="mdi-view-agenda-outline"
        :active="displayOneColumn"
        :aria-pressed="displayOneColumn"
        @click="toggleDisplayOneColumn"
      >
        {{ $t("Common.DisplayOneColumn") }}
      </v-btn>
    </v-col>
  </v-row>

  <v-row class="mt-0" :dense="$vuetify.display.xs">
    <v-col
      v-for="(productPriceForm, index) in productPriceForms"
      :key="index"
      cols="12"
      :md="displayOneColumn ? 12 : 6"
      :xl="displayOneColumn ? 12 : 4"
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

  <v-row v-if="loading">
    <v-col align="center">
      <v-progress-circular indeterminate :size="30" />
    </v-col>
  </v-row>

  <v-snackbar v-model="priceRemovedMessage" color="warning" :timeout="1000">
    {{ $t("Common.Thanks") }}
  </v-snackbar>
  <v-snackbar v-model="priceSuccessMessage" color="success" :timeout="1000">
    {{ $t("AddPriceMultiple.ProductPriceDetails.PriceUploaded") }}
  </v-snackbar>
  <v-snackbar
    v-model="priceTagAlreadyHandledMessage"
    color="info"
    :timeout="2000"
  >
    {{ $t("Common.PriceTagAlreadyHandled") }}
  </v-snackbar>
</template>

<script>
import { mapStores } from "pinia";
import { defineAsyncComponent } from "vue";
import constants from "../constants.js";
import openPricesApi, { OpenPricesApiError } from "../services/openPricesApi";
import { useAppStore } from "../store.js";
import date_utils from "../utils/date.js";
import geo_utils from "../utils/geo.js";
import proof_utils from "../utils/proof.js";
import utils from "../utils.js";

export default {
  components: {
    FilterMenu: defineAsyncComponent(
      () => import("../components/FilterMenu.vue"),
    ),
    CountryFilter: defineAsyncComponent(
      () => import("../components/CountryFilter.vue"),
    ),
    ContributionAssistantPriceFormCard: defineAsyncComponent(
      () => import("../components/ContributionAssistantPriceFormCard.vue"),
    ),
  },
  data() {
    return {
      currentDateTime: date_utils.currentDateTime(), // usefull to avoid fetching duplicates during pagination
      // data
      priceTagList: [],
      priceTagTotal: null,
      priceTagPage: 0, // issue with pagination once the user starts removing/validating price tags...
      loading: false,
      productPriceForms: [],
      // order
      currentOrder: "-proof_id", // order by most recent proof
      // feedback
      priceRemovedMessage: false,
      priceSuccessMessage: false,
      priceTagAlreadyHandledMessage: false,
    };
  },
  computed: {
    ...mapStores(useAppStore),
    currentFilterList() {
      return utils.toArray(this.$route.query[constants.FILTER_PARAM]);
    },
    countryFilter() {
      return geo_utils.getCountryFilter(this.$route.query);
    },
    username() {
      return this.appStore.user.username;
    },
    displayOneColumn() {
      return !!this.appStore.user.price_validation_display_one_column;
    },
    getApiSize() {
      // reduce size to speed up the loading
      if (!this.$vuetify.display.smAndUp) return 2;
      return 4;
    },
    getPriceTagsParams() {
      let defaultParams = {
        proof__ready_for_price_tag_validation: true,
        status__isnull: true,
        prediction_count__gte: 2, // at least 2 predictions (PRICE_TAG_CLF & PRICE_TAG_EXTRACTION) to avoid fetching price tags newly created and not yet ready for validation
        created__lte: this.currentDateTime,
        order_by: this.currentOrder,
        size: this.getApiSize,
        page: this.priceTagPage,
      };
      // FilterMenu filters
      if (this.currentFilterList.includes("proof__owner")) {
        defaultParams["proof__owner"] = this.username;
      }
      if (this.countryFilter) {
        defaultParams["proof__location__osm_address_country_code"] =
          this.countryFilter;
      }
      if (this.currentFilterList.includes("tag_prediction_product_exists")) {
        defaultParams["tags__contains"] = "prediction-product-exists";
      }
      if (!this.currentFilterList.includes("tag_invalid_include")) {
        defaultParams["tags__not_contains"] = "invalid";
      }
      return defaultParams;
    },
  },
  watch: {
    $route(newRoute, oldRoute) {
      // only called when query changes to avoid having an API call when the path changes
      if (
        oldRoute.path === newRoute.path &&
        JSON.stringify(oldRoute.query) !== JSON.stringify(newRoute.query)
      ) {
        this.initPriceTags();
      }
    },
  },
  mounted() {
    this.initPriceTags();
    // load more
    this.handleDebouncedScroll = utils.debounce(this.handleScroll, 100);
    window.addEventListener("scroll", this.handleDebouncedScroll);
  },
  unmounted() {
    window.removeEventListener("scroll", this.handleDebouncedScroll);
  },
  methods: {
    initPriceTags() {
      this.priceTagList = [];
      this.priceTagTotal = null;
      this.priceTagPage = 0;
      this.productPriceForms = [];
      this.getPriceTags();
    },
    updatePriceTagStatus(index, status) {
      /**
       * - update the price_tag (API)
       * - remove the price_tag (UI)
       */
      this.productPriceForms[index].loading = true;
      this.updatePriceTag(this.priceTagList[index].id, status).then(
        // eslint-disable-next-line no-unused-vars
        (priceTag) => {
          this.productPriceForms.splice(index, 1);
          this.priceTagList.splice(index, 1);
          this.priceTagTotal -= 1;
          this.priceRemovedMessage = true;
          if (this.priceTagList.length === 1) {
            this.getPriceTags();
          }
        },
      );
    },
    validatePriceTag(index) {
      /**
       * - create the price & link it to the price_tag (API)
       * - remove the price_tag (UI)
       */
      const productPriceForm = this.productPriceForms[index];
      productPriceForm.loading = true;
      this.createPrice(productPriceForm)
        .then(() => {
          this.priceSuccessMessage = true;
          this.removePriceTag(productPriceForm);
        })
        .catch((error) => {
          if (error instanceof OpenPricesApiError && error.status === 409) {
            // already handled (by another user, or by a previous attempt)
            this.priceTagAlreadyHandledMessage = true;
            this.removePriceTag(productPriceForm);
          } else {
            alert(
              error instanceof OpenPricesApiError
                ? `Error: ${error.message}`
                : this.$t("Common.ServerError"),
            );
            console.log(error);
          }
        })
        .finally(() => {
          productPriceForm.loading = false;
        });
    },
    removePriceTag(productPriceForm) {
      const index = this.productPriceForms.indexOf(productPriceForm);
      // the list may have been reset meanwhile (e.g. filters changed)
      if (index === -1) return;
      this.productPriceForms.splice(index, 1);
      this.priceTagList = this.priceTagList.filter(
        (priceTag) => priceTag.id !== productPriceForm.id,
      );
      this.priceTagTotal -= 1;
      if (this.priceTagList.length === 1) {
        this.getPriceTags();
      }
    },
    getPriceTags() {
      if (
        this.priceTagTotal != null &&
        this.priceTagList.length >= this.priceTagTotal
      )
        return;
      this.loading = true;
      this.priceTagPage += 1;
      return openPricesApi
        .getPriceTags(this.getPriceTagsParams)
        .then((data) => {
          if (!data.items) return;
          this.priceTagList.push(...data.items);
          this.priceTagTotal = data.total;
          for (let i = 0; i < data.items.length; i++) {
            // only validate price tags with predictions
            if (
              data.items[i]["predictions"].filter(
                (prediction) => prediction.type === "PRICE_TAG_EXTRACTION",
              ).length > 0
            ) {
              this.handlePriceTag(data.items[i]);
            }
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
    handlePriceTag(priceTag) {
      let productPriceForm = proof_utils.handlePriceTag(priceTag);
      this.productPriceForms.push(productPriceForm);
    },
    updatePriceTag(priceTagId, status, priceId) {
      return openPricesApi
        .updatePriceTag(priceTagId, { status: status, price_id: priceId })
        .then((response) => {
          // if response.status == 204
          return response;
        })
        .catch((error) => {
          console.log(error);
        });
    },
    createPrice(productPriceData) {
      const priceData = {
        ...productPriceData,
        origins_tags: productPriceData.origins_tags,
        date: productPriceData.proof.date,
        location_id: productPriceData.proof.location_id,
        location_osm_id: productPriceData.proof.location_osm_id,
        location_osm_type: productPriceData.proof.location_osm_type,
        proof_id: productPriceData.proof.id,
      };
      return openPricesApi.createPriceTagPrice(
        productPriceData.id,
        Object.assign({}, priceData),
        this.$route.path,
      );
    },
    updateFilterList(newFilterList) {
      this.$router.push({
        query: {
          ...this.$route.query,
          [constants.FILTER_PARAM]: newFilterList,
        },
      });
      // this.initPriceTags() will be called in watch $route
    },
    updateCountryFilter(countryCode) {
      this.$router.push({
        query: geo_utils.buildCountryFilterQuery(
          this.$route.query,
          countryCode,
        ),
      });
      // this.initPriceTags() will be called in watch $route
    },
    toggleDisplayOneColumn() {
      this.appStore.user.price_validation_display_one_column =
        !this.displayOneColumn;
    },
    // eslint-disable-next-line no-unused-vars
    handleScroll(event) {
      if (utils.getDocumentScrollPercentage() > 90) {
        this.getPriceTags();
      }
    },
  },
};
</script>
