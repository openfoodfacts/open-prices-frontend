<template>
  <v-row>
    <v-col>
      <CountTextChip kind="user" :count="userTotal" />
      <template v-if="!loading">
        <LoadedCountChip
          :loadedCount="userList.length"
          :totalCount="userTotal"
        />
        <FilterMenu
          kind="user"
          :currentFilterList="currentFilterList"
          @update:currentFilterList="updateFilterList($event)"
        />
        <OrderMenu
          kind="user"
          :currentOrder="currentOrder"
          @update:currentOrder="updateOrder($event)"
        />
      </template>
    </v-col>
  </v-row>

  <v-row v-if="error && !loading" class="mt-0">
    <v-col>
      <ErrorBanner :error="error" @retry="getUsers" />
    </v-col>
  </v-row>

  <v-row class="mt-0" :dense="$vuetify.display.xs">
    <v-col v-for="user in userList" :key="user" cols="12" sm="6" md="4" xl="3">
      <UserCard :user="user" height="100%" />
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
import constants from "../constants";
import openPricesApi from "../services/openPricesApi";
import utils from "../utils.js";

export default {
  components: {
    CountTextChip: defineAsyncComponent(
      () => import("../components/CountTextChip.vue"),
    ),
    LoadedCountChip: defineAsyncComponent(
      () => import("../components/LoadedCountChip.vue"),
    ),
    UserCard: defineAsyncComponent(() => import("../components/UserCard.vue")),
    FilterMenu: defineAsyncComponent(
      () => import("../components/FilterMenu.vue"),
    ),
    OrderMenu: defineAsyncComponent(
      () => import("../components/OrderMenu.vue"),
    ),
    ErrorBanner: defineAsyncComponent(
      () => import("../components/ErrorBanner.vue"),
    ),
  },
  data() {
    return {
      // data
      userList: [],
      userTotal: null,
      userPage: 0,
      loading: false,
      error: null,
    };
  },
  computed: {
    currentOrder() {
      return (
        this.$route.query[constants.ORDER_PARAM] ||
        constants.USER_ORDER_LIST[0].key // price_count
      );
    },
    currentFilterList() {
      return utils.toArray(this.$route.query[constants.FILTER_PARAM]);
    },
    getUsersParams() {
      let defaultParams = { order_by: this.currentOrder, page: this.userPage };
      if (this.currentFilterList.includes("hide_price_count_gte_1")) {
        defaultParams["price_count"] = 0;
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
        this.initUserList();
      }
    },
  },
  mounted() {
    this.initUserList();
    // load more
    this.handleDebouncedScroll = utils.debounce(this.handleScroll, 100);
    window.addEventListener("scroll", this.handleDebouncedScroll);
  },
  unmounted() {
    window.removeEventListener("scroll", this.handleDebouncedScroll);
  },
  methods: {
    initUserList() {
      this.userList = [];
      this.userTotal = null;
      this.userPage = 0;
      this.getUsers();
    },
    getUsers() {
      if (this.userTotal != null && this.userList.length >= this.userTotal)
        return;
      this.loading = true;
      this.error = null;
      this.userPage += 1;
      return openPricesApi
        .getUsers(this.getUsersParams)
        .then((data) => {
          if (!data.items) return;
          this.userList.push(...data.items);
          this.userTotal = data.total;
        })
        .catch((error) => {
          this.userPage -= 1;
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
      // this.initUserList() will be called in watch $route
    },
    updateOrder(orderKey) {
      if (this.currentOrder !== orderKey) {
        this.$router.push({
          query: {
            ...this.$route.query,
            [constants.ORDER_PARAM]: orderKey,
          },
        });
        // this.initUserList() will be called in watch $route
      }
    },
    // eslint-disable-next-line no-unused-vars
    handleScroll(event) {
      if (
        !this.loading &&
        !this.error &&
        utils.getDocumentScrollPercentage() > 90
      ) {
        this.getUsers();
      }
    },
  },
};
</script>
