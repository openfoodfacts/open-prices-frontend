<template>
  <v-alert
    type="error"
    variant="tonal"
    border="start"
    icon="mdi-alert-circle-outline"
    role="alert"
    data-name="error-banner"
    class="my-2"
  >
    <div
      class="d-flex flex-column flex-sm-row align-start align-sm-center justify-space-between ga-4"
    >
      <div>
        <div class="text-subtitle-2 font-weight-bold">
          {{ resolvedTitle }}
        </div>
        <div class="text-body-2">
          {{ resolvedMessage }}
        </div>
      </div>
      <v-btn
        v-if="showRetry"
        color="error"
        variant="outlined"
        size="small"
        prepend-icon="mdi-refresh"
        class="bg-surface flex-shrink-0"
        :loading="loading"
        data-name="error-banner-retry"
        @click="$emit('retry')"
      >
        {{ $t("Common.Retry") }}
      </v-btn>
    </div>
  </v-alert>
</template>

<script>
import error_utils from "../utils/error.js";

export default {
  props: {
    error: {
      type: [Error, Object, String],
      default: null,
    },
    title: {
      type: String,
      default: "",
    },
    message: {
      type: String,
      default: "",
    },
    showRetry: {
      type: Boolean,
      default: true,
    },
    loading: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["retry"],
  computed: {
    resolvedTitle() {
      return this.title || this.$t("Common.ApiError.LoadFailedTitle");
    },
    resolvedMessage() {
      if (this.message) {
        return this.message;
      }
      if (this.error) {
        return error_utils.getApiErrorMessage(this.error);
      }
      return this.$t("Common.ApiError.Network");
    },
  },
};
</script>
