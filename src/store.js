import { defineStore } from "pinia";
import constants from "./constants";
import utils from "./utils.js";
import geo_utils from "./utils/geo.js";

const RECENT_LOCATIONS_MAX_SIZE = 10;

export const useAppStore = defineStore("app", {
  state: () => ({
    user: {
      username: null,
      token: null,
      is_moderator: false,
      last_product_type_used: constants.PRICE_TYPE_PRODUCT, // or 'PRICE_TYPE_CATEGORY'
      last_currency_used: import.meta.env.VITE_DEFAULT_CURRENCY, // 'EUR'
      favorite_locations: [],
      recent_locations: [],
      language: import.meta.env.VITE_DEFAULT_LOCALE, // 'en'
      country: import.meta.env.VITE_DEFAULT_COUNTRY, // 'FR',
      favorite_currencies: [import.meta.env.VITE_DEFAULT_CURRENCY], // ['EUR']
      proofs: [],
      proofTotal: null,
      product_display_barcode: false,
      product_display_category_tag: false,
      product_display_source: false,
      location_display_osm_id: false,
      drawer_display_experiments: true,
      preferedTheme: null,
      price_list_display_default_mode: constants.DISPLAY_LIST[0].key,
      location_finder_default_mode:
        constants.LOCATION_SELECTOR_DISPLAY_LIST[2].key, // Physical
      barcode_scanner_default_mode:
        constants.PRODUCT_SELECTOR_DISPLAY_LIST[0].key,
      barcode_scanner_library: constants.BARCODE_SCANNER_DISPLAY_LIST[0].key,
    },
    stats: {
      total: null, // see openPricesApi.getStats
      today: null, // see openPricesApi.getTodayStats
    },
    toasts: [],
  }),
  getters: {
    getValidTotalStats: (state) => () => {
      // valid until the next backend refresh (see TOTAL_STATS_REFRESH_INTERVAL_HOURS)
      // returns a function: Pinia caches getter results, but the expiry depends on Date.now()
      const totalStats = state.stats?.total;
      if (!totalStats?.updated) return null;
      const expiresAt =
        new Date(totalStats.updated).getTime() +
        constants.TOTAL_STATS_REFRESH_INTERVAL_HOURS * 60 * 60 * 1000;
      return Date.now() < expiresAt ? totalStats : null;
    },
    getValidTodayStats: (state) => (createdGte) => {
      // valid for TODAY_STATS_CACHE_MINUTES, and only for the same day start
      // (e.g. not after midnight, or after a timezone change)
      const todayStats = state.stats?.today;
      if (!todayStats?.fetched_at || !todayStats?.created__gte) return null;
      const isSameDay =
        new Date(todayStats.created__gte).getTime() ===
        new Date(createdGte).getTime();
      const expiresAt =
        todayStats.fetched_at + constants.TODAY_STATS_CACHE_MINUTES * 60 * 1000;
      return isSameDay && Date.now() < expiresAt ? todayStats : null;
    },
    getFavoriteLocations: (state) => {
      return state.user.favorite_locations || [];
    },
    getRecentLocations: (state) => {
      return state.user.recent_locations;
    },
    getUserLanguage: (state) => {
      return state.user.language;
    },
    getUserCountry: (state) => {
      return state.user.country;
    },
    getUserProofTotal: (state) => {
      return state.user.proofTotal;
    },
    getUserFavoriteCurrencies: (state) => {
      return state.user.favorite_currencies;
    },
    getUserLastCurrencyUsed: (state) => {
      return state.user.last_currency_used;
    },
    getUserPreferedTheme: (state) => {
      return state.user.preferedTheme;
    },
  },
  actions: {
    signIn(data) {
      this.user.username = data["user_id"];
      this.user.token = data["access_token"];
      this.user.is_moderator = data["is_moderator"] || false;
    },
    signOut() {
      this.user.username = null;
      this.user.token = null;
      this.user.is_moderator = false;
    },
    isRecentLocation(location) {
      return this.user.recent_locations.some(
        (recentLocation) =>
          geo_utils.getLocationId(recentLocation) ===
          geo_utils.getLocationId(location),
      );
    },
    addRecentLocation(location) {
      this.user.recent_locations = utils.addObjectToArray(
        this.user.recent_locations,
        location,
        true,
      );
      // Only store the 10 most recent locations
      if (this.user.recent_locations.length > RECENT_LOCATIONS_MAX_SIZE) {
        this.user.recent_locations = this.user.recent_locations.slice(
          0,
          RECENT_LOCATIONS_MAX_SIZE,
        );
      }
    },
    removeRecentLocation(location) {
      this.user.recent_locations = utils.removeObjectFromArray(
        this.user.recent_locations,
        location,
      );
    },
    clearRecentLocations() {
      this.user.recent_locations = [];
    },
    isFavoriteLocation(location) {
      return this.user.favorite_locations.some(
        (favoriteLocation) =>
          geo_utils.getLocationId(favoriteLocation) ===
          geo_utils.getLocationId(location),
      );
    },
    addFavoriteLocation(location) {
      this.user.favorite_locations = utils.addObjectToArray(
        this.user.favorite_locations,
        location,
        true,
      );
    },
    removeFavoriteLocation(location) {
      this.user.favorite_locations = utils.removeObjectFromArray(
        this.user.favorite_locations,
        location,
      );
    },
    clearFavoriteLocations() {
      this.user.favorite_locations = [];
    },
    setLanguage(language) {
      this.user.language = language;
    },
    setCountry(country) {
      this.user.country = country;
    },
    setFavoriteCurrencies(currencies) {
      this.user.favorite_currencies = currencies;
    },
    setLastCurrencyUsed(currency) {
      this.user.last_currency_used = currency;
    },
    setProofTotal(proofTotal) {
      this.user.proofTotal = proofTotal;
    },
    addProof(proof) {
      if (
        !this.user.proofs.some((existingProof) => existingProof.id === proof.id)
      ) {
        this.user.proofs.push(proof);
      }
    },
    updateProof(proofId, params) {
      const proof = this.user.proofs.find((proof) => proof.id === proofId);
      Object.assign(proof, params);
    },
    removeProof(proofId) {
      this.user.proofs = this.user.proofs.filter(
        (proof) => proof.id !== proofId,
      );
      this.user.proofTotal -= 1;
    },
    setPreferedTheme(theme) {
      this.user.preferedTheme = theme;
    },
    setTotalStats(totalStats) {
      this.stats = { ...this.stats, total: totalStats };
    },
    setTodayStats(todayStats) {
      this.stats = {
        ...this.stats,
        today: { ...todayStats, fetched_at: Date.now() },
      };
    },
    pushToast(toast) {
      const normalizedToast =
        typeof toast === "string" ? { message: toast } : { ...toast };
      const dedupeKey =
        normalizedToast.messageKey || normalizedToast.message || "";
      if (
        dedupeKey &&
        this.toasts.some(
          (existing) => (existing.messageKey || existing.message) === dedupeKey,
        )
      ) {
        return;
      }
      this.toasts.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        color: normalizedToast.color || undefined,
        timeout: normalizedToast.timeout ?? 6000,
        message: normalizedToast.message || "",
        messageKey: normalizedToast.messageKey || null,
        action: normalizedToast.action || null,
      });
    },
    dismissToast(id) {
      if (!id) {
        this.toasts.shift();
        return;
      }
      this.toasts = this.toasts.filter((toast) => toast.id !== id);
    },
  },
  // pinia-plugin-persistedstate
  persist: {
    storage: localStorage,
    pick: ["user", "stats"],
  },
});
