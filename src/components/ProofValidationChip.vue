<template>
  <v-chip
    v-if="count > 0"
    label
    size="small"
    density="comfortable"
    color="primary"
    prepend-icon="mdi-checkbox-marked-circle-plus-outline"
    :link="true"
    @click="openDialog"
  >
    {{ $t("ProofCard.ValidationOpportunities", { count }) }}
    <v-tooltip activator="parent" open-on-click location="top">
      {{ $t("ProofCard.ValidationOpportunitiesTooltip") }}
    </v-tooltip>
    <ProofValidationDialog
      v-if="validationDialog"
      v-model="validationDialog"
      :proof="proof"
      @validated="onValidated"
      @close="validationDialog = false"
    />
  </v-chip>
</template>

<script>
import { defineAsyncComponent } from "vue";

export default {
  components: {
    ProofValidationDialog: defineAsyncComponent(
      () => import("../components/ProofValidationDialog.vue"),
    ),
  },
  props: {
    proof: {
      type: Object,
      default: null,
    },
    count: {
      type: Number,
      default: 0,
    },
  },
  emits: ["validated"],
  data() {
    return {
      validationDialog: false,
    };
  },
  methods: {
    openDialog() {
      this.validationDialog = true;
    },
    onValidated(remainingCount) {
      this.$emit("validated", remainingCount);
    },
  },
};
</script>
