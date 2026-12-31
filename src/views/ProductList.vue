<template>
  <v-row>
    <v-col>
      <CountTextChip kind="product" :count="productTotal" />
      <template v-if="!loading">
        <LoadedCountChip
          :loadedCount="productList.length"
          :totalCount="productTotal"
        />
        <FilterMenu
          kind="product"
          :currentFilterList="currentFilterList"
          :currentSource="sourceFilter"
          @update:currentFilterList="updateFilterList($event)"
          @update:currentSource="toggleProductSource($event)"
        />
        <OrderMenu
          kind="product"
          :currentOrder="currentOrder"
          @update:currentOrder="updateOrder($event)"
        />
      </template>
    </v-col>
  </v-row>

  <v-row v-if="error && !loading" class="mt-0">
    <v-col>
      <ErrorBanner
        :error="error"
        :title="$t('Common.ApiError.LoadProductsFailedTitle')"
        @retry="getProducts"
      />
    </v-col>
  </v-row>

  <v-row class="mt-0" :dense="$vuetify.display.xs">
    <v-col
      v-for="product in productList"
      :key="product"
      cols="12"
      sm="6"
      md="4"
      xl="3"
    >
      <ProductCard :product="product" elevation="1" height="100%" />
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
    ProductCard: defineAsyncComponent(
      () => import("../components/ProductCard.vue"),
    ),
    ErrorBanner: defineAsyncComponent(
      () => import("../components/ErrorBanner.vue"),
    ),
  },
  data() {
    return {
      // data
      productList: [],
      productTotal: null,
      productPage: 0,
      loading: false,
      error: null,
    };
  },
  computed: {
    currentOrder() {
      return (
        this.$route.query[constants.ORDER_PARAM] ||
        constants.PRODUCT_ORDER_LIST[0].key // price_count
      );
    },
    currentFilterList() {
      return utils.toArray(this.$route.query[constants.FILTER_PARAM]);
    },
    sourceFilter() {
      return this.$route.query[constants.SOURCE_PARAM] || "";
    },
    getProductsParams() {
      let defaultParams = {
        order_by: this.currentOrder,
        page: this.productPage,
      };
      if (this.currentFilterList.includes("price_count_gte_1")) {
        defaultParams["price_count__gte"] = 1;
      } else if (this.currentFilterList.includes("price_count_0")) {
        defaultParams["price_count"] = 0;
      }
      if (this.sourceFilter) {
        defaultParams["source"] = this.sourceFilter;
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
        this.initProductList();
      }
    },
  },
  mounted() {
    this.initProductList();
    // load more
    this.handleDebouncedScroll = utils.debounce(this.handleScroll, 100);
    window.addEventListener("scroll", this.handleDebouncedScroll);
  },
  unmounted() {
    window.removeEventListener("scroll", this.handleDebouncedScroll);
  },
  methods: {
    initProductList() {
      this.productList = [];
      this.productTotal = null;
      this.productPage = 0;
      this.getProducts();
    },
    getProducts() {
      if (
        this.productTotal != null &&
        this.productList.length >= this.productTotal
      )
        return;
      this.loading = true;
      this.error = null;
      this.productPage += 1;
      return openPricesApi
        .getProducts(this.getProductsParams)
        .then((data) => {
          if (!data.items) return;
          this.productList.push(...data.items);
          this.productTotal = data.total;
        })
        .catch((error) => {
          this.productPage -= 1;
          this.error = error;
          console.error(error);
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
      // this.initProductList() will be called in watch $route
    },
    toggleProductSource(sourceKey) {
      this.$router.push({
        query: {
          ...this.$route.query,
          [constants.SOURCE_PARAM]:
            this.sourceFilter !== sourceKey ? sourceKey : "",
        },
      });
      // this.initProductList() will be called in watch $route
    },
    updateOrder(orderKey) {
      if (this.currentOrder !== orderKey) {
        this.$router.push({
          query: {
            ...this.$route.query,
            [constants.ORDER_PARAM]: orderKey,
          },
        });
        // this.initProductList() will be called in watch $route
      }
    },
    // eslint-disable-next-line no-unused-vars
    handleScroll(event) {
      if (
        !this.loading &&
        !this.error &&
        utils.getDocumentScrollPercentage() > 90
      ) {
        this.getProducts();
      }
    },
  },
};
</script>
