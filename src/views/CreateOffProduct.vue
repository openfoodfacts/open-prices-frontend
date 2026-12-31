<template>
  <v-row>
    <v-col cols="12">
      <v-stepper v-model="step" hide-actions editable>
        <v-stepper-header>
          <v-stepper-item
            :title="stepItemList[0].title"
            :value="stepItemList[0].value"
            :complete="step > 1"
          />
          <v-divider />
          <v-stepper-item
            :title="stepItemList[1].title"
            :value="stepItemList[1].value"
            :complete="step > 2"
            :disabled="step < 2"
          />
          <v-divider />
          <v-stepper-item
            :title="stepItemList[2].title"
            :value="stepItemList[2].value"
            :complete="step > 3"
            :disabled="step < 3"
          />
        </v-stepper-header>
      </v-stepper>
    </v-col>
  </v-row>

  <v-row v-if="step === 1">
    <v-col cols="12">
      <v-form @submit.prevent="onProductCodeSelected">
        <v-card
          :title="$t('Common.BarcodeType')"
          prepend-icon="mdi-tag-plus-outline"
          height="100%"
        >
          <v-divider />
          <v-card-text>
            <v-text-field
              v-model="productForm.product_code"
              :label="$t('AddPriceSingle.ProductInfo.ProductBarcode')"
              type="text"
              inputmode="numeric"
              hide-details="auto"
              @update:modelValue="
                (newValue) => (productForm.product_code = numericOnly(newValue))
              "
            >
              <template #append-inner>
                <v-btn
                  color="primary"
                  icon="mdi-plus"
                  :disabled="!productForm.product_code"
                  @click="onProductCodeSelected"
                />
              </template>
            </v-text-field>
          </v-card-text>
        </v-card>
      </v-form>
    </v-col>
    <v-col cols="12">
      <v-card
        :title="$t('CreateOffProduct.SelectUnknownProductGuide')"
        prepend-icon="mdi-tag-plus-outline"
        height="100%"
      >
        <v-divider />
        <v-card-text>
          <v-row>
            <v-col class="pt-0 pb-0">
              <CountTextChip kind="price" :count="priceTotal" />
              <FilterMenu
                kind="productCreate"
                :currentFilterList="currentFilterList"
                @update:currentFilterList="updateFilterList($event)"
              />
              <CountryFilter
                :currentCountry="countryFilter"
                @update:currentCountry="updateCountryFilter($event)"
              />
              <OrderMenu
                kind="productCreate"
                :currentOrder="currentOrder"
                @update:currentOrder="updateOrder($event)"
              />
            </v-col>
          </v-row>
          <v-row :dense="$vuetify.display.xs">
            <v-col
              v-for="missingProduct in missingProductsWithPrices"
              :key="missingProduct.product.code"
              cols="12"
              sm="6"
            >
              <ProductCard
                :product="missingProduct.product"
                :productNameFallback="missingProduct.name"
                elevation="1"
                height="100%"
                readonly
                @click="missingProductClicked(missingProduct.product)"
              />
            </v-col>
          </v-row>
          <v-row v-if="loading">
            <v-col align="center">
              <v-progress-circular indeterminate :size="30" />
            </v-col>
          </v-row>
        </v-card-text>
      </v-card>
    </v-col>
  </v-row>

  <v-row v-if="step === 2">
    <v-col cols="12" md="6">
      <v-form @submit.prevent="createProduct">
        <v-card
          class="mb-4"
          :title="$t('AddPriceSingle.ProductInfo.Title')"
          prepend-icon="mdi-database-plus-outline"
          height="100%"
        >
          <v-divider />
          <v-card-text>
            <v-alert
              v-if="productExists"
              type="warning"
              variant="outlined"
              density="compact"
            >
              {{ $t("CreateOffProduct.ProductAlreadyExists") }}
            </v-alert>
            <div class="text-body-2">
              {{ $t("Common.Barcode") }}
            </div>
            <v-text-field
              v-model="productForm.product_code"
              disabled
              density="compact"
              variant="outlined"
              type="text"
              inputmode="decimal"
            />
            <div class="text-body-2">
              {{ $t("CreateOffProduct.Flavor") }}
            </div>
            <v-select
              v-model="productForm.flavor"
              :items="flavorList"
              :item-title="(item) => item.value"
              :item-value="(item) => item.key"
              :disabled="productExists"
              density="compact"
              variant="outlined"
              :rules="[fieldRequired]"
              required
            />
            <!-- don't overwrite the main language of existing products -->
            <div v-if="!productExists">
              <div class="text-body-2">
                {{ $t("CreateOffProduct.ProductLanguage") }}
              </div>
              <v-autocomplete
                v-model="productForm.product_language"
                :items="productLanguageList"
                item-title="name"
                item-value="language_code_2"
                density="compact"
                variant="outlined"
                :rules="[fieldRequired]"
                required
              />
            </div>

            <div class="text-body-2">
              {{ $t("Common.ProductName") }}
            </div>
            <v-text-field
              v-model="productForm.product_name"
              density="compact"
              variant="outlined"
              type="text"
            />
            <div class="text-body-2">
              {{ $t("Common.Brands") }}
            </div>
            <v-combobox
              v-model="productForm.brands"
              density="compact"
              :items="[]"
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
            <div class="text-body-2">
              {{ $t("Common.Quantity") }}
            </div>
            <v-text-field
              v-model="productForm.quantity"
              density="compact"
              variant="outlined"
              type="text"
            />
            <div v-if="!productExists">
              <div class="text-body-2">
                {{ $t("CreateOffProduct.CountriesWhereSold") }}
              </div>
              <v-autocomplete
                v-model="productForm.countries"
                density="compact"
                :items="countryTags"
                item-title="name"
                item-value="country_code_2"
                variant="outlined"
                chips
                clearable
                closable-chips
                multiple
              />
              <div class="text-body-2">
                {{ $t("CreateOffProduct.StoresWhereSold") }}
              </div>
              <v-combobox
                v-model="productForm.stores"
                density="compact"
                :items="[]"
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
            </div>
            <div class="text-body-2">
              {{ $t("Common.Categories") }}
            </div>
            <v-alert
              v-if="categorySuggestionsError"
              class="mb-2"
              density="compact"
              type="error"
              variant="tonal"
            >
              {{ $t("CreateOffProduct.CategorySuggestionsError") }}
            </v-alert>
            <v-alert
              v-if="
                !categorySuggestionsLoading &&
                !categorySuggestionsError &&
                !categorySuggestions.length
              "
              class="mb-2"
              data-name="category-suggestions-empty"
              density="compact"
              type="info"
              variant="tonal"
            >
              {{ $t("CreateOffProduct.NoCategorySuggestions") }}
            </v-alert>
            <v-combobox
              v-model="productForm.categories"
              data-name="category-suggestions"
              :items="categorySuggestions"
              :loading="categorySuggestionsLoading"
              density="compact"
              variant="outlined"
              chips
              clearable
              closable-chips
              multiple
            >
              <template #no-data>
                <v-list-item>
                  {{ $t("CreateOffProduct.NoCategorySuggestions") }}
                </v-list-item>
              </template>
              <template #chip="{ props, item }">
                <v-chip v-bind="props">
                  <strong>{{ item.raw }}</strong>
                </v-chip>
              </template>
            </v-combobox>

            <div v-if="!productExists">
              <div class="text-body-2">
                {{ $t("Common.Image") }}
              </div>
              <v-img
                v-if="drawnImageSrc"
                :src="drawnImageSrc"
                max-height="200px"
              />
              <v-alert
                v-else
                class="mb-2"
                color="primary"
                variant="outlined"
                density="compact"
                icon="mdi-information"
              >
                {{ $t("CreateOffProduct.UseCropModeToAddImage") }}
              </v-alert>
            </div>
          </v-card-text>
          <v-divider />
          <v-card-actions>
            <v-row>
              <v-col>
                <v-btn
                  class="float-right"
                  color="primary"
                  variant="flat"
                  type="submit"
                  :loading="loading"
                  :disabled="
                    !productForm.flavor ||
                    (!productExists && !productForm.product_language)
                  "
                >
                  {{ $t("CreateOffProduct.CreateProduct") }}
                </v-btn>
              </v-col>
            </v-row>
          </v-card-actions>
        </v-card>
      </v-form>
    </v-col>
    <v-col v-if="priceList.length" cols="12" md="6">
      <v-card
        class="mb-4"
        :title="
          $t('CreateOffProduct.ProofNumberOfOutProofs', {
            numberOfOutProofs: shownProofIndex + 1,
            totalNumberOfProofs: priceList.length,
          })
        "
        prepend-icon="mdi-image"
        height="100%"
      >
        <v-divider />
        <v-card-text>
          <VueZoomable
            v-if="proofImageSrc"
            v-model:zoom="zoomLevel"
            v-model:pan="panLevel"
            :maxZoom="10"
            :panEnabled="!imageEditMode"
            selector="#content"
          >
            <div id="content" style="width: 100%">
              <ContributionAssistantDrawCanvas
                ref="ContributionAssistantDrawCanvas"
                :imageSrc="proofImageSrc"
                :boundingBoxesFromServer="boundingBoxesFromServer"
                :preventDrawing="!imageEditMode"
                @extractedLabels="onProductImageDraw($event)"
              />
            </div>
          </VueZoomable>
        </v-card-text>
        <v-divider />
        <v-card-actions>
          <v-row>
            <v-col cols="6">
              <v-btn
                color="primary"
                variant="flat"
                type="submit"
                :disabled="shownProofIndex === 0"
                block
                @click="previousProof()"
              >
                {{ $t("CreateOffProduct.PreviousProof") }}
              </v-btn>
            </v-col>
            <v-col cols="6">
              <v-btn
                color="primary"
                variant="flat"
                type="submit"
                :disabled="shownProofIndex === priceList.length - 1"
                block
                @click="nextProof()"
              >
                {{ $t("CreateOffProduct.NextProof") }}
              </v-btn>
            </v-col>
            <v-col cols="12" class="d-flex justify-center">
              <v-switch
                v-model="imageEditMode"
                density="compact"
                color="success"
                :label="$t('CreateOffProduct.EnableCropMode')"
                :true-value="true"
                hide-details="auto"
              />
            </v-col>
          </v-row>
        </v-card-actions>
      </v-card>
    </v-col>
  </v-row>

  <v-row v-if="step === 3">
    <v-col cols="12" md="12">
      <v-card
        class="mb-4"
        :title="$t('Common.Done')"
        prepend-icon="mdi-check-circle-outline"
        height="100%"
      >
        <v-divider />
        <v-card-text>
          <div v-if="loading">
            <v-progress-circular
              class="mr-2"
              color="primary"
              size="small"
              indeterminate
            />
            <span>{{ $t("CreateOffProduct.SyncingProduct") }}</span>
          </div>
          <v-row v-if="!loading">
            <v-col cols="12" sm="6" lg="4">
              <ProductCard :product="product" />
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions>
          <v-row>
            <v-col>
              <v-btn color="primary" variant="flat" @click="reloadPage">
                {{ $t("CreateOffProduct.CreateNewProduct") }}
              </v-btn>
            </v-col>
          </v-row>
        </v-card-actions>
      </v-card>
    </v-col>
  </v-row>
