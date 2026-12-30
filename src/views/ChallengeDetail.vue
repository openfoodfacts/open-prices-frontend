<template>
  <v-row v-if="!challenge && !loading">
    <v-col cols="12" md="6">
      {{ $t("Challenge.NoChallengeCurrentlyOngoing") }}
    </v-col>
  </v-row>

  <v-row v-if="challenge">
    <v-col cols="12" md="6">
      <p class="mb-2">
        {{
          $t("Challenge.Subtitle", {
            challenge_title: `${challenge.icon} ${challenge.title} ${challenge.icon}`,
            challenge_subtitle: challenge.subtitle,
          })
        }}
      </p>
      <p v-if="challenge.categories.length">
        <CategoryTagChip
          v-for="category in challenge.categories"
          :key="category"
          :category="category"
          class="mr-1"
        />
      </p>
      <p v-if="challenge.locations.length">
        <LocationChip
          v-for="location in challenge.locations"
          :key="location.id"
          :location="location"
          :locationId="location.id"
          class="mr-1"
        />
      </p>
    </v-col>
    <v-col cols="12" md="6">
      <ChallengeTimeline :challenge="challenge" />
    </v-col>
  </v-row>

  <v-row v-if="challenge?.promo_banner_image_url">
    <v-col cols="12">
      <a
        :href="challenge.promo_banner_url"
        target="_blank"
        rel="noopener noreferrer"
        :title="challenge.promo_banner_alt_text"
        :aria-label="challenge.promo_banner_alt_text"
      >
        <v-img
          :src="challenge.promo_banner_image_url"
          max-height="300px"
          :alt="challenge.promo_banner_alt_text"
          contain
        />
      </a>
    </v-col>
  </v-row>

  <v-row v-if="challenge">
    <v-col cols="12">
      <v-expansion-panels v-model="helpPanel">
        <v-expansion-panel>
          <v-expansion-panel-title>
            <h2 class="text-h6 mb-0">
              <v-icon
                icon="mdi-information-outline"
                size="small"
                class="mr-1"
              />
              {{ $t("About.HowContribute") }}
            </h2>
          </v-expansion-panel-title>
          <v-expansion-panel-text class="p-0">
            <v-row>
              <v-col
                cols="12"
                :md="challenge.categories.length ? '4' : '6'"
                class="pa-0"
              >
                <ChallengeTakePicturesCard :challenge="challenge" />
              </v-col>
              <v-col
                cols="12"
                :md="challenge.categories.length ? '4' : '6'"
                class="pa-0"
              >
                <ChallengeValidateCard :challenge="challenge" height="100%" />
              </v-col>
              <v-col
                v-if="challenge.categories.length"
                cols="12"
                md="4"
                class="pa-0"
              >
                <ChallengeCategoriesCard :challenge="challenge" height="100%" />
              </v-col>
            </v-row>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </v-col>
  </v-row>

  <v-row v-if="challenge?.stats">
    <v-col>
      <h2 class="text-h6">
        {{ $t("Challenge.StatsAndRankings") }}
      </h2>
    </v-col>
  </v-row>
  <v-row v-if="challenge?.stats" class="mt-0" :dense="$vuetify.display.xs">
    <v-col cols="6" sm="4" md="3" lg="2">
      <StatCard
        :value="challenge.numberOfProofs"
        :subtitle="$t('Common.Pictures')"
        :to="getChallengeProofListUrl"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3" lg="2">
      <StatCard
        :value="challenge.numberOfContributions"
        :subtitle="$t('Common.Prices')"
        :to="getChallengePriceListUrl"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3" lg="2">
      <StatCard
        :value="challenge.stats.user_count"
        :subtitle="$t('Common.Contributors')"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3" lg="2">
      <StatCard
        :value="challenge.stats.proof_location_count"
        :subtitle="$t('Common.Locations')"
      />
    </v-col>
    <v-col cols="6" sm="4" md="3" lg="2">
      <StatCard
        :value="challenge.stats.price_product_count"
        :subtitle="$t('Common.Products')"
      />
    </v-col>
  </v-row>
  <v-row v-if="challenge?.stats" :dense="$vuetify.display.xs">
    <v-col cols="12" sm="6" md="4">
      <RankingTableCard
        class="mb-4"
        :title="$t('Challenge.MostPicturesAdded')"
        :items="challenge.stats.user_proof_count_ranking"
        :hideRank="true"
      />
      <RankingTableCard
        class="mb-4"
        :title="$t('Challenge.MostPricesAdded')"
        :items="challenge.stats.user_price_count_ranking"
        :hideRank="true"
      />
      <RankingTableCard
        :title="$t('Challenge.MostPricesFromPicturesAdded')"
        :items="challenge.stats.user_price_from_proof_count_ranking"
        :hideRank="true"
      />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <RankingTableCard
        class="mb-4"
        :title="$t('Common.TopLocations')"
        :items="challenge.stats.location_price_count_ranking"
        :hideRank="true"
      />
      <RankingTableCard
        class="mb-4"
        :title="$t('Common.TopCities')"
        :items="challenge.stats.location_city_price_count_ranking"
        :hideRank="true"
      />
      <RankingTableCard
        :title="$t('Common.TopCountries')"
        :items="challenge.stats.location_country_price_count_ranking"
        :hideRank="true"
      />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <RankingTableCard
        :title="$t('Common.TopProducts')"
        :items="challenge.stats.product_price_count_ranking"
        :hideRank="true"
      />
    </v-col>
  </v-row>
  <v-row v-if="challenge?.stats" :dense="$vuetify.display.xs">
    <v-col cols="12">
      <StatsLastUpdatedAlert
        v-if="challenge.stats?.updated"
        :lastUpdated="challenge.stats.updated"
      />
    </v-col>
  </v-row>

  <v-row
    v-if="challenge?.latestContributions?.length"
    :dense="$vuetify.display.xs"
  >
    <v-col cols="12" class="pb-0">
      <h2 class="text-h6">
        {{ $t("Challenge.MostRecentContributions") }}
      </h2>
    </v-col>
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
        v-if="displayedPriceList.length"
        color="primary"
        :block="!$vuetify.display.smAndUp"
        :to="getChallengePriceListUrl"
        prepend-icon="mdi-tag-multiple-outline"
        append-icon="mdi-arrow-right"
      >
        {{ $t("Common.PricesAll") }}
      </v-btn>
    </v-col>
  </v-row>
