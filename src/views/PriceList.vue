<template>
  <v-row>
    <v-col>
      <CountTextChip kind="price" :count="priceTotal" />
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
          @update:currentType="togglePriceType($event)"
        />
        <CountryFilter
          :currentCountry="countryFilter"
          @update:currentCountry="updateCountryFilter($event)"
        />
        <NearbyPriceFilter
          :currentFilter="nearbyFilter"
          @update:currentFilter="updateNearbyFilter($event)"
        />
      </template>
    </v-col>
  </v-row>

  <v-row class="mt-0" :dense="$vuetify.display.xs">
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
        elevation="1"
        height="100%"
      />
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
import { usePricesStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import date_utils from "../utils/date.js";
import geo_utils from "../utils/geo.js";
import utils from "../utils.js";

export default {
  components: {
    CountTextChip: defineAsyncComponent(
      () => import("../components/CountTextChip.vue"),
    ),
    LoadedCountChip: defineAsyncComponent(
      () => import("../components/LoadedCountChip.vue"),
    ),
    FilterMenu: defineAsyncComponent(
      () => import("../components/FilterMenu.vue"),
    ),
    CountryFilter: defineAsyncComponent(
      () => import("../components/CountryFilter.vue"),
    ),
    NearbyPriceFilter: defineAsyncComponent(
      () => import("../components/NearbyPriceFilter.vue"),
    ),
    PriceCard: defineAsyncComponent(
      () => import("../components/PriceCard.vue"),
    ),
  },
  data() {
    return {
      priceList: [],
      priceTotal: null,
      pricePage: 0,
      priceTotalRequestId: 0,
      priceListVersion: 0,
      priceListExhausted: false,
      loading: false,
      // order
      currentOrder: constants.PRICE_ORDER_LIST[2].key, // created first
    };
  },
  computed: {
    ...mapStores(usePricesStore),
    currentFilterList() {
      return utils.toArray(this.$route.query[constants.FILTER_PARAM]);
    },
    typeFilter() {
      return this.$route.query[constants.TYPE_PARAM] || "";
    },
    countryFilter() {
      return geo_utils.getCountryFilter(this.$route.query);
    },
    nearbyFilter() {
      return geo_utils.getNearbyFilter(this.$route.query);
    },
    getPricesParams() {
      let defaultParams = { order_by: this.currentOrder, page: this.pricePage };
      if (this.currentFilterList.includes("show_last_month")) {
        defaultParams["date__gte"] = date_utils.oneMonthAgoDate();
      }
      if (this.typeFilter) {
        defaultParams[constants.TYPE_PARAM] = this.typeFilter;
      }
      if (this.nearbyFilter) {
        Object.assign(defaultParams, this.nearbyFilter);
      }
      if (this.countryFilter) {
        defaultParams["location__osm_address_country_code"] =
          this.countryFilter;
      }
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
      if (
        oldRoute.path === newRoute.path &&
        JSON.stringify(oldRoute.query) !== JSON.stringify(newRoute.query)
      ) {
        this.initPrices();
      }
    },
  },
  mounted() {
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
      this.priceList = [];
      this.priceTotal = null;
      this.pricePage = 0;
      this.priceListExhausted = false;
      this.getPrices();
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
    updateFilterList(newFilterList) {
      this.$router.push({
        query: {
          ...this.$route.query,
          [constants.FILTER_PARAM]: newFilterList,
        },
      });
      // this.initPrices() will be called in watch $route
    },
    updateCountryFilter(countryCode) {
      this.$router.push({
        query: geo_utils.buildCountryFilterQuery(
          this.$route.query,
          countryCode,
        ),
      });
      // this.initPrices() will be called in watch $route
    },
    updateNearbyFilter(nearbyFilter) {
      this.$router.push({
        query: geo_utils.buildNearbyFilterQuery(
          this.$route.query,
          nearbyFilter,
        ),
      });
      // this.initPrices() will be called in watch $route
    },
    togglePriceType(typeKey) {
      this.$router.push({
        query: {
          ...this.$route.query,
          [constants.TYPE_PARAM]: this.typeFilter !== typeKey ? typeKey : "",
        },
      });
      // this.initPrices() will be called in watch $route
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
