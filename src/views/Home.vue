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
    <v-col cols="6" sm="4" md="3" lg="2">
      <StatCard
        :value="totalPriceCount"
        :subtitle="$t('Common.Prices')"
        :todayValue="todayPriceCount"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3" lg="2">
      <StatCard
        :value="totalProofCount"
        :subtitle="$t('Common.Proofs')"
        :todayValue="todayProofCount"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3" lg="2">
      <StatCard
        :value="totalLocationCount"
        :subtitle="$t('Common.Locations')"
        :todayValue="todayLocationCount"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3" lg="2">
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
      :key="price"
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
import { useAppStore } from "../store";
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
    ...mapStores(useAppStore),
    username() {
      return this.appStore.user.username;
    },
    getApiSize() {
      if (!this.$vuetify.display.smAndUp) return 5;
      return 25;
    },
  },
  mounted() {
    this.getPrices();
    this.getTodayPriceCount();
    this.getTodayProofCount();
    this.getTodayLocationCount();
    this.getTodayUserCount();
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
      this.loading = true;
      return openPricesApi
        .getPrices({ size: this.getApiSize })
        .then((data) => {
          this.latestPriceList = data.items;
          this.totalPriceCount = data.total;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    getTodayPriceCount() {
      this.loading = true;
      return openPricesApi
        .getPrices({
          created__gte: date_utils.currentLocalStartOfDay(),
          size: 1,
        })
        .then((data) => {
          this.todayPriceCount = data.total;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    getTodayProofCount() {
      return openPricesApi
        .getProofs({
          created__gte: date_utils.currentLocalStartOfDay(),
          size: 1,
        })
        .then((data) => {
          this.todayProofCount = data.total;
        });
    },
    getTodayLocationCount() {
      // new locations (with prices), like location_with_price_count
      return openPricesApi
        .getLocations({
          created__gte: date_utils.currentLocalStartOfDay(),
          price_count__gte: 1,
          size: 1,
        })
        .then((data) => {
          this.todayLocationCount = data.total;
        });
    },
    getTodayUserCount() {
      // new contributors (the users list only returns users with prices)
      return openPricesApi
        .getUsers({
          created__gte: date_utils.currentLocalStartOfDay(),
          size: 1,
        })
        .then((data) => {
          this.todayUserCount = data.total;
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
