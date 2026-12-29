<template>
  <v-chip
    v-if="hasProductCategories"
    label
    size="small"
    density="comfortable"
    @click="showProductCategoriesDialog"
  >
    <i>{{
      $t("ProductCard.CategoryTotal", { count: effectiveCategories.length })
    }}</i>
    <ProductCategoriesDialog
      v-if="productCategoriesDialog"
      v-model="productCategoriesDialog"
      :categories="effectiveCategories"
      @close="productCategoriesDialog = false"
    />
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
    <i>{{ $t("ProductCard.CategoriesLower") }}</i>
    <v-tooltip activator="parent" open-on-click location="top">
      {{ $t("ProductCard.CategoriesMissing") }}
    </v-tooltip>
    <ProductOffUpdateDialog
      v-if="offUpdateDialog"
      v-model="offUpdateDialog"
      :product="product"
      field="categories"
      @update="onProductUpdated"
      @close="offUpdateDialog = false"
    />
  </v-chip>
</template>

<script>
import { defineAsyncComponent } from "vue";

export default {
  components: {
    ProductCategoriesDialog: defineAsyncComponent(
      () => import("../components/ProductCategoriesDialog.vue"),
    ),
    ProductOffUpdateDialog: defineAsyncComponent(
      () => import("../components/ProductOffUpdateDialog.vue"),
    ),
  },
  props: {
    product: {
      type: Object,
      default: null,
    },
    productCategories: {
      type: Array,
      default: () => [],
    },
    readonly: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      productCategoriesDialog: false,
      offUpdateDialog: false,
      localCategories: null,
    };
  },
  computed: {
    canEdit() {
      return !this.readonly && Boolean(this.product && this.product.code);
    },
    effectiveCategories() {
      return this.localCategories !== null
        ? this.localCategories
        : this.productCategories;
    },
    hasProductCategories() {
      return this.effectiveCategories && this.effectiveCategories.length;
    },
  },
  methods: {
    showProductCategoriesDialog() {
      this.productCategoriesDialog = true;
    },
    openOffUpdateDialog() {
      this.offUpdateDialog = true;
    },
    onProductUpdated(payload) {
      if (payload && Array.isArray(payload.categories)) {
        this.localCategories = payload.categories;
      }
    },
  },
};
</script>
