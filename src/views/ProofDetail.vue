<template>
  <v-row>
    <v-col cols="12" sm="6">
      <ProofCard v-if="proof" :proof="proof" :hideProofHeader="true" />
    </v-col>
  </v-row>

  <v-row v-if="!proof && !loading" class="mt-0">
    <v-col cols="12">
      <v-alert
        data-name="proof-not-found-alert"
        type="error"
        variant="outlined"
        density="compact"
      >
        {{ $t("Common.ProofNotFound") }}
      </v-alert>
    </v-col>
  </v-row>

  <v-row v-if="proof">
    <v-col>
      <h2 class="text-h6 d-inline mr-1">
        {{ $t("Common.Prices") }}
      </h2>
      <template v-if="!loading">
        <LoadedCountChip
          :loadedCount="priceList.length"
          :totalCount="priceTotal"
        />
        <DisplayMenu
          :show="['list', 'table']"
          :currentDisplay="currentDisplay"
          @update:currentDisplay="updateDisplay($event)"
        />
      </template>
    </v-col>
  </v-row>

  <v-window v-model="currentDisplay" disabled>
    <v-window-item value="list">
      <v-row class="mt-0 mb-1" :dense="$vuetify.display.xs">
        <v-col
          v-for="price in priceList"
          :key="price.id"
          cols="12"
          sm="6"
          md="4"
          xl="3"
        >
          <PriceCard
            :price="price"
            :product="price.product"
            :hidePriceProof="true"
            elevation="1"
            height="100%"
          />
        </v-col>
      </v-row>
    </v-window-item>
    <v-window-item value="table">
      <PriceTable
        class="mt-3 mb-3"
        :priceList="priceList"
        source="proof"
        :proof="proof"
      />
    </v-window-item>
  </v-window>

  <v-row v-if="loading">
    <v-col align="center">
      <v-progress-circular indeterminate :size="30" />
    </v-col>
  </v-row>

  <v-row v-if="proof">
    <v-col cols="12" sm="6">
      <HistoryCard :object="proof" kind="proof" />
    </v-col>
  </v-row>
</template>

