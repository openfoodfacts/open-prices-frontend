<template>
  <v-row>
    <v-col>
      <CountTextChip kind="country" :count="countryList.length" />
      <template v-if="!loading">
        <LoadedCountChip
          :loadedCount="countryList.length"
          :totalCount="countryTotal"
        />
        <FilterMenu
          kind="country"
          :currentFilterList="currentFilterList"
          @update:currentFilterList="updateFilterList($event)"
        />
        <OrderMenu
          kind="country"
          :currentOrder="currentOrder"
          @update:currentOrder="updateOrder($event)"
        />
      </template>
    </v-col>
  </v-row>

  <v-row v-if="error && !loading" class="mt-0">
    <v-col>
      <ErrorBanner :error="error" @retry="getCountries" />
    </v-col>
  </v-row>

  <v-row class="mt-0" :dense="$vuetify.display.xs">
    <v-col
      v-for="country in countryList"
      :key="country"
      cols="12"
      sm="6"
      md="4"
      xl="3"
    >
      <CountryCard
        :country="country.name"
        :priceCount="country.price_count"
        :locationCount="country.location_count"
        height="100%"
        @click="goToCountry(country)"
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
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import order_utils from "../utils/order.js";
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
    OrderMenu: defineAsyncComponent(
      () => import("../components/OrderMenu.vue"),
    ),
    CountryCard: defineAsyncComponent(
      () => import("../components/CountryCard.vue"),
    ),
    ErrorBanner: defineAsyncComponent(
      () => import("../components/ErrorBanner.vue"),
    ),
  },
  data() {
    return {
      // data
      countryList: [],
      countryTotal: null,
      loading: false,
      error: null,
    };
  },
  computed: {
    currentOrder() {
      return (
        this.$route.query[constants.ORDER_PARAM] ||
        constants.LOCATION_COUNTRY_ORDER_LIST[1].key // price_count
      );
    },
    currentFilterList() {
      return utils.toArray(this.$route.query[constants.FILTER_PARAM]);
    },
  },
  watch: {
    $route(newRoute, oldRoute) {
      // only called when query changes to avoid having an API call when the path changes
      if (
        oldRoute.path === newRoute.path &&
        JSON.stringify(oldRoute.query) !== JSON.stringify(newRoute.query)
      ) {
        this.initCountryList();
      }
    },
  },
  mounted() {
    this.initCountryList();
  },
  methods: {
    initCountryList() {
      this.countryList = [];
      this.getCountries();
    },
    getCountries() {
      this.loading = true;
      this.error = null;
      return openPricesApi
        .getCountries()
        .then((data) => {
          this.countryTotal = data.length; // all the countries are loaded at once
          // we filter client-side
          if (this.currentFilterList.includes("price_count_gte_1")) {
            data = data.filter((country) => country.price_count > 0);
          }
          if (this.currentFilterList.includes("location_count_gte_1")) {
            data = data.filter((country) => country.location_count > 0);
          }
          // we order client-side (name, price_count or location_count, in both directions)
          const orderField = order_utils.getOrderField(this.currentOrder);
          data.sort((a, b) =>
            orderField === "name"
              ? a.name.localeCompare(b.name)
              : a[orderField] - b[orderField],
          );
          if (order_utils.isOrderDesc(this.currentOrder)) {
            data.reverse();
          }
          this.countryList = data;
        })
        .catch((error) => {
          this.error = error;
          console.error(error);
        })
        .finally(() => {
          this.loading = false;
        });
    },
    goToCountry(country) {
      this.$router.push({
        name: "country-detail",
        params: { country: country.osm_name },
      });
    },
    updateFilterList(newFilterList) {
      this.$router.push({
        query: {
          ...this.$route.query,
          [constants.FILTER_PARAM]: newFilterList,
        },
      });
      // this.initCountryList() will be called in watch $route
    },
    updateOrder(orderKey) {
      if (this.currentOrder !== orderKey) {
        this.$router.push({
          query: {
            ...this.$route.query,
            [constants.ORDER_PARAM]: orderKey,
          },
        });
        // this.initCountryList() will be called in watch $route
      }
    },
  },
};
</script>
