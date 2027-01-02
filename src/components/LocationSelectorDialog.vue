<template>
  <v-dialog scrollable :height="dialogHeight" :width="dialogWidth">
    <v-card :title="$t('Common.LocationFindShop')">
      <template #append>
        <v-icon icon="mdi-close" @click="close" />
      </template>

      <v-divider />

      <v-card-text>
        <v-tabs v-model="currentDisplay" :grow="!$vuetify.display.smAndUp">
          <v-tab v-for="item in displayItems" :key="item.key" :value="item.key">
            <v-icon
              :start="$vuetify.display.smAndUp || !!item.valueSmallScreen"
            >
              {{ item.icon }}
            </v-icon>
            <span v-if="$vuetify.display.smAndUp">{{
              $t("Common." + item.value)
            }}</span>
            <span v-else>
              <span v-if="item.valueSmallScreen">{{
                $t("Common." + item.valueSmallScreen)
              }}</span>
            </span>
          </v-tab>
        </v-tabs>

        <v-tabs-window v-model="currentDisplay" disabled>
          <v-tabs-window-item value="favorite">
            <template v-if="favoriteLocations.length">
              <v-row :dense="$vuetify.display.xs">
                <v-col
                  v-for="location in favoriteLocations"
                  :key="getLocationId(location)"
                  cols="12"
                  sm="6"
                >
                  <LocationCard
                    class="mb-2"
                    :location="location"
                    :hideLocationFooterRow="true"
                    :showFavoriteButton="true"
                    :readonly="true"
                    height="100%"
                    width="100%"
                    elevation="1"
                    @click="selectLocation(location)"
                  />
                </v-col>
              </v-row>
              <v-row>
                <v-col cols="12">
                  <v-btn
                    size="small"
                    color="primary"
                    @click="clearFavoriteLocations"
                  >
                    {{ $t("Common.Clear") }}
                  </v-btn>
                </v-col>
              </v-row>
            </template>
            <p v-else>
              {{
                $t(
                  "LocationSelector.FavoriteLocations",
                  favoriteLocations.length,
                )
              }}
            </p>
          </v-tabs-window-item>

          <v-tabs-window-item value="recent">
            <template v-if="recentLocations.length">
              <v-row :dense="$vuetify.display.xs">
                <v-col
                  v-for="location in recentLocations"
                  :key="getLocationId(location)"
                  cols="12"
                  sm="6"
                >
                  <LocationCard
                    class="mb-2"
                    :location="location"
                    :hideLocationFooterRow="true"
                    :showFavoriteButton="true"
                    :readonly="true"
                    height="100%"
                    width="100%"
                    elevation="1"
                    @click="selectLocation(location)"
                  />
                </v-col>
              </v-row>
              <v-row>
                <v-col cols="12">
                  <v-btn
                    size="small"
                    color="primary"
                    @click="clearRecentLocations"
                  >
                    {{ $t("Common.Clear") }}
                  </v-btn>
                </v-col>
              </v-row>
            </template>
            <p v-else>
              {{
                $t("LocationSelector.RecentLocations", recentLocations.length)
              }}
            </p>
          </v-tabs-window-item>

          <v-tabs-window-item value="osm">
            <v-form class="mb-4" @submit.prevent="locationOsmSearch">
              <v-text-field
                ref="locationOsmSearchInput"
                v-model="locationOsmSearchForm.q"
                :label="$t('Common.LocationSearchByName')"
                :hint="
                  $t('Common.ExamplesWithColonAndValue', {
                    value: OSM_EXAMPLES,
                  })
                "
                type="text"
                :loading="loading"
                clearable
                persistent-hint
              >
                <template #append-inner>
                  <v-btn
                    color="primary"
                    icon="mdi-magnify"
                    :disabled="!locationOsmSearchForm.q"
                    @click="locationOsmSearch"
                  />
                </template>
              </v-text-field>
            </v-form>

            <p
              v-if="searchProvider === 'osm'"
              class="text-caption text-warning mt-2"
            >
              <i18n-t keypath="LocationSelector.Warning" tag="i">
                <template #newline>
                  <br />
                </template>
              </i18n-t>
            </p>

            <!-- search error -->
            <v-alert
              v-if="searchError"
              data-name="location-search-error-alert"
              type="error"
              variant="outlined"
              density="compact"
            >
              {{ $t("LocationSelector.SearchError") }}
            </v-alert>

            <!-- results -->
            <v-sheet v-if="results !== null">
              <v-row v-if="results.length">
                <v-col cols="12" sm="6">
                  <LocationCard
                    v-for="location in results"
                    :key="getLocationId(location)"
                    :location="location"
                    :hideLocationFooterRow="true"
                    :readonly="true"
                    class="mb-2"
                    width="100%"
                    elevation="1"
                    @click="selectLocation(location)"
                  />
                </v-col>
                <v-col cols="12" sm="6" style="min-height: 400px">
                  <LeafletMap
                    :locations="results"
                    :showActions="true"
                    @locationSelected="selectLocation"
                  />
                </v-col>
              </v-row>

              <p v-else>
                <v-alert
                  class="mb-2"
                  color="primary"
                  variant="outlined"
                  density="compact"
                  icon="mdi-information"
                >
                  {{ $t("LocationSelector.NoResultHelpKeywords") }}
                </v-alert>
                <v-alert
                  class="mb-2"
                  color="primary"
                  variant="outlined"
                  density="compact"
                  icon="mdi-information"
                >
                  <i18n-t keypath="LocationSelector.NoResultHelpOSM" tag="span">
                    <template #osm_name>
                      {{ OSM_NAME }}
                    </template>
                    <template #osm_url>
                      <a
                        :href="OSM_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {{ OSM_URL }}
                      </a>
                    </template>
                  </i18n-t>
                </v-alert>
              </p>
            </v-sheet>
          </v-tabs-window-item>

          <v-tabs-window-item value="online">
            <v-form @submit.prevent="createOnline">
              <v-text-field
                ref="locationOnlineFormInput"
                v-model="locationOnlineForm.website_url"
                :label="$t('Common.Website')"
                :hint="
                  $t('Common.ExampleWithColonAndValue', {
                    value: 'https://www.example.com',
                  })
                "
                type="text"
                :rules="urlRules"
                :loading="loading"
                clearable
                persistent-hint
              >
                <template #append-inner>
                  <v-btn
                    color="primary"
                    icon="mdi-plus"
                    :disabled="!locationOnlineFormFilled"
                    @click="createOnline"
                  />
                </template>
              </v-text-field>
            </v-form>
          </v-tabs-window-item>
        </v-tabs-window>
      </v-card-text>

      <v-divider v-if="currentDisplay === 'osm'" />

      <v-card-actions v-if="currentDisplay === 'osm'" class="justify-end">
        <div>
          <i18n-t keypath="LocationSelector.PoweredBy.text" tag="span">
            <template #url>
              <a
                v-if="searchProvider === 'nominatim'"
                :href="OSM_NOMINATIM_URL"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ OSM_NOMINATIM_ATTRIBUTION }}
              </a>
              <a
                v-if="searchProvider === 'photon'"
                :href="OSM_PHOTON_URL"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ OSM_PHOTON_ATTRIBUTION }}
              </a>
            </template>
          </i18n-t>
        </div>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import { defineAsyncComponent } from "vue";