<script>
import { defineAsyncComponent } from "vue";
import { mapStores } from "pinia";
import { useAppStore, usePricesStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import utils from "../utils.js";

export default {
  components: {
    ProofCard: defineAsyncComponent(
      () => import("../components/ProofCard.vue"),
    ),
    LoadedCountChip: defineAsyncComponent(
      () => import("../components/LoadedCountChip.vue"),
    ),
    DisplayMenu: defineAsyncComponent(
      () => import("../components/DisplayMenu.vue"),
    ),
    PriceCard: defineAsyncComponent(
      () => import("../components/PriceCard.vue"),
    ),
    PriceTable: defineAsyncComponent(
      () => import("../components/PriceTable.vue"),
    ),
    HistoryCard: defineAsyncComponent(
      () => import("../components/HistoryCard.vue"),
    ),
  },
  data() {
    return {
      proofId: this.$route.params.id,
      // data
      proof: null,
      priceList: [],
      priceTotal: null,
      pricePage: 0,
      priceTotalRequestId: 0,
      priceListVersion: 0,
      priceListExhausted: false,
      loading: false,
      // display
      currentDisplay: constants.DISPLAY_LIST[0].key,
    };
  },
  computed: {
    ...mapStores(useAppStore, usePricesStore),
    getPricesParams() {
      let defaultParams = { proof_id: this.proofId, page: this.pricePage };
      return defaultParams;
    },
  },
  watch: {
    "pricesStore.lastDeletedPriceId"(priceId) {
      if (priceId != null) {
        this.removePrice(priceId);
      }
    },
    $route(newRoute, oldRoute) {
      // only called when query changes to avoid having an API call when the path changes
      // but ignore 'display' changes
      if (oldRoute.path === newRoute.path) {
        const oldRouteQueryFiltered = Object.fromEntries(
          Object.entries(oldRoute.query).filter(
            // eslint-disable-next-line no-unused-vars
            ([key, value]) => key !== constants.DISPLAY_PARAM,
          ),
        );
        const newRouteQueryFiltered = Object.fromEntries(
          Object.entries(newRoute.query).filter(
            // eslint-disable-next-line no-unused-vars
            ([key, value]) => key !== constants.DISPLAY_PARAM,
          ),
        );
        if (
          JSON.stringify(oldRouteQueryFiltered) !==
          JSON.stringify(newRouteQueryFiltered)
        ) {
          this.initPrices();
        }
      }
    },
  },
  mounted() {
    this.currentDisplay =
      this.$route.query[constants.DISPLAY_PARAM] ||
      this.appStore.user.price_list_display_default_mode ||
      this.currentDisplay;
    this.getProof();
    this.initPrices();
    // load more
    this.handleDebouncedScroll = utils.debounce(this.handleScroll, 100);
    window.addEventListener("scroll", this.handleDebouncedScroll);
  },
  unmounted() {
    window.removeEventListener("scroll", this.handleDebouncedScroll);
  },
  methods: {
    initPrices() {
      this.priceListVersion += 1;
      this.priceTotalRequestId += 1;
      this.proofId = this.$route.params.id;
      this.priceList = [];
      this.priceTotal = null;
      this.pricePage = 0;
      this.priceListExhausted = false;
      this.getPrices();
    },
    getProof() {
      return openPricesApi.getProofById(this.proofId).then((data) => {
        if (data.id) {
          this.proof = data;
          if (this.proof.type === constants.PROOF_TYPE_PRICE_TAG) {
            this.getPriceTagsBoundingBoxes();
          }
        }
      });
    },
    getPrices() {
      if (
        this.priceListExhausted ||
        (this.priceTotal != null && this.priceList.length >= this.priceTotal)
      )
        return;
      const listVersion = this.priceListVersion;
      const requestId = ++this.priceTotalRequestId;
      this.loading = true;
      this.pricePage += 1;
      return openPricesApi
        .getPrices(this.getPricesParams)
        .then((data) => {
          if (listVersion !== this.priceListVersion) return;
          if (requestId === this.priceTotalRequestId && data?.total != null) {
            this.priceTotal = data.total;
          }
          if (!data.items?.length) {
            this.priceListExhausted = true;
            return;
          }
          this.priceList.push(...data.items);
        })
        .finally(() => {
          if (listVersion === this.priceListVersion) {
            this.loading = false;
          }
        });
    },
    refreshPriceTotal() {
      const requestId = ++this.priceTotalRequestId;
      return openPricesApi
        .getPrices({ ...this.getPricesParams, page: 1, size: 1 })
        .then((data) => {
          if (requestId === this.priceTotalRequestId && data?.total != null) {
            this.priceTotal = data.total;
          }
        })
        .catch(() => {
          if (requestId === this.priceTotalRequestId) {
            this.priceTotal = null;
          }
        });
    },
    getPriceTagsBoundingBoxes() {
      return openPricesApi
        .getPriceTags({ proof_id: this.proofId, size: 100 })
        .then((data) => {
          if (!data?.items?.length) return;
          this.proof.priceTagsBoundingBoxes = data.items.map((priceTag) => {
            return {
              boundingBox: priceTag.bounding_box,
              id: priceTag.id,
              status: priceTag.status,
              created_by: priceTag.created_by,
            };
          });
        });
    },
    updateDisplay(displayKey) {
      this.currentDisplay = displayKey;
      this.$router.push({
        query: {
          ...this.$route.query,
          [constants.DISPLAY_PARAM]: this.currentDisplay,
        },
      });
      // this.initPrices() will NOT be called in watch $route
    },
    removePrice(priceId) {
      const index = this.priceList.findIndex((price) => price.id === priceId);
      if (index !== -1) {
        this.priceList.splice(index, 1);
        this.refreshPriceTotal();
      }
    },
    // eslint-disable-next-line no-unused-vars
    handleScroll(event) {
      if (utils.getDocumentScrollPercentage() > 90) {
        this.getPrices();
      }
    },
  },
};
</script>
