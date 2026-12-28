<template>
  <v-row>
    <v-col cols="12" sm="6">
      <PriceCard v-if="price" :price="price" :product="price.product" />
      <p v-if="!loading && !price" class="text-red">
        {{ $t("Common.PriceNotFound") }}
      </p>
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
import { mapStores } from "pinia";
import { usePricesStore } from "../store";
import openPricesApi from "../services/openPricesApi";

export default {
  components: {
    PriceCard: defineAsyncComponent(
      () => import("../components/PriceCard.vue"),
    ),
    HistoryCard: defineAsyncComponent(
      () => import("../components/HistoryCard.vue"),
    ),
  },
  data() {
    return {
      priceId: this.$route.params.id,
      // data
      price: null,
      loading: false,
    };
  },
  computed: {
    ...mapStores(usePricesStore),
  },
  watch: {
    "pricesStore.lastDeletedPriceId"(priceId) {
      if (this.price && this.price.id === priceId) {
        this.price = null;
      }
    },
  },
  mounted() {
    this.getPrice();
  },
  methods: {
    getPrice() {
      this.loading = true;
      return openPricesApi
        .getPriceById(this.priceId)
        .then((data) => {
          if (data.id) {
            this.price = data;
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
  },
};
</script>