</template>

<script>
import { defineAsyncComponent } from "vue";
import { mapStores } from "pinia";
import { useAppStore } from "../store";
import openPricesApi from "../services/openPricesApi";
import constants from "../constants";
import proof_utils from "../utils/proof.js";
import price_utils from "../utils/price.js";
import utils from "../utils";
import data_utils from "../utils/data.js";
import error_utils from "../utils/error.js";
import geo_utils from "../utils/geo.js";
import "vue-zoomable/dist/style.css";

// a page of prices can contain several prices of a same product
const MISSING_PRODUCT_DISPLAY_MAX = 10;

export default {
  components: {
    ContributionAssistantDrawCanvas: defineAsyncComponent(
      () => import("../components/ContributionAssistantDrawCanvas.vue"),
    ),
    CountTextChip: defineAsyncComponent(
      () => import("../components/CountTextChip.vue"),
    ),
    ProductCard: defineAsyncComponent(
      () => import("../components/ProductCard.vue"),
    ),
    VueZoomable: defineAsyncComponent(() => import("vue-zoomable")),
    FilterMenu: defineAsyncComponent(
      () => import("../components/FilterMenu.vue"),
    ),
    OrderMenu: defineAsyncComponent(
      () => import("../components/OrderMenu.vue"),
    ),
    CountryFilter: defineAsyncComponent(
      () => import("../components/CountryFilter.vue"),
    ),
  },
  data() {
    return {
      step: 1,
      // product missing list
      missingProductsWithPrices: [], // list of { product, name }
      priceTotal: 0,
      // product missing form
      product: null,
      productForm: {},
      flavorList: constants.PRODUCT_SOURCE_LIST,
      languageList: [], // list of product languages for autocomplete  // see mounted
      countryTags: [], // list of country tags for autocomplete  // see mounted
      priceList: [],
      shownProofIndex: 0,
      shownProof: null,
      boundingBoxesFromServer: null,
      proofImageSrc: null,
      challengeCategories: [],
      taxonomyCategorySuggestions: [],
      categorySuggestionsLoading: false,
      categorySuggestionsError: false,
      categorySuggestionRequestId: 0,
      drawnImageSrc: null,
      imageEditMode: false,
      productExists: false,
      productCountryCode: null, // proof location country, see getProductPrices
      zoomLevel: 1,
      loading: false,
      panLevel: { x: 0, y: 0 },
    };
  },
  computed: {
    ...mapStores(useAppStore),
    categorySuggestions() {
      return Array.from(
        new Set([
          ...this.challengeCategories,
          ...this.taxonomyCategorySuggestions,
        ]),
      );
    },
    currentOrder() {
      // ignore unknown orders (e.g. the former "-proof_count")
      const orderKeys = constants.PRODUCT_CREATE_ORDER_LIST.map((o) => o.key);
      const order = this.$route.query[constants.ORDER_PARAM];
      return orderKeys.includes(order) ? order : orderKeys[0]; // -created
    },
    currentFilterList() {
      return utils.toArray(this.$route.query[constants.FILTER_PARAM]);
    },
    productLanguageList() {
      // the proof location country languages first, then all the others
      const countryLanguageList = geo_utils
        .getCountryLanguageListFromCode(this.productCountryCode)
        .map((code) =>
          this.languageList.find(
            (language) => language.language_code_2 === code,
          ),
        )
        .filter(Boolean);
      if (!countryLanguageList.length) return this.languageList;
      const country = this.countryTags.find(
        (country) =>
          country.country_code_2 === this.productCountryCode.toUpperCase(),
      );
      return [
        // subheader title: see item-title
        {
          type: "subheader",
          name: country ? country.name : this.productCountryCode,
        },
        ...countryLanguageList,
        { type: "subheader", name: this.$t("CreateOffProduct.OtherLanguages") },
        ...this.languageList.filter(
          (language) => !countryLanguageList.includes(language),
        ),
      ];
    },
    stepItemList() {
      return [
        {
          title: this.$t("CreateOffProduct.SelectUnknownProduct"),
          value: 1,
        },
        {
          title: this.$t("AddPriceSingle.ProductInfo.Title"),
          value: 2,
        },
        {
          title: this.$t("Common.Done"),
          value: 3,
        },
      ];
    },
    countryFilter() {
      return geo_utils.getCountryFilter(this.$route.query);
    },
    getPricesParams() {
      let defaultParams = {
        product__source__isnull: true,
        product_id__isnull: false,
        proof__type: constants.PROOF_TYPE_PRICE_TAG,
        order_by: this.currentOrder,
      };
      if (this.currentFilterList.includes("price__owner")) {
        defaultParams["owner"] = this.appStore.user.username;
      }
      if (this.countryFilter) {
        defaultParams["location__osm_address_country_code"] =
          this.countryFilter;
      }
      return defaultParams;
    },
  },
  watch: {
    "productForm.flavor"() {
      this.getCategorySuggestions(this.productForm.flavor);
    },
    $route(newRoute, oldRoute) {
      // only called when query changes to avoid having an API call when the path changes
      if (
        oldRoute.path === newRoute.path &&
        JSON.stringify(oldRoute.query) !== JSON.stringify(newRoute.query)
      ) {
        if (this.step === 1) {
          this.getMissingProductsWithPrices();
        }
      }
    },
  },
  mounted() {
    if (this.$route.query.product_code) {
      this.productForm.product_code = this.$route.query.product_code;
      this.onProductCodeSelected();
    }
    if (this.$route.query.flavor) {
      this.productForm.flavor = this.$route.query.flavor;
    }
    this.getMissingProductsWithPrices();
    this.setCountryTags();
    this.setLanguageTags();
    this.getChallenges();
  },
  methods: {
    numericOnly(value) {
      return utils.numericOnly(value);
    },
    fieldRequired(v) {
      return !!v || this.$t("Common.FieldIsRequired");
    },
    getMissingProductsWithPrices() {
      this.missingProductsWithPrices = [];
      this.loading = true;
      // prices API: filters (price tag proofs, owner, country) & product names
      return openPricesApi
        .getPrices(this.getPricesParams)
        .then((data) => {
          // product_code -> { product, name }
          const productMap = new Map();
          data.items.forEach((price) => {
            if (!price.product) return;
            const name = price.product_name?.trim() || null;
            const item = productMap.get(price.product.code);
            if (!item) {
              productMap.set(price.product.code, {
                product: price.product,
                name,
              });
            } else if (!item.name) {
              item.name = name;
            }
          });
          this.missingProductsWithPrices = Array.from(
            productMap.values(),
          ).slice(0, MISSING_PRODUCT_DISPLAY_MAX);
          this.priceTotal = data.total;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    missingProductClicked(product) {
      this.productForm.product_code = product.code;
      this.$router.push({
        query: { product_code: this.productForm.product_code },
      });
      this.onProductCodeSelected();
    },
    onProductCodeSelected() {
      // move to step 2
      this.step = 2;
      // init
      this.productForm.flavor = null;
      this.drawnImageSrc = null;
      // check if product already exists
      // load product prices
      this.getProduct((product) => {
        if (product.source) {
          this.productExists = true;
        } else {
          this.productExists = false;
        }
        this.getProductPrices(product);
      });
    },
    fetchProduct() {
      return openPricesApi
        .getProductByCode(this.productForm.product_code)
        .catch((error) => {
          if (error.status === 404)
            return { code: this.productForm.product_code, price_count: 0 }; // product not in Open Prices (yet)
          throw error;
        });
    },
    getProduct(callback) {
      return this.fetchProduct().then((product) => {
        this.product = product;
        if (callback) callback(product);
      });
    },
    getCreatedProduct() {
      // wait for the product to be synced from OFF (via Redis), to show its data & links
      return utils
        .pollUntil({
          fetch: () => this.fetchProduct(),
          isDone: (product) => !!product.source,
          maxTries: 8,
          interval: 2000,
        })
        .then(({ data }) => {
          // request failed: keep the product loaded at step 2 (same barcode)
          const product = data || this.product;
          // still not synced: use the selected flavor, so that the links point to the right project
          this.product = product.source
            ? product
            : { ...product, source: this.productForm.flavor };
        });
    },
    getProductPrices(product) {
      return openPricesApi
        .getPrices({
          product_code: this.productForm.product_code,
          order_by: constants.PRICE_ORDER_LIST[1].key,
        })
        .then((data) => {
          this.priceList = data.items;
          if (this.priceList.length) {
            const stores = Array.from(
              new Set(this.priceList.map((price) => price.location.osm_name)),
            );
            const countries = Array.from(
              new Set(
                this.priceList
                  .map((price) =>
                    price.location.osm_address_country_code?.toUpperCase(),
                  )
                  .filter(Boolean),
              ),
            );
            const lastPrice = this.priceList[0];
            const namedPrice = price_utils.findPriceWithProductName(
              this.priceList,
            );
            this.productCountryCode =
              lastPrice.location.osm_address_country_code;
            this.productForm = {
              ...this.productForm,
              product_name: namedPrice
                ? utils.toTitleCase(namedPrice.product_name.trim())
                : null,
              stores: stores,
              countries: countries,
              // the proof location is the only signal: the product can be
              // created by any user, from any location
              product_language: geo_utils.getCountryLanguageFromCode(
                this.productCountryCode,
              ),
              quantity: "",
              brands: [],
              categories: [],
            };
            this.setShownProof();
          } else {
            this.productCountryCode = null;
            this.productForm = {
              ...this.productForm,
              product_name: null,
              stores: [],
              product_language: "en",
              countries: [],
              quantity: "",
              brands: [],
              categories: [],
            };
          }
          if (this.productExists) {
            this.productForm.flavor = product.source;
            this.productForm.product_name = product.product_name;
            // missing quantity: "" (not sent), instead of null + null = 0
            this.productForm.quantity = product.product_quantity
              ? `${product.product_quantity}${product.product_quantity_unit || ""}`
              : "";
            this.productForm.categories = product.categories_tags;
            this.productForm.brands = product.brands_tags;
            this.productForm.stores = null;
            this.productForm.countries = null;
          }
        });
    },
    setCountryTags() {
      data_utils
        .getLocaleCountryTags(this.appStore.getUserLanguage)
        .then((module) => {
          this.countryTags = module.default.sort((a, b) =>
            a.name.localeCompare(b.name),
          );
        });
    },
    setLanguageTags() {
      data_utils
        .getLocaleLanguageTags(this.appStore.getUserLanguage)
        .then((module) => {
          this.languageList = module.default.sort((a, b) =>
            a.name.localeCompare(b.name),
          );
        });
    },
    getChallenges() {
      return openPricesApi
        .getChallenges({ order_by: "-created" })
        .then((data) => {
          this.challengeCategories = Array.from(
            new Set(
              data.items.flatMap((challenge) => challenge.categories || []),
            ),
          );
        });
    },
    getCategorySuggestions(flavor) {
      const requestId = ++this.categorySuggestionRequestId;
      this.taxonomyCategorySuggestions = [];
      this.categorySuggestionsError = false;

      if (!flavor) {
        this.categorySuggestionsLoading = false;
        return Promise.resolve();
      }

      this.categorySuggestionsLoading = true;
      return data_utils
        .getLocaleCategoryTags(this.appStore.getUserLanguage)
        .then((module) => {
          if (requestId !== this.categorySuggestionRequestId) return;
          const categories = Array.isArray(module.default)
            ? module.default
            : [];
          this.taxonomyCategorySuggestions = categories
            .filter((category) => category.source === flavor)
            .map((category) => category.name);
        })
        .catch((error) => {
          if (requestId !== this.categorySuggestionRequestId) return;
          console.error(error);
          this.taxonomyCategorySuggestions = [];
          this.categorySuggestionsError = true;
        })
        .finally(() => {
          if (requestId === this.categorySuggestionRequestId) {
            this.categorySuggestionsLoading = false;
          }
        });
    },
    createProduct() {
      // stay on the form (step 2) until the product is updated
      this.loading = true;
      // create product
      // only the product fields (the off-update endpoint refuses other keys)
      const productFields = {
        product_name: this.productForm.product_name,
        brands: this.productForm.brands,
        quantity: this.productForm.quantity,
        categories: this.productForm.categories,
        stores: this.productForm.stores,
        countries: (this.productForm.countries || []).map((c) =>
          c.toLowerCase(),
        ),
      };
      // main language: for new products only
      if (!this.productExists) {
        productFields.lang = this.productForm.product_language;
      }
      // lists are joined with ","; empty fields are not sent (so not cleared in OFF)
      const update_params = Object.fromEntries(
        Object.entries(productFields)
          .map(([key, value]) => [
            key,
            Array.isArray(value) ? value.join(",") : value,
          ])
          .filter(
            ([, value]) =>
              value !== null && value !== undefined && value !== "",
          ),
      );
      let inputData = {
        flavor: this.productForm.flavor,
        product_language_code: this.productForm.product_language,
        update_params,
      };
      openPricesApi
        .updateOffProduct(this.productForm.product_code, inputData)
        .then(
          () =>
            this.uploadProductImage().then(() => {
              this.step = 3;
              return this.getCreatedProduct();
            }),
          (error) => error_utils.alertApiError(error),
        )
        .finally(() => {
          this.loading = false;
        });
    },
    uploadProductImage() {
      if (!this.drawnImageSrc) return Promise.resolve();
      const inputData = {
        image_data_base64: this.drawnImageSrc.split(";base64,")[1],
        flavor: this.productForm.flavor,
        product_language_code: this.productForm.product_language,
      };
      return openPricesApi
        .updateOffProductImage(this.productForm.product_code, inputData)
        .catch((error) => {
          // the product is already updated: still go to the last step
          error_utils.alertApiError(error);
        });
    },
    loadPriceTags(priceId) {
      openPricesApi.getPriceTags({ price_id: priceId }).then((data) => {
        const priceTags = data.items;
        if (priceTags.length) {
          this.boundingBoxesFromServer = [
            {
              boundingBox: priceTags[0].bounding_box,
              id: priceTags[0].id,
              status: priceTags[0].status,
            },
          ];
        }
      });
    },
    onProductImageDraw(extractedLabels) {
      if (!extractedLabels.length) {
        return;
      }
      const latestDrawnLabel = extractedLabels[extractedLabels.length - 1];
      if (latestDrawnLabel.id === null) {
        // No id means the label box was just drawn
        this.drawnImageSrc =
          extractedLabels[extractedLabels.length - 1].imageSrc;
        // Remove the box straight away, we don't want it to show as a price tag on the picture
        this.$refs.ContributionAssistantDrawCanvas.removeBoundingBox(
          extractedLabels.length - 1,
        );
      }
    },
    setShownProof() {
      this.shownProof = this.priceList[this.shownProofIndex].proof;
      this.boundingBoxesFromServer = [];
      this.proofImageSrc = proof_utils.getImageFullUrl(
        this.shownProof.file_path,
      );
      this.zoomLevel = 1;
      this.panLevel = { x: 0, y: 0 };
      this.loadPriceTags(this.priceList[this.shownProofIndex].id);
    },
    previousProof() {
      this.shownProofIndex = Math.max(this.shownProofIndex - 1, 0);
      this.setShownProof();
    },
    nextProof() {
      this.shownProofIndex = Math.min(
        this.shownProofIndex + 1,
        this.priceList.length - 1,
      );
      this.setShownProof();
    },
    reloadPage() {
      window.location = window.location.pathname;
    },
    updateFilterList(newFilterList) {
      this.$router.push({
        query: {
          ...this.$route.query,
          [constants.FILTER_PARAM]: newFilterList,
        },
      });
      // this.getMissingProductsWithPrices() will be called in watch $route
    },
    updateCountryFilter(countryCode) {
      this.$router.push({
        query: geo_utils.buildCountryFilterQuery(
          this.$route.query,
          countryCode,
        ),
      });
      // this.getMissingProductsWithPrices() will be called in watch $route
    },
    updateOrder(orderKey) {
      if (this.currentOrder !== orderKey) {
        this.$router.push({
          query: {
            ...this.$route.query,
            [constants.ORDER_PARAM]: orderKey,
          },
        });
        // this.getMissingProductsWithPrices() will be called in watch $route
      }
    },
  },
};
</script>
