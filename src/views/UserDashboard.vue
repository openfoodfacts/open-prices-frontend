<template>
  <v-row v-if="user">
    <v-col cols="12" sm="6">
      <UserCard :user="user" readonly />
    </v-col>
  </v-row>

  <v-row v-if="user && userIsModerator" class="mt-0">
    <v-col cols="12" sm="6">
      <ModerationAlert source="dashboard" />
    </v-col>
  </v-row>

  <v-row class="mt-0 mb-0">
    <v-col>
      <v-tabs
        v-if="user"
        v-model="currentTab"
        :grow="!$vuetify.display.smAndUp"
      >
        <v-tab v-for="item in tabItems" :key="item.key" :value="item.key">
          <v-icon :icon="item.icon" :start="item.key !== 'all'" />
          <span v-if="item.key !== 'all'">{{
            $t("Common." + item.value)
          }}</span>
        </v-tab>
      </v-tabs>
    </v-col>
  </v-row>

  <v-tabs-window v-if="user" v-model="currentTab" disabled>
    <v-tabs-window-item value="all">
      <v-row :dense="$vuetify.display.xs">
        <v-col cols="6" sm="4" md="3" lg="2">
          <StatCard
            :value="userPriceCount"
            :todayValue="userTodayPriceCount"
            :subtitle="$t('Common.Prices')"
            :to="getUserDashboardPriceUrl"
          />
        </v-col>
        <v-col cols="6" sm="4" md="3" lg="2">
          <StatCard
            :value="userProofCount"
            :todayValue="userTodayProofCount"
            :subtitle="$t('Common.Proofs')"
            :to="getUserDashboardProofUrl"
          />
        </v-col>
      </v-row>

      <v-row :dense="$vuetify.display.xs">
        <v-col
          v-for="price in displayedPriceList"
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
        <v-col cols="12" sm="6" md="4" xl="3" align="center">
          <br
            v-if="$vuetify.display.smAndUp"
          /><!-- TODO: center vertically instead of br -->
          <br v-if="$vuetify.display.smAndUp" />
          <v-btn
            v-if="userPriceList.length"
            color="primary"
            :block="!$vuetify.display.smAndUp"
            :to="getUserDashboardPriceUrl"
            prepend-icon="mdi-tag-multiple-outline"
            append-icon="mdi-arrow-right"
          >
            {{ $t("UserDashboard.MyPrices") }}
          </v-btn>
        </v-col>
      </v-row>
    </v-tabs-window-item>

    <v-tabs-window-item value="consumption">
      <v-row :dense="$vuetify.display.xs">
        <v-col cols="6" sm="4" md="3" lg="2">
          <StatCard
            :value="userConsumptionPriceCount"
            :todayValue="userTodayConsumptionPriceCount"
            :subtitle="$t('Common.Prices')"
            :to="getUserDashboardPriceUrl"
          />
        </v-col>
        <v-col cols="6" sm="4" md="3" lg="2">
          <StatCard
            :value="userConsumptionProofCount"
            :todayValue="userTodayConsumptionProofCount"
            :subtitle="$t('Common.Proofs')"
            :to="getUserDashboardProofUrl"
          />
        </v-col>
      </v-row>

      <v-row :dense="$vuetify.display.xs">
        <v-col
          v-for="price in displayedPriceList"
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
        <v-col cols="12" sm="6" md="4" xl="3" align="center">
          <br
            v-if="$vuetify.display.smAndUp"
          /><!-- TODO: center vertically instead of br -->
          <br v-if="$vuetify.display.smAndUp" />
          <v-btn
            v-if="userConsumptionPriceList.length"
            color="primary"
            :block="!$vuetify.display.smAndUp"
            :to="getUserDashboardPriceUrl"
            prepend-icon="mdi-tag-multiple-outline"
            append-icon="mdi-arrow-right"
          >
            {{ $t("UserDashboard.MyPrices") }}
          </v-btn>
        </v-col>
      </v-row>
    </v-tabs-window-item>

    <v-tabs-window-item value="community">
      <v-row :dense="$vuetify.display.xs">
        <v-col cols="6" sm="4" md="3" lg="2">
          <StatCard
            :value="userCommunityPriceCount"
            :todayValue="userTodayCommunityPriceCount"
            :subtitle="$t('Common.Prices')"
            :to="getUserDashboardPriceUrl"
          />
        </v-col>
        <v-col cols="6" sm="4" md="3" lg="2">
          <StatCard
            :value="userCommunityProofCount"
            :todayValue="userTodayCommunityProofCount"
            :subtitle="$t('Common.Proofs')"
            :to="getUserDashboardProofUrl"
          />
        </v-col>
      </v-row>

      <v-row :dense="$vuetify.display.xs">
        <v-col
          v-for="price in displayedPriceList"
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
        <v-col cols="12" sm="6" md="4" xl="3" align="center">
          <br
            v-if="$vuetify.display.smAndUp"
          /><!-- TODO: center vertically instead of br -->
          <br v-if="$vuetify.display.smAndUp" />
          <v-btn
            v-if="userCommunityPriceList.length"
            color="primary"
            :block="!$vuetify.display.smAndUp"
            :to="getUserDashboardPriceUrl"
            prepend-icon="mdi-tag-multiple-outline"
            append-icon="mdi-arrow-right"
          >
            {{ $t("UserDashboard.MyPrices") }}
          </v-btn>
        </v-col>
      </v-row>
    </v-tabs-window-item>
  </v-tabs-window>
