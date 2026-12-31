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

    <GlobalToastSnackbar />
  </v-app>
</template>

<script>
import { useTheme } from "vuetify";
import { defineAsyncComponent, defineComponent } from "vue";
import Header from "./components/Header.vue";
import Footer from "./components/Footer.vue";
import Breadcrumbs from "./components/Breadcrumbs.vue";
import { mapStores } from "pinia";
import { useAppStore } from "./store";

export default defineComponent({
  components: {
    Header,
    Footer,
    Breadcrumbs,
    GlobalToastSnackbar: defineAsyncComponent(
      () => import("./components/GlobalToastSnackbar.vue"),
    ),
  },
  data() {
    return {
      prefersDarkScheme: window.matchMedia("(prefers-color-scheme: dark)"),
      theme: useTheme(),
    };
  },
  computed: {
    ...mapStores(useAppStore),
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
