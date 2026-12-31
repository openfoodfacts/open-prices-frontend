<template>
  <v-row>
    <v-col cols="12" sm="6">
      <CountryCard :country="country" :locationCount="countryLocationTotal" />
    </v-col>
  </v-row>

  <v-row>
    <v-col>
      <h2 class="text-h6 d-inline mr-1">
        {{ $t("Common.TopLocations") }}
      </h2>
      <template v-if="!loading">
        <LoadedCountChip
          :loadedCount="countryLocationList.length"
          :totalCount="countryLocationTotal"
        />
        <DisplayMenu
          :show="['list', 'map']"
          :currentDisplay="currentDisplay"
          @update:currentDisplay="updateDisplay($event)"
        />
      </template>
    </v-col>
  </v-row>

  <v-row v-if="error && !loading" class="mt-0">
    <v-col>
      <ErrorBanner
        :error="error"
        :title="$t('Common.ApiError.LoadLocationsFailedTitle')"
        @retry="getCountryLocations"
      />
    </v-col>
  </v-row>

  <v-window v-model="currentDisplay" disabled>
    <v-window-item value="list">
      <v-row class="mt-0 mb-1" :dense="$vuetify.display.xs">
        <v-col
          v-for="location in countryLocationList"
          :key="location"
          cols="12"
          sm="6"
          md="4"
          xl="3"
        >
          <LocationCard
            :location="location"
            :hideCountryCity="true"
            height="100%"
          />
        </v-col>
      </v-row>
    </v-window-item>
    <v-window-item value="map">
      <v-row class="mt-0 mb-1">
        <v-col style="height: 400px">
          <LeafletMap :locations="countryLocationList" />
        </v-col>
      </v-row>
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
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import utils from "../utils.js";

export default {
  components: {
    CountryCard: defineAsyncComponent(
      () => import("../components/CountryCard.vue"),
    ),
    LoadedCountChip: defineAsyncComponent(
      () => import("../components/LoadedCountChip.vue"),
    ),
    DisplayMenu: defineAsyncComponent(
      () => import("../components/DisplayMenu.vue"),
    ),
    LocationCard: defineAsyncComponent(
      () => import("../components/LocationCard.vue"),
    ),
    LeafletMap: defineAsyncComponent(
      () => import("../components/LeafletMap.vue"),
    ),
    ErrorBanner: defineAsyncComponent(
      () => import("../components/ErrorBanner.vue"),
    ),
  },
  data() {
    return {
      country: this.$route.params.country,
      // data
      countryLocationList: [],
      countryLocationTotal: null,
      countryLocationPage: 0,
      loading: false,
      error: null,
      // order & display
      currentOrder: "-price_count",
      currentDisplay: constants.DISPLAY_LIST[0].key,
    };
  },
  computed: {
    getLocationsParams() {
      let defaultParams = {
        osm_address_country__like: this.country,
        order_by: `${this.currentOrder}`,
        page: this.countryLocationPage,
      };
      return defaultParams;
    },
  },
  watch: {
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
          this.initCountry();
        }
      }
    },
  },
  mounted() {
    this.currentDisplay =
      this.$route.query[constants.DISPLAY_PARAM] || this.currentDisplay;
    this.initCountry();
    // load more
    this.handleDebouncedScroll = utils.debounce(this.handleScroll, 100);
    window.addEventListener("scroll", this.handleDebouncedScroll);
  },
  unmounted() {
    window.removeEventListener("scroll", this.handleDebouncedScroll);
  },
  methods: {
    initCountry() {
      this.country = this.$route.params.country;
      this.countryLocationList = [];
      this.countryLocationTotal = null;
      this.countryLocationPage = 0;
      this.getCountryLocations();
    },
    getCountryLocations() {
      if (
        this.countryLocationTotal != null &&
        this.countryLocationList.length >= this.countryLocationTotal
      )
        return;
      this.loading = true;
      this.error = null;
      this.countryLocationPage += 1;
      return openPricesApi
        .getLocations(this.getLocationsParams)
        .then((data) => {
          if (!data.items) return;
          this.countryLocationList.push(...data.items);
          this.countryLocationTotal = data.total;
        })
        .catch((error) => {
          this.countryLocationPage -= 1;
          this.error = error;
          console.error(error);
        })
        .finally(() => {
          this.loading = false;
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
      // this.initCountry() will NOT be called in watch $route
    },
    // eslint-disable-next-line no-unused-vars
    handleScroll(event) {
      if (
        !this.loading &&
        !this.error &&
        utils.getDocumentScrollPercentage() > 90
      ) {
        this.getCountryLocations();
      }
    },
  },
};
</script>