</template>

<script>
import { defineAsyncComponent } from "vue";
import { mapStores } from "pinia";
import { useAppStore, usePricesStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import date_utils from "../utils/date.js";

export default {
  components: {
    UserCard: defineAsyncComponent(() => import("../components/UserCard.vue")),
    ModerationAlert: defineAsyncComponent(
      () => import("../components/ModerationAlert.vue"),
    ),
    StatCard: defineAsyncComponent(() => import("../components/StatCard.vue")),
    PriceCard: defineAsyncComponent(
      () => import("../components/PriceCard.vue"),
    ),
  },
  data() {
    return {
      // data
      user: null,
      userPriceCount: null,
      userTodayPriceCount: 0,
      userProofCount: null,
      userTodayProofCount: 0,
      userPriceList: [],
      userConsumptionPriceCount: null,
      userTodayConsumptionPriceCount: 0,
      userConsumptionProofCount: null,
      userTodayConsumptionProofCount: 0,
      userConsumptionPriceList: [],
      userCommunityPriceCount: null,
      userTodayCommunityPriceCount: 0,
      userCommunityProofCount: null,
      userTodayCommunityProofCount: 0,
      userCommunityPriceList: [],
      priceCountRequestIds: {
        all: { total: 0, today: 0 },
        consumption: { total: 0, today: 0 },
        community: { total: 0, today: 0 },
      },
      loading: false,
      // config
      currentTab: null, // see mounted  // 'all' | 'consumption' | 'community'
      tabItems: constants.USER_DASHBOARD_TAB_LIST,
    };
  },
  computed: {
    ...mapStores(useAppStore, usePricesStore),
    username() {
      return this.appStore.user.username;
    },
    userIsModerator() {
      return this.appStore.user.is_moderator;
    },
    displayedPriceList() {
      if (this.currentTab === "consumption") {
        return !this.$vuetify.display.smAndUp
          ? this.userConsumptionPriceList.slice(0, 5)
          : this.userConsumptionPriceList;
      } else if (this.currentTab === "community") {
        return !this.$vuetify.display.smAndUp
          ? this.userCommunityPriceList.slice(0, 5)
          : this.userCommunityPriceList;
      }
      // all
      return !this.$vuetify.display.smAndUp
        ? this.userPriceList.slice(0, 5)
        : this.userPriceList;
    },
    getPriceParams() {
      let defaultParams = { owner: this.username };
      if (this.currentTab && this.currentTab !== "all") {
        defaultParams["kind"] = this.currentTab.toUpperCase();
      }
      return defaultParams;
    },
    getProofParams() {
      let defaultParams = { owner: this.username };
      if (this.currentTab && this.currentTab !== "all") {
        defaultParams["kind"] = this.currentTab.toUpperCase();
      }
      return defaultParams;
    },
    getUserDashboardPriceUrl() {
      if (this.currentTab && this.currentTab !== "all") {
        return `/dashboard/prices?${constants.KIND_PARAM}=${this.currentTab.toUpperCase()}`;
      }
      // all
      return `/dashboard/prices`;
    },
    getUserDashboardProofUrl() {
      if (this.currentTab && this.currentTab !== "all") {
        return `/dashboard/proofs?${constants.KIND_PARAM}=${this.currentTab.toUpperCase()}`;
      }
      // all
      return `/dashboard/proofs`;
    },
  },
  watch: {
    "pricesStore.lastDeletedPriceId"(priceId) {
      if (priceId != null) {
        this.removePrice(priceId);
      }
    },
    // eslint-disable-next-line no-unused-vars
    currentTab(newTab, oldTab) {
      this.$router.push({ query: { [constants.TAB_PARAM]: newTab } });
    },
    $route(newRoute, oldRoute) {
      // only called when query changes to avoid having an API call when the path changes
      if (
        oldRoute.path === newRoute.path &&
        JSON.stringify(oldRoute.query) !== JSON.stringify(newRoute.query)
      ) {
        this.initTabData();
      }
    },
  },
  mounted() {
    this.currentTab = this.$route.query[constants.TAB_PARAM] || this.currentTab;
    this.getUser();
    this.initTabData();
  },
  methods: {
    getUser() {
      this.loading = true;
      return openPricesApi
        .getUserById(this.username)
        .then((data) => {
          this.user = data;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    initTabData() {
      this.getUserPrices();
      this.getUserProofCount();
    },
    normalizePriceTab(tab) {
      return Object.prototype.hasOwnProperty.call(
        this.priceCountRequestIds,
        tab,
      )
        ? tab
        : "all";
    },
    setUserPriceCount(tab, value, today = false) {
      if (today) {
        if (tab === "consumption") {
          this.userTodayConsumptionPriceCount = value;
        } else if (tab === "community") {
          this.userTodayCommunityPriceCount = value;
        } else {
          this.userTodayPriceCount = value;
        }
      } else {
        if (tab === "consumption") {
          this.userConsumptionPriceCount = value;
        } else if (tab === "community") {
          this.userCommunityPriceCount = value;
        } else {
          this.userPriceCount = value;
        }
      }
    },
    getUserPrices() {
      const tab = this.normalizePriceTab(this.currentTab);
      const totalRequestId = ++this.priceCountRequestIds[tab].total;
      this.loading = true;
      const params = { ...this.getPriceParams, size: 25 };
      return openPricesApi
        .getPrices(params)
        .then((data) => {
          if (tab === "consumption") {
            this.userConsumptionPriceList = data.items;
          } else if (tab === "community") {
            this.userCommunityPriceList = data.items;
          } else {
            this.userPriceList = data.items;
          }
          if (totalRequestId === this.priceCountRequestIds[tab].total) {
            this.setUserPriceCount(tab, data.total, false);
          }
          // check if the user added a price today
          if (
            data.items.length &&
            data.items[0].created > date_utils.currentLocalStartOfDay()
          ) {
            this.getUserPriceCount(true, tab);
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
    getUserPriceCount(
      today = false,
      tab = this.currentTab,
      showLoading = true,
    ) {
      const targetTab = this.normalizePriceTab(tab);
      const countType = today ? "today" : "total";
      const requestId = ++this.priceCountRequestIds[targetTab][countType];
      if (showLoading) {
        this.loading = true;
      }
      const params = { owner: this.username, size: 1 };
      if (targetTab !== "all") {
        params.kind = targetTab.toUpperCase();
      }
      if (today) {
        params.created__gte = date_utils.currentLocalStartOfDay();
      }
      return openPricesApi
        .getPrices(params)
        .then((data) => {
          if (
            requestId !== this.priceCountRequestIds[targetTab][countType] ||
            data?.total == null
          ) {
            return;
          }
          this.setUserPriceCount(targetTab, data.total, today);
        })
        .catch((error) => {
          if (
            !showLoading &&
            requestId === this.priceCountRequestIds[targetTab][countType]
          ) {
            this.setUserPriceCount(targetTab, today ? 0 : null, today);
            return;
          }
          throw error;
        })
        .finally(() => {
          if (showLoading) {
            this.loading = false;
          }
        });
    },
    removePrice(priceId) {
      const todayStartMs = new Date(
        date_utils.currentLocalStartOfDay(),
      ).getTime();
      const targets = [
        ["all", "userPriceList"],
        ["consumption", "userConsumptionPriceList"],
        ["community", "userCommunityPriceList"],
      ];
      targets.forEach(([tabKey, listKey]) => {
        const index = this[listKey].findIndex((price) => price.id === priceId);
        if (index === -1) return;
        const [removedPrice] = this[listKey].splice(index, 1);
        this.getUserPriceCount(false, tabKey, false).catch(() => {});
        if (new Date(removedPrice.created).getTime() >= todayStartMs) {
          this.getUserPriceCount(true, tabKey, false).catch(() => {});
        }
      });
    },
    getUserProofCount(today = false) {
      this.loading = true;
      const params = { ...this.getProofParams, size: 1 };
      if (today) {
        params.created__gte = date_utils.currentLocalStartOfDay();
      }
      return openPricesApi
        .getProofs(params)
        .then((data) => {
          if (today) {
            if (this.currentTab === "consumption") {
              this.userTodayConsumptionProofCount = data.total;
            } else if (this.currentTab === "community") {
              this.userTodayCommunityProofCount = data.total;
            } else {
              this.userTodayProofCount = data.total;
            }
          } else {
            if (this.currentTab === "consumption") {
              this.userConsumptionProofCount = data.total;
            } else if (this.currentTab === "community") {
              this.userCommunityProofCount = data.total;
            } else {
              this.userProofCount = data.total;
            }
            // check if the user added a proof today
            if (
              data.items.length &&
              data.items[0].created > date_utils.currentLocalStartOfDay()
            ) {
              this.getUserProofCount(true);
            }
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
  },
};
</script>
