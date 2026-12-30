<template>
  <h2 class="text-h6 pb-4">
    {{ $t("Common.TaglineAlt1") }} {{ APP_HOME_ICONS }}
  </h2>

  <v-row>
    <v-col>
      <i18n-t
        keypath="Router.Home.Help"
        tag="p"
        class="text-primary text-pre-line"
      >
        <template #op_name>
          {{ APP_NAME }}
        </template>
      </i18n-t>
    </v-col>
  </v-row>
  <v-row :dense="$vuetify.display.xs">
    <v-col cols="6" sm="4" md="3">
      <StatCard
        :value="totalPriceCount"
        :subtitle="$t('Common.Prices')"
        :todayValue="todayPriceCount"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3">
      <StatCard
        :value="totalProofCount"
        :subtitle="$t('Common.Proofs')"
        :todayValue="todayProofCount"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3">
      <StatCard
        :value="totalLocationCount"
        :subtitle="$t('Common.Locations')"
        :todayValue="todayLocationCount"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3">
      <StatCard
        :value="totalUserCount"
        :subtitle="$t('Common.Contributors')"
        :todayValue="todayUserCount"
      />
    </v-col>
  </v-row>
  <v-row>
    <v-col v-if="currentSurvey" cols="12" class="pt-0">
      <SurveyBanner :survey="currentSurvey" />
    </v-col>
    <v-col v-if="currentChallenge" cols="12" class="pt-0">
      <ChallengeCurrentPromoBanner :challenge="currentChallenge" />
    </v-col>
  </v-row>

  <v-row :dense="$vuetify.display.xs">
    <v-col
      v-for="price in latestPriceList"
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
        color="primary"
        :block="!$vuetify.display.smAndUp"
        to="/prices"
        prepend-icon="mdi-tag-multiple-outline"
        append-icon="mdi-arrow-right"
      >
        {{ $t("Common.LatestPrices") }}
      </v-btn>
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
import Surveys from "../data/surveys.json";

export default {
  components: {
    StatCard: defineAsyncComponent(() => import("../components/StatCard.vue")),
    SurveyBanner: defineAsyncComponent(
      () => import("../components/SurveyBanner.vue"),
    ),
    ChallengeCurrentPromoBanner: defineAsyncComponent(
      () => import("../components/ChallengeCurrentPromoBanner.vue"),
    ),
    PriceCard: defineAsyncComponent(
      () => import("../components/PriceCard.vue"),
    ),
  },
  data() {
    return {
      APP_NAME: constants.APP_NAME,
      APP_HOME_ICONS: constants.APP_HOME_ICONS,
      // data
      latestPriceList: [],
      priceTotalRequestId: 0,
      todayStatsRequestId: 0,
      todayPriceCount: 0,
      totalPriceCount: null,
      todayProofCount: 0,
      totalProofCount: null, // see getTotalStats
      todayLocationCount: 0,
      totalLocationCount: null, // see getTotalStats
      todayUserCount: 0,
      totalUserCount: null, // see getTotalStats
      loading: false,
      currentSurvey: null,
      currentChallenge: null,
    };
  },
  computed: {
    ...mapStores(useAppStore, usePricesStore),
    username() {
      return this.appStore.user.username;
    },
    getApiSize() {
      if (!this.$vuetify.display.smAndUp) return 5;
      return 25;
    },
  },
  watch: {
    "pricesStore.lastDeletedPriceId"(priceId) {
      if (priceId != null) {
        this.removePrice(priceId);
      }
    },
  },
  mounted() {
    this.getPrices();
    this.getTodayStats();
    this.getTotalStats();
    this.getCurrentSurvey();
    this.getCurrentChallenge();
  },
  methods: {
    getCurrentSurvey() {
      // compare 'YYYY-MM-DD' strings (local date), end_date included
      const today = date_utils.currentDate();

      this.currentSurvey = Surveys.find((survey) => {
        return survey.start_date <= today && today <= survey.end_date;
      });
    },
    getCurrentChallenge() {
      openPricesApi
        .getChallenges({ status: "ONGOING", order_by: "-created", size: 1 })
        .then((data) => {
          this.currentChallenge = data.items[0];
        });
    },
    getPrices() {
      const requestId = ++this.priceTotalRequestId;
      this.loading = true;
      return openPricesApi
        .getPrices({ size: this.getApiSize })
        .then((data) => {
          this.latestPriceList = data.items;
          if (requestId === this.priceTotalRequestId) {
            this.totalPriceCount = data.total;
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
    refreshPriceTotal() {
      const requestId = ++this.priceTotalRequestId;
      return openPricesApi
        .getPrices({ size: 1 })
        .then((data) => {
          if (requestId === this.priceTotalRequestId && data?.total != null) {
            this.totalPriceCount = data.total;
          }
        })
        .catch(() => {
          if (requestId === this.priceTotalRequestId) {
            this.totalPriceCount = null;
          }
        });
    },
    removePrice(priceId) {
      const index = this.latestPriceList.findIndex(
        (price) => price.id === priceId,
      );
      if (index === -1) return;
      this.latestPriceList.splice(index, 1);
      this.refreshPriceTotal();
      this.appStore.clearTodayStats();
      this.getTodayStats().catch(() => {});
    },
    getTodayStats() {
      const requestId = ++this.todayStatsRequestId;
      // 1 call for the live counts of the day (since the user's local midnight)
      return openPricesApi
        .getTodayStats({ created__gte: date_utils.currentLocalStartOfDay() })
        .then((data) => {
          if (requestId !== this.todayStatsRequestId) return;
          this.todayPriceCount = data.price_count;
          this.todayProofCount = data.proof_count;
          this.todayLocationCount = data.location_with_price_count;
          this.todayUserCount = data.user_with_price_count;
        });
    },
    getTotalStats() {
      // 1 call for the slow-changing totals (refreshed daily by the backend)
      return openPricesApi.getStats().then((data) => {
        this.totalProofCount = data.proof_count;
        this.totalLocationCount = data.location_with_price_count;
        this.totalUserCount = data.user_with_price_count;
      });
    },
  },
};
</script>
