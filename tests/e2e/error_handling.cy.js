const LOCATION = {
  id: 1,
  type: "OSM",
  osm_id: 652825274,
  osm_type: "NODE",
  osm_name: "Monoprix",
  osm_address_city: "Grenoble",
  osm_address_country: "France",
  osm_address_country_code: "FR",
};

const SAMPLE_PRICE = {
  id: 42,
  product_code: "3017620422003",
  product: {
    code: "3017620422003",
    product_name: "Nutella",
    brands: "Ferrero",
  },
  price: 3.99,
  currency: "EUR",
  date: "2026-01-15",
  location_id: LOCATION.id,
  location: LOCATION,
  owner: "test",
  created: "2026-01-15T10:00:00Z",
};

function visitWithUser(url, extraOnBeforeLoad) {
  cy.visit(url, {
    onBeforeLoad(window) {
      window.localStorage.setItem(
        "app",
        JSON.stringify({
          user: {
            username: "test",
            token: "expired-token",
            last_currency_used: "EUR",
            favorite_locations: [],
            recent_locations: [LOCATION],
          },
        }),
      );
      if (extraOnBeforeLoad) {
        extraOnBeforeLoad(window);
      }
    },
  });
}

describe("Centralized API error handling", () => {
  it("shows an inline ErrorBanner on network failure and recovers on Retry", () => {
    let shouldFail = true;
    cy.intercept("GET", "**/api/v1/prices*", (req) => {
      if (shouldFail) {
        req.destroy();
      } else {
        req.reply({
          statusCode: 200,
          body: {
            items: [SAMPLE_PRICE],
            total: 1,
            page: 1,
            size: 10,
            pages: 1,
          },
        });
      }
    }).as("getPrices");

    cy.visit("/prices");
    cy.wait("@getPrices");

    cy.get('[data-name="error-banner"]')
      .should("be.visible")
      .and(
        "contain",
        "The Open Prices server could not be reached. Please try again.",
      );

    cy.then(() => {
      shouldFail = false;
    });
    cy.get('[data-name="error-banner-retry"]').click();
    cy.wait("@getPrices");

    cy.get('[data-name="error-banner"]').should("not.exist");
    cy.contains("Nutella").should("be.visible");
  });

  it("renders a localized message instead of raw JSON for HTTP 422 responses", () => {
    cy.intercept("GET", "**/api/v1/prices*", {
      statusCode: 422,
      body: {
        detail: [
          {
            loc: ["query", "page"],
            msg: "value is not a valid integer",
            type: "type_error.integer",
          },
        ],
      },
    }).as("getPrices422");

    cy.visit("/prices");
    cy.wait("@getPrices422");

    cy.get('[data-name="error-banner"]')
      .should("be.visible")
      .and(
        "contain",
        "Some of the submitted information is invalid. Please check your input and try again.",
      )
      .and("not.contain", "type_error.integer")
      .and("not.contain", '"detail"');
  });

  it("renders a localized message instead of raw JSON for HTTP 500 responses", () => {
    cy.intercept("GET", "**/api/v1/prices*", {
      statusCode: 500,
      body: { detail: { internal_code: "DB_TIMEOUT" } },
    }).as("getPrices500");

    cy.visit("/prices");
    cy.wait("@getPrices500");

    cy.get('[data-name="error-banner"]')
      .should("be.visible")
      .and(
        "contain",
        "Something went wrong on the Open Prices server. Please try again later.",
      )
      .and("not.contain", "DB_TIMEOUT");
  });

  it("handles HTTP 401 on authenticated requests by signing out, showing toast, and redirecting to sign-in", () => {
    cy.intercept("GET", "**/api/v1/**", {
      body: { items: [], total: 0, page: 1, size: 10, pages: 0 },
    });
    cy.intercept("POST", "**/api/v1/proofs/upload?*", {
      statusCode: 401,
      body: { detail: "Invalid or expired token" },
    }).as("proofUpload401");

    cy.on("window:alert", cy.stub().as("alert"));
    visitWithUser("/proofs/add/receipt");

    cy.get('input[type="file"]')
      .eq(1)
      .selectFile(
        {
          contents: Cypress.Buffer.from("original file"),
          fileName: "receipt.heic",
          mimeType: "image/heic",
        },
        { force: true },
      );
    cy.contains("button", "Find the shop location").click();
    cy.contains(".v-dialog .v-tab", "Recent").click();
    cy.contains(".v-dialog .v-tabs-window .v-card", LOCATION.osm_name).click();
    cy.contains("button", /^Upload$/).click();

    cy.wait("@proofUpload401");
    cy.get("@alert").should("not.have.been.called");
    cy.url().should("include", "/sign-in");
    cy.url().should("include", "next=");
    cy.get('[data-name="global-toast-snackbar"] .v-snackbar__wrapper')
      .should("be.visible")
      .and("contain", "Session expired. Sign in to submit new prices.");
    cy.window().then((win) => {
      const appState = JSON.parse(win.localStorage.getItem("app") || "{}");
      expect(appState.user?.token).to.equal(null);
      expect(appState.user?.username).to.equal(null);
    });
  });

  it("shows an inline camera permission fallback in BarcodeScannerDialog with manual entry button", () => {
    cy.intercept("GET", "**/api/v1/**", {
      body: { items: [], total: 0, page: 1, size: 10, pages: 0 },
    });

    visitWithUser("/prices/add/single", (win) => {
      const permissionError = new win.DOMException(
        "Permission denied",
        "NotAllowedError",
      );
      if (!win.navigator.mediaDevices) {
        Object.defineProperty(win.navigator, "mediaDevices", {
          value: {},
          configurable: true,
        });
      }
      win.navigator.mediaDevices.getUserMedia = () =>
        Promise.reject(permissionError);
      win.navigator.mediaDevices.enumerateDevices = () => Promise.resolve([]);
    });

    cy.get("button:has(.mdi-barcode-scan)").first().click();
    cy.get('[data-name="barcode-scanner-error"]')
      .should("be.visible")
      .and("contain", "Camera access was denied");
    cy.get('[data-name="barcode-manual-fallback-btn"]')
      .should("be.visible")
      .click();
    cy.get(".v-dialog input").should("be.visible");
  });
});
