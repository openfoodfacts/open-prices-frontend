<template>
  <v-row>
    <v-col>
      <CountTextChip kind="badge" :count="badgeTotal" />
      <template v-if="!loading">
        <LoadedCountChip
          :loadedCount="badgeList.length"
          :totalCount="badgeTotal"
        />
      </template>
    </v-col>
  </v-row>

  <v-row v-if="error && !loading" class="mt-0">
    <v-col>
      <ErrorBanner :error="error" @retry="getBadges" />
    </v-col>
  </v-row>

  <v-row class="mt-0" :dense="$vuetify.display.xs">
    <v-col
      v-for="badge in badgeList"
      :key="badge"
      cols="12"
      sm="6"
      md="4"
      xl="3"
    >
      <BadgeCard :badge="badge" height="100%" />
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

export default {
  components: {
    CountTextChip: defineAsyncComponent(
      () => import("../components/CountTextChip.vue"),
    ),
    LoadedCountChip: defineAsyncComponent(
      () => import("../components/LoadedCountChip.vue"),
    ),
    BadgeCard: defineAsyncComponent(
      () => import("../components/BadgeCard.vue"),
    ),
    ErrorBanner: defineAsyncComponent(
      () => import("../components/ErrorBanner.vue"),
    ),
  },
  data() {
    return {
      // data
      badgeList: [],
      badgeTotal: null,
      badgePage: 0,
      loading: false,
      error: null,
    };
  },
  computed: {
    getBadgesParams() {
      return { page: this.badgePage };
    },
  },
  mounted() {
    this.initBadgeList();
  },
  methods: {
    initBadgeList() {
      this.badgeList = [];
      this.badgeTotal = null;
      this.badgePage = 0;
      this.getBadges();
    },
    getBadges() {
      if (this.badgeTotal != null && this.badgeList.length >= this.badgeTotal)
        return;
      this.loading = true;
      this.error = null;
      this.badgePage += 1;
      openPricesApi
        .getBadges(this.getBadgesParams)
        .then((data) => {
          if (!data.items) return;
          this.badgeList.push(...data.items);
          this.badgeTotal = data.total;
        })
        .catch((error) => {
          this.badgePage -= 1;
          this.error = error;
          console.error(error);
        })
        .finally(() => {
          this.loading = false;
        });
    },
  },
};
</script>
