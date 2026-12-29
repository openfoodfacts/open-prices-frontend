<template>
  <v-dialog scrollable :width="dialogWidth">
    <v-card :title="dialogTitle">
      <template #append>
        <v-btn
          icon="mdi-close"
          variant="text"
          :aria-label="$t('ProductOffUpdate.Close')"
          @click="close"
        />
      </template>

      <v-divider />

      <v-card-text>
        <v-alert v-if="!username" type="warning" variant="tonal" class="mb-4">
          {{ $t("ProductOffUpdate.SignInRequired") }}
        </v-alert>

        <div
          v-if="product && product.product_name"
          class="text-subtitle-2 mb-3"
        >
          {{ product.product_name }}
        </div>

        <template v-if="field === 'quantity'">
          <div class="text-body-2 mb-1">
            {{ $t("Common.Quantity") }}
          </div>
          <v-text-field
            v-model="quantity"
            density="compact"
            variant="outlined"
            type="text"
            :placeholder="$t('ProductOffUpdate.QuantityPlaceholder')"
            :disabled="!username || loading"
          />
        </template>

        <template v-else>
          <div class="text-body-2 mb-1">
            {{ $t("Common.Categories") }}
          </div>
          <v-combobox
            v-model="categories"
            :items="suggestedCategories"
            :loading="loadingCategories"
            :disabled="!username || loading"
            density="compact"
            variant="outlined"
            chips
            clearable
            closable-chips
            multiple
          >
            <template #chip="{ props, item }">
              <v-chip v-bind="props">
                <strong>{{ item.raw }}</strong>
              </v-chip>
            </template>
          </v-combobox>
        </template>
      </v-card-text>

      <v-divider />

      <v-card-actions>
        <v-spacer v-if="$vuetify.display.smAndUp" />
        <v-btn
          color="primary"
          variant="flat"
          :block="!$vuetify.display.smAndUp"
          :disabled="!username || !formFilled"
          :loading="loading"
          @click="submitUpdate"
        >
          {{ $t("ProductOffUpdate.Save") }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import { mapStores } from "pinia";
import { useAppStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import error_utils from "../utils/error.js";
import { parseQuantityInput } from "../utils/productQuantity.js";

export default {
  props: {
    product: {
      type: Object,
      default: null,
    },
    field: {
      type: String,
      default: "quantity",
      validator: (value) => ["quantity", "categories"].includes(value),
    },
  },
  emits: ["update", "close"],
  data() {
    return {
      quantity: "",
      categories: [],
      suggestedCategories: [],
      loading: false,
      loadingCategories: false,
    };
  },
  computed: {
    ...mapStores(useAppStore),
    username() {
      return this.appStore.user.username;
    },
    dialogTitle() {
      return this.field === "quantity"
        ? this.$t("ProductOffUpdate.QuantityTitle")
        : this.$t("ProductOffUpdate.CategoriesTitle");
    },
    flavor() {
      return (this.product && this.product.source) || "off";
    },
    formFilled() {
      if (this.field === "quantity") {
        return Boolean(this.quantity && this.quantity.trim());
      }
      return this.categories.length > 0;
    },
    dialogWidth() {
      return this.$vuetify.display.smAndUp ? "500" : "100%";
    },
  },
  mounted() {
    if (this.field === "categories") {
      this.getChallenges();
    }
  },
  methods: {
    getChallenges() {
      this.loadingCategories = true;
      return openPricesApi
        .getChallenges({ order_by: "-created" })
        .then((data) => {
          const challenges = (data && data.items) || [];
          const challengeCategories = challenges.map(
            (challenge) => challenge.categories || [],
          );
          this.suggestedCategories = Array.from(
            new Set(challengeCategories.flat()),
          );
        })
        .catch(() => {
          this.suggestedCategories = [];
        })
        .finally(() => {
          this.loadingCategories = false;
        });
    },
    submitUpdate() {
      if (!this.product || !this.product.code || !this.formFilled) return;
      this.loading = true;
      const updateParams =
        this.field === "quantity"
          ? { quantity: this.quantity.trim() }
          : { categories: this.categories.join(",") };
      const inputData = {
        flavor: this.flavor,
        product_language_code: this.appStore.getUserLanguage,
        update_params: updateParams,
      };
      openPricesApi
        .updateOffProduct(this.product.code, inputData)
        .then(() => {
          const payload =
            this.field === "quantity"
              ? {
                  field: "quantity",
                  raw: this.quantity.trim(),
                  parsed: parseQuantityInput(this.quantity),
                }
              : {
                  field: "categories",
                  categories: [...this.categories],
                };
          this.$emit("update", payload);
          this.close();
        })
        .catch((error) => error_utils.alertApiError(error))
        .finally(() => {
          this.loading = false;
        });
    },
    close() {
      this.$emit("close");
    },
  },
};
</script>
