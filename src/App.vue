<template>
  <v-app>
    <Header />

    <v-main>
      <v-container>
        <Breadcrumbs />
        <router-view />
      </v-container>
    </v-main>

    <Footer />

    <v-snackbar
      v-model="pricesStore.deleteSuccessMessage"
      color="success"
      :timeout="2000"
    >
      {{ $t("PriceDelete.Success") }}
    </v-snackbar>
  </v-app>
</template>

<script>
import { useTheme } from "vuetify";
import { defineComponent } from "vue";
import Header from "./components/Header.vue";
import Footer from "./components/Footer.vue";
import Breadcrumbs from "./components/Breadcrumbs.vue";
import { mapStores } from "pinia";
import { useAppStore, usePricesStore } from "./store";

export default defineComponent({
  components: {
    Header,
    Footer,
    Breadcrumbs,
  },
  data() {
    return {
      prefersDarkScheme: window.matchMedia("(prefers-color-scheme: dark)"),
      theme: useTheme(),
    };
  },
  computed: {
    ...mapStores(useAppStore, usePricesStore),
  },
  mounted() {
    if (this.appStore.getUserPreferedTheme) {
      this.theme.change(this.appStore.getUserPreferedTheme);
    } else {
      this.theme.change(this.prefersDarkScheme.matches ? "dark" : "light");
    }
  },
});
</script>
