<template>
  <v-snackbar
    v-if="currentToast"
    :key="currentToast.id"
    :modelValue="true"
    location="bottom right"
    :color="currentToast.color"
    :timeout="currentToast.timeout"
    role="status"
    aria-live="polite"
    data-name="global-toast-snackbar"
    @update:modelValue="onModelValueUpdate"
  >
    <span>{{ toastText }}</span>
    <template #actions>
      <v-btn
        v-if="currentToast.action"
        variant="text"
        size="small"
        color="amber-lighten-2"
        @click="onActionClick"
      >
        {{ actionLabel }}
      </v-btn>
      <v-btn
        icon="mdi-close"
        variant="text"
        size="small"
        :aria-label="$t('Common.Close')"
        @click="dismiss"
      />
    </template>
  </v-snackbar>
</template>

<script>
import { mapStores } from "pinia";
import { useAppStore } from "../store";

export default {
  computed: {
    ...mapStores(useAppStore),
    currentToast() {
      return this.appStore.toasts[0] || null;
    },
    toastText() {
      if (!this.currentToast) return "";
      return this.currentToast.messageKey
        ? this.$t(this.currentToast.messageKey)
        : this.currentToast.message;
    },
    actionLabel() {
      if (!this.currentToast?.action) return "";
      return this.currentToast.action.labelKey
        ? this.$t(this.currentToast.action.labelKey)
        : this.currentToast.action.label;
    },
  },
  methods: {
    dismiss() {
      if (this.currentToast) {
        this.appStore.dismissToast(this.currentToast.id);
      }
    },
    onModelValueUpdate(visible) {
      if (!visible) {
        this.dismiss();
      }
    },
    onActionClick() {
      const action = this.currentToast?.action;
      this.dismiss();
      if (!action) return;
      if (action.to) {
        this.$router.push(action.to);
      } else if (typeof action.onClick === "function") {
        action.onClick();
      }
    },
  },
};
</script>
