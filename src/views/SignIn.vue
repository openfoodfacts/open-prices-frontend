<template>
  <v-row v-if="errorMessage">
    <v-col cols="12" md="6">
      <v-alert
        type="error"
        variant="tonal"
        border="start"
        density="compact"
        closable
        role="alert"
        data-name="signin-error-alert"
        @click:close="errorMessage = null"
      >
        {{ errorMessage }}
      </v-alert>
    </v-col>
  </v-row>

  <v-row v-if="ENV !== 'prod'">
    <v-col cols="12" md="6">
      <v-form @submit.prevent="signIn">
        <v-row>
          <v-col>
            <v-alert
              color="primary"
              variant="outlined"
              density="compact"
              icon="mdi-information"
            >
              <i18n-t keypath="Common.SignInOFFAccount" tag="span">
                <template #url>
                  <OpenFoodFactsLink display="link" />
                </template>
              </i18n-t>
            </v-alert>
          </v-col>
        </v-row>

        <v-row>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="signinForm.username"
              :label="$t('SignIn.UsernameLabel')"
              type="text"
              class="input-lowercase"
              autocomplete="username"
              hide-details="auto"
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="signinForm.password"
              :label="$t('SignIn.Password')"
              :append-inner-icon="passwordVisible ? 'mdi-eye-off' : 'mdi-eye'"
              :type="passwordVisible ? 'text' : 'password'"
              autocomplete="current-password"
              hide-details="auto"
              @click:append-inner="passwordVisible = !passwordVisible"
            />
          </v-col>
        </v-row>

        <v-row>
          <v-col>
            <v-btn
              type="submit"
              class="float-right"
              color="primary"
              :loading="loading"
              :disabled="!formFilled"
            >
              {{ $t("SignIn.Button") }}
            </v-btn>
          </v-col>
        </v-row>
      </v-form>
    </v-col>
  </v-row>

  <v-row v-if="keycloak">
    <v-col cols="12" md="6">
      <v-row>
        <v-col>
          <v-alert
            color="primary"
            variant="outlined"
            density="compact"
            icon="mdi-information"
          >
            {{
              $t("SignIn.SignInWithOpenFoodFactsAuth", { off_name: OFF_NAME })
            }}
          </v-alert>
        </v-col>
      </v-row>
      <v-row>
        <v-col>
          <v-btn type="button" block color="primary" @click="keycloak.login()">
            {{ $t("SignIn.Button") }}
          </v-btn>
        </v-col>
      </v-row>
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
import { mapStores } from "pinia";
import { useAppStore } from "../store";
import constants from "../constants";
import openPricesApi from "../services/openPricesApi";
import keycloakService from "../services/keycloakService";
import error_utils from "../utils/error.js";

export default {
  components: {
    OpenFoodFactsLink: defineAsyncComponent(
      () => import("../components/OpenFoodFactsLink.vue"),
    ),
  },
  data() {
    return {
      signinForm: {
        username: "",
        password: "",
      },
      passwordVisible: false,
      loading: false,
      errorMessage: null,
      keycloak: null,
      ENV: import.meta.env.VITE_OPEN_PRICES_ENV,
      OFF_NAME: constants.OFF_NAME,
    };
  },
  computed: {
    ...mapStores(useAppStore),
    formFilled() {
      return Object.values(this.signinForm).every((x) => !!x);
    },
  },
  mounted() {
    this.loading = true;
    // Before checking keycloak, let's check if user is already signed in
    if (this.appStore.user.username) {
      this.loading = false;
      return this.done();
    }
    keycloakService.init((keycloak, error) => {
      if (error) {
        this.errorMessage = error_utils.getApiErrorMessage(error);
        this.loading = false;
        return;
      }
      if (keycloak !== null) {
        this.loading = false;
        this.keycloak = keycloak;
        if (keycloak.authenticated) {
          this.signInWithKeycloak(keycloak.token);
        }
      }
    });
  },
  methods: {
    handleAuthResponse(data) {
      this.loading = false;
      if (data["access_token"]) {
        this.errorMessage = null;
        this.appStore.signIn(data);
        this.done();
      } else {
        this.errorMessage = this.$t("SignIn.WrongCredentials");
      }
    },
    handleAuthError(error) {
      if (error.status === 401) {
        this.errorMessage = this.$t("SignIn.WrongCredentials");
      } else {
        this.errorMessage = error_utils.getApiErrorMessage(error);
      }
      console.error(error);
      this.loading = false;
    },
    signIn() {
      this.loading = true;
      this.errorMessage = null;
      openPricesApi
        .signIn(
          this.signinForm.username.toLowerCase().trim(),
          this.signinForm.password,
        )
        .then(this.handleAuthResponse)
        .catch(this.handleAuthError);
    },
    signInWithKeycloak(access_token) {
      this.loading = true;
      this.errorMessage = null;
      openPricesApi
        .signInWithKeycloak(access_token)
        .then(this.handleAuthResponse)
        .catch(this.handleAuthError);
    },
    done() {
      const nextParam = this.$route.query.next;
      let path = "/dashboard";
      let query = { signinSuccess: "true" };

      // see src/router.js > router.beforeEach
      if (nextParam) {
        const [nextParamPath, nextParamQuery] = nextParam.split("?");
        if (nextParamPath) {
          path = nextParamPath;
          if (nextParamQuery) {
            query = Object.fromEntries(new URLSearchParams(nextParamQuery));
            query.signinSuccess = "true";
          }
        }
      }

      this.$router.push({ path, query });
    },
  },
};
</script>
