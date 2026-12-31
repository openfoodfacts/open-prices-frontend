<template>
  <v-row>
    <v-col cols="12" sm="6">
      <UserCard v-if="user" :user="user" readonly />
    </v-col>
  </v-row>

  <v-row v-if="!user && !loading" class="mt-0">
    <v-col cols="12">
      <v-alert
        data-name="user-not-found-alert"
        type="error"
        variant="outlined"
        density="compact"
      >
        {{ $t("Common.UserNotFound") }}
      </v-alert>
    </v-col>
  </v-row>

  <v-row v-if="user">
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
          @update:currentType="togglePriceType($event)"
        />
        <CountryFilter
          :currentCountry="countryFilter"
          @update:currentCountry="updateCountryFilter($event)"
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
    </v-window-item>
    <v-window-item value="table">
      <PriceTable class="mt-3 mb-3" :priceList="priceList" source="user" />
    </v-window-item>
  </v-window>

  <v-row v-if="loading">
    <v-col align="center">
      <v-progress-circular indeterminate :size="30" />
    </v-col>
  </v-row>
</template>

<script>
import { defineAsyncComponent } from "vue";
import { mapStores } from "pinia";
import { useAppStore, usePricesStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import date_utils from "../utils/date.js";
import geo_utils from "../utils/geo.js";
import utils from "../utils.js";

export default {
  components: {
    UserCard: defineAsyncComponent(() => import("../components/UserCard.vue")),
    LoadedCountChip: defineAsyncComponent(
      () => import("../components/LoadedCountChip.vue"),
    ),
    FilterMenu: defineAsyncComponent(
      () => import("../components/FilterMenu.vue"),
    ),
    CountryFilter: defineAsyncComponent(
      () => import("../components/CountryFilter.vue"),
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
  },
  data() {
    return {
      username: this.$route.params.username,
      // data
      user: null,
      priceList: [],
      priceTotal: null,
      pricePage: 0,
      priceTotalRequestId: 0,
      priceListVersion: 0,
      priceListExhausted: false,
      loading: false,
      // display
      currentDisplay: constants.DISPLAY_LIST[0].key, // list
    };
  },
  computed: {
    ...mapStores(useAppStore, usePricesStore),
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
    countryFilter() {
      return geo_utils.getCountryFilter(this.$route.query);
    },
    getPricesParams() {
      let defaultParams = {
        owner: this.username,
        order_by: `${this.currentOrder}`,
        page: this.pricePage,
      };
      if (this.currentFilterList.includes("show_last_month")) {
        defaultParams["date__gte"] = date_utils.oneMonthAgoDate();
      }
      if (this.typeFilter) {
        defaultParams[constants.TYPE_PARAM] = this.typeFilter;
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
    this.currentDisplay =
      this.$route.query[constants.DISPLAY_PARAM] ||
      this.appStore.user.price_list_display_default_mode ||
      this.currentDisplay;
    this.getUser();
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
      this.username = this.$route.params.username;
      this.priceList = [];
      this.priceTotal = null;
      this.pricePage = 0;
      this.priceListExhausted = false;
      this.getPrices();
    },
    getUser() {
      return openPricesApi.getUserById(this.username).then((data) => {
        if (data.user_id) {
          this.user = data;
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
    togglePriceType(typeKey) {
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
