<template>
  <v-row>
    <v-col cols="12" sm="6">
      <ProductCard
        v-if="!productIsCategory"
        :product="product"
        :hideProductBarcode="!productNotFound || !productNameFromPrice"
        :productNameFallback="productNameFromPrice"
      />
      <CategoryCard
        v-else
        :category="category"
        source="product"
        :priceCount="priceTotal"
      />
    </v-col>
  </v-row>

  <v-row v-if="productOrCategoryNotFound" class="mt-0">
    <v-col cols="12" sm="6">
      <template v-if="productNotFound">
        <CreateOpenFoodFactsProductPromoBanner
          v-if="priceTotal"
          class="mt-3"
          :productCode="productId"
        />
        <ProductNotFoundAlert v-else :productCode="productId" />
      </template>
      <CategoryNotFoundAlert
        v-else-if="categoryNotFound"
        :categoryTag="productId"
      />
    </v-col>
  </v-row>

  <v-row>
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
          :hideType="true"
          :currentFilterList="currentFilterList"
          @update:currentFilterList="updateFilterList($event)"
        />
        <NearbyPriceFilter
          :currentFilter="nearbyFilter"
          @update:currentFilter="updateNearbyFilter($event)"
        />
        <OrderMenu
          kind="price"
          :currentOrder="currentOrder"
          @update:currentOrder="updateOrder($event)"
        />
        <DisplayMenu
          :show="['list', 'table', 'map', 'chart']"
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
            :product="product"
            :hideProductImage="true"
            :hideProductTitle="true"
            :hideProductDetailsRow="productIsCategory ? false : true"
            elevation="1"
            height="100%"
          />
        </v-col>
      </v-row>
    </v-window-item>
    <v-window-item value="table">
      <PriceTable class="mt-3 mb-3" :priceList="priceList" source="product" />
    </v-window-item>
    <v-window-item value="map">
      <v-row class="mt-0 mb-1">
        <v-col style="height: 400px">
          <LeafletMap :locations="priceLocationList" />
        </v-col>
      </v-row>
    </v-window-item>
    <v-window-item value="chart">
      <v-row class="mt-0 mb-1">
        <v-col>
          <PriceChart :priceList="priceList" />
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
import { mapStores } from "pinia";
import { useAppStore, usePricesStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import data_utils from "../utils/data.js";
import date_utils from "../utils/date.js";
import geo_utils from "../utils/geo.js";
import price_utils from "../utils/price.js";
import utils from "../utils.js";

export default {
  components: {
    ProductCard: defineAsyncComponent(
      () => import("../components/ProductCard.vue"),
    ),
    CategoryCard: defineAsyncComponent(
      () => import("../components/CategoryCard.vue"),
    ),
    CreateOpenFoodFactsProductPromoBanner: defineAsyncComponent(
      () => import("../components/CreateOpenFoodFactsProductPromoBanner.vue"),
    ),
    ProductNotFoundAlert: defineAsyncComponent(
      () => import("../components/ProductNotFoundAlert.vue"),
    ),
    CategoryNotFoundAlert: defineAsyncComponent(
      () => import("../components/CategoryNotFoundAlert.vue"),
    ),
    LoadedCountChip: defineAsyncComponent(
      () => import("../components/LoadedCountChip.vue"),
    ),
    FilterMenu: defineAsyncComponent(
      () => import("../components/FilterMenu.vue"),
    ),
    NearbyPriceFilter: defineAsyncComponent(
      () => import("../components/NearbyPriceFilter.vue"),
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
    LeafletMap: defineAsyncComponent(
      () => import("../components/LeafletMap.vue"),
    ),
    PriceChart: defineAsyncComponent(
      () => import("../components/PriceChart.vue"),
    ),
  },
  data() {
    return {
      productId: this.$route.params.id, // product_code or product_category
      // data
      product: null,
      namedPrice: null,
      category: null,
      priceList: [],
      priceTotal: null,
      pricePage: 0,
      priceTotalRequestId: 0,
      priceListVersion: 0,
      priceListExhausted: false,
      productRequestId: 0,
      priceLocationList: [],
      loading: false,
      // share
      shareLinkCopySuccessMessage: false,
      // display
      currentDisplay: constants.DISPLAY_LIST[0].key,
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
    productIsCategory() {
      return this.productId.includes(":");
    },
    productNotFound() {
      return !this.productIsCategory && this.product && !this.product.source;
    },
    productNameFromPrice() {
      // unknown product without a name: use the name from one of its prices
      if (
        this.productNotFound &&
        !this.product.product_name &&
        this.namedPrice
      ) {
        return this.namedPrice.product_name.trim();
      }
      return null;
    },
    categoryFound() {
      return this.category && !this.category.status;
    },
    categoryNotFound() {
      return this.productIsCategory && !this.categoryFound;
    },
    productOrCategoryNotFound() {
      return !this.loading && (this.productNotFound || this.categoryNotFound);
    },
    nearbyFilter() {
      return geo_utils.getNearbyFilter(this.$route.query);
    },
    getPricesParams() {
      let defaultParams = {
        [this.productIsCategory ? "category_tag" : "product_code"]:
          this.productId,
        order_by: `${this.currentOrder}`,
        page: this.pricePage,
      };
      if (this.currentFilterList.includes("show_last_month")) {
        defaultParams["date__gte"] = date_utils.oneMonthAgoDate();
      }
      if (this.nearbyFilter) {
        Object.assign(defaultParams, this.nearbyFilter);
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
    this.getProduct();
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
      this.productId = this.$route.params.id;
      this.priceList = [];
      this.priceTotal = null;
      this.pricePage = 0;
      this.priceListExhausted = false;
      this.priceLocationList = [];
      this.getPrices();
    },
    getProduct() {
      if (this.productIsCategory) {
        data_utils
          .getLocaleCategoryTag(this.appStore.getUserLanguage, this.productId)
          .then((category) => {
            this.category = category;
          });
      } else {
        const requestId = ++this.productRequestId;
        return openPricesApi
          .getProductByCode(this.productId)
          .then((data) => {
            if (requestId === this.productRequestId) {
              this.product = data;
            }
          })
          .catch((error) => {
            if (error.status !== 404) throw error;
            if (requestId !== this.productRequestId) return;
            // product not found: set a minimal product to display the ProductCard
            this.product = {
              code: this.productId,
              price_count: this.priceTotal,
            };
          });
      }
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
          if (!this.productIsCategory && !this.namedPrice) {
            this.namedPrice = price_utils.findPriceWithProductName(data.items);
          }
          data.items.forEach((price) => {
            if (price.location) {
              utils.addObjectToArray(this.priceLocationList, price.location);
            }
          });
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
    updateNearbyFilter(nearbyFilter) {
      this.$router.push({
        query: geo_utils.buildNearbyFilterQuery(
          this.$route.query,
          nearbyFilter,
        ),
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
        this.priceLocationList = [];
        this.priceList.forEach((price) => {
          if (price.location) {
            utils.addObjectToArray(this.priceLocationList, price.location);
          }
        });
        this.refreshPriceTotal();
        if (!this.productIsCategory && this.product) {
          this.getProduct().catch(() => {});
        }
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
