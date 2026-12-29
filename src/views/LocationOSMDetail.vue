<template>
  <v-row v-if="locationNotFound" class="mt-0">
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

  <v-row v-if="loading">
    <v-col align="center">
      <v-progress-circular indeterminate :size="30" />
    </v-col>
  </v-row>
</template>

<script>
import openPricesApi from "../services/openPricesApi";
import errorUtils from "../utils/error";

export default {
  data() {
    return {
      locationOsmType: this.$route.params.osmType,
      locationOsmId: this.$route.params.osmId,
      locationNotFound: false,
      loading: true,
    };
  },
  mounted() {
    this.getLocation();
  },
  methods: {
    getLocation() {
      return openPricesApi
        .getLocationByOsmTypeAndId(this.locationOsmType, this.locationOsmId)
        .then((data) => {
          return this.$router.replace({
            name: "location-detail",
            params: { id: data.id },
          });
        })
        .catch((error) => {
          if (error.status === 404) {
            this.locationNotFound = true;
          } else {
            errorUtils.alertApiError(error);
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
  },
};
</script>