import { mapStores } from "pinia";
import { useAppStore } from "../store";
import openStreetMapApi from "../services/openStreetMapApi";
import openPricesApi from "../services/openPricesApi";
import error_utils from "../utils/error.js";
import constants from "../constants";
import utils from "../utils.js";
import geo_utils from "../utils/geo.js";

export default {
  components: {
    LocationCard: defineAsyncComponent(
      () => import("../components/LocationCard.vue"),
    ),
    LeafletMap: defineAsyncComponent(
      () => import("../components/LeafletMap.vue"),
    ),
  },
  props: {
    physicalOnly: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["location", "close"],
  data() {
    return {
      // location forms
      locationOsmSearchForm: {
        q: "",
      },
      locationOnlineForm: {
        website_url: "",
      },
      loading: false,
      results: null,
      searchError: false,
      searchRequestId: 0,
      // config
      searchProvider: constants.LOCATION_SEARCH_PROVIDER_LIST[1].key, // photon
      currentDisplay: null, // see mounted
      OSM_EXAMPLES:
        "Carrefour rue la fayette 75010 paris ; Auchan Grenoble ; N12208020359",
      OSM_NAME: constants.OSM_NAME,
      OSM_URL: constants.OSM_URL,
      OSM_NOMINATIM_URL: constants.OSM_NOMINATIM_URL,
      OSM_NOMINATIM_ATTRIBUTION: constants.OSM_NOMINATIM_ATTRIBUTION,
      OSM_PHOTON_URL: constants.OSM_PHOTON_URL,
      OSM_PHOTON_ATTRIBUTION: constants.OSM_PHOTON_ATTRIBUTION,
    };
  },
  computed: {
    ...mapStores(useAppStore),
    displayItems() {
      if (this.physicalOnly) {
        return constants.LOCATION_SELECTOR_DISPLAY_LIST.filter(
          (item) => item.key !== constants.LOCATION_SELECTOR_DISPLAY_ONLINE,
        );
      }
      return constants.LOCATION_SELECTOR_DISPLAY_LIST;
    },
    dialogHeight() {
      return this.$vuetify.display.smAndUp ? "80%" : "100%";
    },
    dialogWidth() {
      return this.$vuetify.display.smAndUp ? "80%" : "100%";
    },
    favoriteLocations() {
      return this.filterPhysicalLocations(this.appStore.getFavoriteLocations);
    },
    recentLocations() {
      return this.filterPhysicalLocations(this.appStore.getRecentLocations);
    },
    locationOnlineFormFilled() {
      return (
        !!this.locationOnlineForm.website_url &&
        this.urlRules.every(
          (rule) => rule(this.locationOnlineForm.website_url) === true,
        )
      );
    },
    urlRules() {
      return [
        // v => !!v || this.$t('Common.FieldIsRequired'),
        (v) => !v || utils.isURL(v) || this.$t("Common.URLInvalid"),
      ];
    },
  },
  watch: {
    currentDisplay(value) {
      if (value === constants.LOCATION_SELECTOR_DISPLAY_OSM) {
        window.setTimeout(() => this.$refs.locationOsmSearchInput.focus(), 200);
      } else if (value === constants.LOCATION_SELECTOR_DISPLAY_ONLINE) {
        window.setTimeout(
          () => this.$refs.locationOnlineFormInput.focus(),
          200,
        );
      }
    },
  },
  mounted() {
    const defaultMode = this.appStore.user.location_finder_default_mode;
    this.currentDisplay = this.displayItems.some(
      (item) => item.key === defaultMode,
    )
      ? defaultMode
      : constants.LOCATION_SELECTOR_DISPLAY_OSM;
  },
  methods: {
    fieldRequired(v) {
      return !!v;
    },
    getLocationId(location) {
      return geo_utils.getLocationId(location);
    },
    filterPhysicalLocations(locations) {
      return this.physicalOnly
        ? locations.filter((location) =>
            geo_utils.hasLocationCoordinates(location),
          )
        : locations;
    },
    locationOsmSearch() {
      const query = (this.locationOsmSearchForm.q || "").trim();
      if (!query) return;
      this.$refs.locationOsmSearchInput.blur();
      this.results = null;
      this.searchError = false;
      this.loading = true;
      // tag this request so stale responses (from an earlier, slower search)
      // don't overwrite the state of the latest one
      const requestId = ++this.searchRequestId;
      const isLatestRequest = () => requestId === this.searchRequestId;
      // search by id (N12208020359, W12208020359, R12208020359, or 7+ digit numeric id)
      const prefixedOsmIdMatch = query.match(/^[NWR](\d+)$/i);
      const numericOsmIdMatch = query.match(/^\d{7,}$/);
      if (prefixedOsmIdMatch || numericOsmIdMatch) {
        const id = prefixedOsmIdMatch ? prefixedOsmIdMatch[1] : query;
        openStreetMapApi
          .openstreetmapNominatimLookup(id)
          .then((data) => {
            if (isLatestRequest()) this.results = data;
          })
          .catch(() => {
            if (isLatestRequest()) this.searchError = true;
          })
          .finally(() => {
            if (isLatestRequest()) this.loading = false;
          });
        // search by name
      } else {
        openStreetMapApi
          .openstreetmapSearch(
            this.locationOsmSearchForm.q,
            this.searchProvider,
          )
          .then((data) => {
            if (isLatestRequest()) this.results = data;
          })
          .catch(() => {
            if (isLatestRequest()) this.searchError = true;
          })
          .finally(() => {
            if (isLatestRequest()) this.loading = false;
          });
      }
    },
    createOnline() {
      this.loading = true;
      const website_url_cleaned = utils.getURLOrigin(
        this.locationOnlineForm.website_url,
      );
      openPricesApi
        .createLocationOnline({ website_url: website_url_cleaned })
        .then((location) => {
          this.selectLocation(location);
        })
        .catch((error) => {
          error_utils.alertApiError(error);
        })
        .finally(() => {
          this.loading = false;
        });
    },
    selectLocation(location) {
      this.$emit("location", location);
      this.close();
    },
    clearFavoriteLocations() {
      if (this.physicalOnly) {
        this.favoriteLocations.forEach((location) =>
          this.appStore.removeFavoriteLocation(location),
        );
      } else {
        this.appStore.clearFavoriteLocations();
      }
    },
    clearRecentLocations() {
      if (this.physicalOnly) {
        this.recentLocations.forEach((location) =>
          this.appStore.removeRecentLocation(location),
        );
      } else {
        this.appStore.clearRecentLocations();
      }
    },
    close() {
      this.$emit("close");
    },
  },
};
</script>
