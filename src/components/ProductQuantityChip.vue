<template>
  <v-chip v-if="effectiveQuantity" label size="small" density="comfortable">
    {{ productQuantityWithUnitDisplay }}
  </v-chip>
  <v-chip
    v-else
    label
    size="small"
    density="comfortable"
    prepend-icon="mdi-help"
    color="warning"
    :link="canEdit"
    @click="canEdit && openOffUpdateDialog()"
  >
    <i>{{ productQuantityUnitDisplay }}</i>
    <v-tooltip activator="parent" open-on-click location="top">
      {{ $t("ProductCard.QuantityMissing") }}
    </v-tooltip>
    <ProductOffUpdateDialog
      v-if="offUpdateDialog"
      v-model="offUpdateDialog"
      :product="product"
      field="quantity"
      @update="onProductUpdated"
      @close="offUpdateDialog = false"
    />
  </v-chip>
</template>

<script>
import { defineAsyncComponent } from "vue";
import constants from "../constants";

export default {
  components: {
    ProductOffUpdateDialog: defineAsyncComponent(
      () => import("../components/ProductOffUpdateDialog.vue"),
    ),
  },
  props: {
    product: {
      type: Object,
      default: null,
    },
    productQuantity: {
      type: Number,
      default: null,
    },
    productQuantityUnit: {
      type: String,
      default: constants.PRODUCT_QUANTITY_UNIT_G,
      examples: [
        constants.PRODUCT_QUANTITY_UNIT_G,
        constants.PRODUCT_QUANTITY_UNIT_ML,
      ],
    },
    readonly: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      offUpdateDialog: false,
      localQuantity: null,
      localQuantityUnit: null,
    };
  },
  computed: {
    canEdit() {
      return !this.readonly && Boolean(this.product && this.product.code);
    },
    effectiveQuantity() {
      return this.localQuantity !== null
        ? this.localQuantity
        : this.productQuantity;
    },
    effectiveQuantityUnit() {
      return this.localQuantityUnit || this.productQuantityUnit;
    },
    productQuantityUnitDisplay() {
      return this.effectiveQuantityUnit || constants.PRODUCT_QUANTITY_UNIT_G;
    },
    productQuantityWithUnitDisplay() {
      if (this.effectiveQuantityUnit === constants.PRODUCT_QUANTITY_UNIT_ML) {
        if (this.effectiveQuantity >= 1000) {
          return this.$t("ProductCard.ProductQuantityLitre", [
            this.effectiveQuantity / 1000,
          ]);
        } else {
          return this.$t("ProductCard.ProductQuantityMililitre", [
            this.effectiveQuantity,
          ]);
        }
      }
      if (this.effectiveQuantity >= 1000) {
        return this.$t("ProductCard.ProductQuantityKilogram", [
          this.effectiveQuantity / 1000,
        ]);
      }
      return this.$t("ProductCard.ProductQuantityGram", [
        this.effectiveQuantity,
      ]);
    },
  },
  methods: {
    openOffUpdateDialog() {
      this.offUpdateDialog = true;
    },
    onProductUpdated(payload) {
      if (payload && payload.parsed) {
        this.localQuantity = payload.parsed.quantity;
        this.localQuantityUnit = payload.parsed.unit;
      }
    },
  },
};
</script>
