<template>
  <v-card
    class="d-flex flex-column"
    :title="$t('Challenge.QuantityValidation.Title')"
  >
    <v-card-text class="flex-grow-1">
      {{ $t("Challenge.QuantityValidation.Description") }}
    </v-card-text>
    <v-divider />
    <v-card-actions>
      <v-btn
        color="primary"
        variant="flat"
        block
        append-icon="mdi-open-in-new"
        :href="quantityValidationUrl"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ $t("Challenge.QuantityValidation.Action") }}
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script>
import constants from "../constants";

export default {
  computed: {
    quantityValidationUrl() {
      const params = new URLSearchParams({
        type: "product_weight",
        sorted: "false",
      });
      return `${constants.OFF_HUNGER_GAMES_URL}/questions?${params.toString()}`;
    },
  },
};
</script>
