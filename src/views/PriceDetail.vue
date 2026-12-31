<template>
  <v-row>
    <v-col cols="12" sm="6">
      <PriceCard v-if="price" :price="price" :product="price.product" />
      <p v-if="!loading && !price && !error" class="text-red">
        {{ $t("Common.PriceNotFound") }}
      </p>
    </v-col>
  </v-row>

  <v-row v-if="error && !loading">
    <v-col cols="12">
      <ErrorBanner :error="error" @retry="getPrice" />
    </v-col>
  </v-row>

  <v-row v-if="price">
    <v-col cols="12" sm="6">
      <HistoryCard :object="price" kind="price" />
    </v-col>
  </v-row>
</template>

<script>
import { defineAsyncComponent } from "vue";
import openPricesApi from "../services/openPricesApi";

export default {
  components: {
    PriceCard: defineAsyncComponent(
      () => import("../components/PriceCard.vue"),
    ),
    HistoryCard: defineAsyncComponent(
      () => import("../components/HistoryCard.vue"),
    ),
    ErrorBanner: defineAsyncComponent(
      () => import("../components/ErrorBanner.vue"),
    ),
  },
  data() {
    return {
      priceId: this.$route.params.id,
      // data
      price: null,
      loading: false,
      error: null,
    };
  },
  mounted() {
    this.getPrice();
  },
  methods: {
    getPrice() {
      this.loading = true;
      this.error = null;
      return openPricesApi
        .getPriceById(this.priceId)
        .then((data) => {
          if (data.id) {
            this.price = data;
          }
        })
        .catch((error) => {
          if (error.status !== 404) {
            this.error = error;
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
  },
};
</script>