</template>

<script>
import { defineAsyncComponent } from "vue";
import { mapStores } from "pinia";
import { useAppStore, usePricesStore } from "../store";
import openPricesApi from "../services/openPricesApi";

export default {
  components: {
    CategoryTagChip: defineAsyncComponent(
      () => import("../components/CategoryTagChip.vue"),
    ),
    LocationChip: defineAsyncComponent(
      () => import("../components/LocationChip.vue"),
    ),
    ChallengeTimeline: defineAsyncComponent(
      () => import("../components/ChallengeTimeline.vue"),
    ),
    ChallengeTakePicturesCard: defineAsyncComponent(
      () => import("../components/ChallengeTakePicturesCard.vue"),
    ),
    ChallengeValidateCard: defineAsyncComponent(
      () => import("../components/ChallengeValidateCard.vue"),
    ),
    ChallengeCategoriesCard: defineAsyncComponent(
      () => import("../components/ChallengeCategoriesCard.vue"),
    ),
    StatCard: defineAsyncComponent(() => import("../components/StatCard.vue")),
    RankingTableCard: defineAsyncComponent(
      () => import("../components/RankingTableCard.vue"),
    ),
    StatsLastUpdatedAlert: defineAsyncComponent(
      () => import("../components/StatsLastUpdatedAlert.vue"),
    ),
    PriceCard: defineAsyncComponent(
      () => import("../components/PriceCard.vue"),
    ),
  },
  data() {
    return {
      loading: false,
      challenge: null,
      helpPanel: 0,
      priceStatsRequestId: 0,
      userPriceStatsRequestId: 0,
    };
  },
  computed: {
    ...mapStores(useAppStore, usePricesStore),
    username() {
      return this.appStore.user.username;
    },
    defaultParams() {
      return {
        tags__contains: `challenge-${this.challenge.id}`,
      };
    },
    getChallengeProofListUrl() {
      return `/challenges/${this.challenge.id}/proofs`;
    },
    getChallengePriceListUrl() {
      return `/challenges/${this.challenge.id}/prices`;
    },
    displayedPriceList() {
      return this.challenge?.latestContributions.slice(0, 10) || [];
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
    this.getChallenge();
  },
  methods: {
    getChallenge() {
      this.loading = true;
      let params = {};
      if (this.$route.params.id) {
        params.id = this.$route.params.id;
      } else {
        // No id specified, get the current challenge
        params.status = "ONGOING";
        params.order_by = "-created";
      }
      openPricesApi
        .getChallenges(params)
        .then((data) => {
          if (data.items.length) {
            this.challenge = data.items[0];
            this.getStats();
            this.getLatestPrices();
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
    getStats() {
      const priceStatsRequestId = ++this.priceStatsRequestId;
      this.loading = true;
      openPricesApi
        .getPriceStats(this.defaultParams)
        .then((data) => {
          if (
            priceStatsRequestId === this.priceStatsRequestId &&
            this.challenge
          ) {
            this.challenge.numberOfContributions = data.price__count;
          }
        })
        .finally(() => {
          this.loading = false;
        });

      openPricesApi
        .getProofs({ ...this.defaultParams, size: 1 })
        .then((data) => {
          this.challenge.numberOfProofs = data.total;
        });

      if (this.username) {
        const userPriceStatsRequestId = ++this.userPriceStatsRequestId;
        openPricesApi
          .getPriceStats({ ...this.defaultParams, owner: this.username })
          .then((data) => {
            if (
              userPriceStatsRequestId === this.userPriceStatsRequestId &&
              this.challenge
            ) {
              this.challenge.userContributions = data.price__count;
            }
          });
        openPricesApi
          .getProofs({ ...this.defaultParams, owner: this.username, size: 1 })
          .then((data) => {
            this.challenge.userProofContributions = data.total;
          });
      }
    },
    refreshPriceStats(includeUserStats = false) {
      const priceStatsRequestId = ++this.priceStatsRequestId;
      openPricesApi
        .getPriceStats(this.defaultParams)
        .then((data) => {
          if (
            priceStatsRequestId === this.priceStatsRequestId &&
            this.challenge &&
            data?.price__count != null
          ) {
            this.challenge.numberOfContributions = data.price__count;
          }
        })
        .catch(() => {
          if (
            priceStatsRequestId === this.priceStatsRequestId &&
            this.challenge
          ) {
            this.challenge.numberOfContributions = null;
          }
        });

      if (includeUserStats && this.username) {
        const userPriceStatsRequestId = ++this.userPriceStatsRequestId;
        openPricesApi
          .getPriceStats({ ...this.defaultParams, owner: this.username })
          .then((data) => {
            if (
              userPriceStatsRequestId === this.userPriceStatsRequestId &&
              this.challenge &&
              data?.price__count != null
            ) {
              this.challenge.userContributions = data.price__count;
            }
          })
          .catch(() => {
            if (
              userPriceStatsRequestId === this.userPriceStatsRequestId &&
              this.challenge
            ) {
              this.challenge.userContributions = null;
            }
          });
      }
    },
    removePrice(priceId) {
      if (!this.challenge?.latestContributions) return;
      const index = this.challenge.latestContributions.findIndex(
        (price) => price.id === priceId,
      );
      if (index === -1) return;
      const [removedPrice] = this.challenge.latestContributions.splice(
        index,
        1,
      );
      this.refreshPriceStats(removedPrice.owner === this.username);
    },
    getLatestPrices() {
      openPricesApi
        .getPrices({ ...this.defaultParams, size: 10 })
        .then((data) => {
          this.challenge.latestContributions = data.items;
        });
    },
  },
};
</script>
