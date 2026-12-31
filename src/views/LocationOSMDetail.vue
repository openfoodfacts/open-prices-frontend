<template>
  <v-row>
    <v-col cols="12" sm="6">
      <LocationCard v-if="location" :location="location" readonly />
    </v-col>
  </v-row>

  <v-row v-if="!loading && !error && locationNotFound" class="mt-0">
    <v-col cols="12">
      <v-alert
        data-name="location-not-found-alert"
        type="error"
        variant="outlined"
        density="compact"
      >
        {{ $t("Common.LocationNotFound") }}
      </v-alert>
    </v-col>
  </v-row>

  <v-row v-if="error && !loading" class="mt-0">
    <v-col cols="12">
      <ErrorBanner :error="error" @retry="getLocation" />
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
    LocationCard: defineAsyncComponent(
      () => import("../components/LocationCard.vue"),
    ),
    ErrorBanner: defineAsyncComponent(
      () => import("../components/ErrorBanner.vue"),
    ),
  },
  data() {
    return {
      locationOsmType: this.$route.params.osmType,
      locationOsmId: this.$route.params.osmId,
      // data
      location: null,
      loading: false,
      error: null,
    };
  },
  computed: {
    locationNotFound() {
      return this.location === null || (this.location && !this.location.id);
    },
  },
  mounted() {
    this.getLocation();
  },
  methods: {
    getLocation() {
      this.loading = true;
      this.error = null;
      return openPricesApi
        .getLocationByOsmTypeAndId(this.locationOsmType, this.locationOsmId)
        .then((data) => {
          this.$router.replace({
            name: "location-detail",
            params: { id: data.id },
          });
        })
        .catch((error) => {
          if (error.status !== 404) {
            this.error = error;
            return;
          }
          // location not in Open Prices (yet): display it from its OSM type & id
          this.location = {
            osm_type: this.locationOsmType,
            osm_id: this.locationOsmId,
          };
        })
        .finally(() => {
          this.loading = false;
        });
    },
  },
};
</script>
