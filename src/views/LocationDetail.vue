<template>
  <v-row>
    <v-col cols="12" sm="6">
      <LocationCard v-if="location" :location="location" readonly />
    </v-col>
  </v-row>

  <v-row v-if="!location && !loading && !locationError" class="mt-0">
    <v-col cols="12">
      <v-alert
        data-name="location-not-found-alert"
        type="error"
        variant="outlined"
        density="compact"
      >
        {{ $t("Common.LocationNotFound") }}
      </v-alert>
    </v-col>
  </v-row>

  <v-row v-if="locationError && !loading" class="mt-0">
    <v-col cols="12">
      <ErrorBanner :error="locationError" @retry="getLocation" />
    </v-col>
  </v-row>

  <v-row v-if="location">
    <v-col>
      <h2 class="text-h6 d-inline mr-1">
        {{ $t("Common.LatestPrices") }}
      </h2>
      <template v-if="!loading">
        <LoadedCountChip
          :loadedCount="priceList.length"
          :totalCount="priceTotal"
        />
        <FilterMenu
          kind="price"
          :currentFilterList="currentFilterList"
          :currentType="typeFilter"
          @update:currentFilterList="updateFilterList($event)"
          @update:currentType="updateCurrentType($event)"
        />
        <OrderMenu
          kind="price"
          :currentOrder="currentOrder"
          @update:currentOrder="updateOrder($event)"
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
          :key="price"
          cols="12"
          sm="6"
          md="4"
          xl="3"
        >
          <PriceCard
            :price="price"
            :product="price.product"
            :hidePriceLocation="true"
            elevation="1"
            height="100%"
          />
        </v-col>
      </v-row>
    </v-window-item>
    <v-window-item value="table">
      <PriceTable class="mt-3 mb-3" :priceList="priceList" source="location" />
    </v-window-item>
  </v-window>

  <v-row v-if="error && !loading">
    <v-col cols="12">
      <ErrorBanner :error="error" @retry="getPrices" />
    </v-col>
  </v-row>

  <v-row v-if="loading">
    <v-col align="center">
      <v-progress-circular indeterminate :size="30" />
    </v-col>
  </v-row>
</template>

<script>
import { defineAsyncComponent } from "vue";
import { mapStores } from "pinia";
import { useAppStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import date_utils from "../utils/date.js";
import utils from "../utils.js";

export default {
  components: {
    LocationCard: defineAsyncComponent(
      () => import("../components/LocationCard.vue"),
    ),
    LoadedCountChip: defineAsyncComponent(
      () => import("../components/LoadedCountChip.vue"),
    ),
    FilterMenu: defineAsyncComponent(
      () => import("../components/FilterMenu.vue"),
    ),
    OrderMenu: defineAsyncComponent(
      () => import("../components/OrderMenu.vue"),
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
    ErrorBanner: defineAsyncComponent(
      () => import("../components/ErrorBanner.vue"),
    ),
  },
  data() {
    return {
      locationId: this.$route.params.id,
      // data
      location: null,
      priceList: [],
      priceTotal: null,
      pricePage: 0,
      loading: false,
      locationError: null,
      error: null,
      // display
      currentDisplay: constants.DISPLAY_LIST[0].key, // list
    };
  },
  computed: {
    ...mapStores(useAppStore),
    currentOrder() {
      return (
        this.$route.query[constants.ORDER_PARAM] ||
        constants.PRICE_ORDER_LIST[1].key // date
      );
    },
    currentFilterList() {
      return utils.toArray(this.$route.query[constants.FILTER_PARAM]);
    },
    typeFilter() {
      return this.$route.query[constants.TYPE_PARAM] || "";
    },
    getPricesParams() {
      let defaultParams = {
        location_id: this.locationId,
        order_by: this.currentOrder,
        page: this.pricePage,
      };
      if (this.currentFilterList.includes("show_last_month")) {
        defaultParams["date__gte"] = date_utils.oneMonthAgoDate();
      }
      if (this.typeFilter) {
        defaultParams["type"] = this.typeFilter;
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
        this.initPrices();
      }
    },
  },
  mounted() {
    this.currentDisplay =
      this.$route.query[constants.DISPLAY_PARAM] ||
      this.appStore.user.price_list_display_default_mode ||
      this.currentDisplay;
    this.getLocation();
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
      this.locationId = this.$route.params.id;
      this.priceList = [];
      this.priceTotal = null;
      this.pricePage = 0;
      this.error = null;
      this.getPrices();
    },
    getLocation() {
      this.locationError = null;
      return openPricesApi
        .getLocationById(this.locationId)
        .then((data) => {
          if (data.id) {
            this.location = data;
          }
        })
        .catch((error) => {
          if (error.status !== 404) {
            this.locationError = error;
          }
        });
    },
    getPrices() {
      if (this.priceTotal != null && this.priceList.length >= this.priceTotal)
        return;
      this.loading = true;
      this.error = null;
      this.pricePage += 1;
      return openPricesApi
        .getPrices(this.getPricesParams)
        .then((data) => {
          if (!data.items) return;
          this.priceList.push(...data.items);
          this.priceTotal = data.total;
        })
        .catch((error) => {
          this.pricePage -= 1;
          this.error = error;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    updateFilterList(newFilterList) {
      this.$router.push({
        query: {
          ...this.$route.query,
          [constants.FILTER_PARAM]: newFilterList,
        },
      });
      // this.initPrices() will be called in watch $route
    },
    updateCurrentType(typeKey) {
      this.$router.push({
        query: {
          ...this.$route.query,
          [constants.TYPE_PARAM]: this.typeFilter !== typeKey ? typeKey : "",
        },
      });
      // this.initPrices() will be called in watch $route
    },
    updateOrder(orderKey) {
      if (this.currentOrder !== orderKey) {
        this.$router.push({
          query: {
            ...this.$route.query,
            [constants.ORDER_PARAM]: orderKey,
          },
        });
        // this.initPrices() will be called in watch $route
      }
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
    // eslint-disable-next-line no-unused-vars
    handleScroll(event) {
      if (
        !this.loading &&
        !this.error &&
        utils.getDocumentScrollPercentage() > 90
      ) {
        this.getPrices();
      }
    },
  },
};
</script>
