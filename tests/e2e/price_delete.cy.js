const LOGGED_IN_APP_STATE = JSON.stringify({
  user: {
    username: "user1",
    token: "fake-token",
    is_moderator: false,
    language: "en",
  },
});

function visitAsUser(url) {
  cy.visit(url, {
    onBeforeLoad(win) {
      win.localStorage.setItem("app", LOGGED_IN_APP_STATE);
    },
  });
}

describe("Price deletion", () => {
  it("removes the deleted price card and its grid column on the prices list", () => {
    let deleted = false;
    cy.fixture("prices.json").then((pricesFixture) => {
      cy.intercept("GET", "**/api/v1/prices?*", (req) => {
        if (req.query.size === "1") {
          req.reply({
            body: {
              ...pricesFixture,
              items: pricesFixture.items.slice(0, 1),
              total: deleted ? 41 : 42,
            },
          });
          return;
        }
        req.reply({
          body: {
            ...pricesFixture,
            total: deleted ? 41 : 42,
          },
        });
      }).as("prices");
    });
    cy.intercept("DELETE", "**/api/v1/prices/759?*", (req) => {
      deleted = true;
      req.reply({
        statusCode: 204,
        body: "",
      });
    }).as("deletePrice");

    visitAsUser("/prices");
    cy.wait("@prices");
    cy.get('[data-name="price-card"]').should("have.length", 10);
    cy.get("#price_759")
      .parents(".v-row")
      .first()
      .children('[class*="v-col"]')
      .should("have.length", 10);

    cy.get("#price_759").find(".mdi-dots-vertical").closest("button").click();
    cy.contains(".v-list-item", "Delete").click({ scrollBehavior: false });
    cy.get(".v-dialog").contains("button", "Delete").click();

    cy.wait("@deletePrice");
    cy.wait("@prices");
    cy.get("#price_759").should("not.exist");
    cy.get('[data-name="price-card"]').should("have.length", 9);
    cy.get('[data-name="price-card"]')
      .first()
      .parents(".v-row")
      .first()
      .children('[class*="v-col"]')
      .should("have.length", 9)
      .each(($col) => {
        cy.wrap($col).find('[data-name="price-card"]').should("have.length", 1);
      });
    cy.contains("Price deleted!").should("be.visible");
    cy.contains(".v-chip", "41 prices").should("be.visible");
    cy.contains(".v-chip", "9 / 41").should("be.visible");
  });

  it("does not double-decrement when a GET already reflects the deletion before DELETE resolves", () => {
    cy.fixture("prices.json").then((pricesFixture) => {
      const extraItem = { ...pricesFixture.items[1], id: 99999 };
      cy.intercept("GET", "**/api/v1/prices?*", (req) => {
        if (req.query.size === "1") {
          req.reply({
            body: {
              ...pricesFixture,
              items: [pricesFixture.items[1]],
              total: 41,
            },
          });
          return;
        }
        if (req.query.page === "2") {
          req.reply({
            body: {
              ...pricesFixture,
              items: [extraItem],
              total: 41,
            },
          });
          return;
        }
        req.reply({
          body: {
            ...pricesFixture,
            total: 42,
          },
        });
      }).as("prices");
    });

    cy.intercept("DELETE", "**/api/v1/prices/759?*", {
      statusCode: 204,
      body: "",
    }).as("deletePrice");

    visitAsUser("/prices");
    cy.wait("@prices");
    cy.get('[data-name="price-card"]').should("have.length", 10);
    cy.contains(".v-chip", "10 / 42").should("be.visible");

    // Simulate a GET arriving with the post-deletion total (41) while #price_759
    // is still loaded and before DELETE publishes its ID.
    cy.scrollTo("bottom");
    cy.wait("@prices");
    cy.contains(".v-chip", "11 / 41").should("be.visible");

    cy.get("#price_759").find(".mdi-dots-vertical").closest("button").click();
    cy.contains(".v-list-item", "Delete").click({ scrollBehavior: false });
    cy.get(".v-dialog").contains("button", "Delete").click();

    cy.wait("@deletePrice");
    cy.wait("@prices");
    cy.get("#price_759").should("not.exist");
    cy.get('[data-name="price-card"]').should("have.length", 10);
    cy.contains(".v-chip", "41 prices").should("be.visible");
    cy.contains(".v-chip", "10 / 41").should("be.visible");
    cy.contains(".v-chip", "40 prices").should("not.exist");
  });

  it("clears the price card on the price detail page after deletion", () => {
    cy.fixture("prices.json").then((data) => {
      cy.intercept("GET", "**/api/v1/prices/759?*", {
        body: data.items[0],
      }).as("priceDetail");
    });
    cy.intercept("DELETE", "**/api/v1/prices/759?*", {
      statusCode: 204,
      body: "",
    }).as("deletePrice");

    visitAsUser("/prices/759");
    cy.wait("@priceDetail");
    cy.get("#price_759").should("exist");

    cy.get("#price_759").find(".mdi-dots-vertical").closest("button").click();
    cy.contains(".v-list-item", "Delete").click({ scrollBehavior: false });
    cy.get(".v-dialog").contains("button", "Delete").click();

    cy.wait("@deletePrice");
    cy.get("#price_759").should("not.exist");
    cy.contains("Price deleted!").should("be.visible");
    cy.contains("Price not found").should("be.visible");
  });

  it("applies zero total when the initial prices response is empty", () => {
    cy.intercept("GET", "**/api/v1/prices?*", {
      body: {
        items: [],
        total: 0,
        page: 1,
        size: 25,
        pages: 0,
      },
    }).as("emptyPrices");

    visitAsUser("/prices");
    cy.wait("@emptyPrices");
    cy.get('[data-name="price-card"]').should("have.length", 0);
    cy.contains(".v-chip", "0 prices").should("be.visible");
  });

  it("invalidates the displayed total when count reconciliation fails after deletion", () => {
    let failRefresh = false;
    cy.fixture("prices.json").then((pricesFixture) => {
      cy.intercept("GET", "**/api/v1/prices?*", (req) => {
        if (req.query.size === "1" && failRefresh) {
          req.reply({
            statusCode: 500,
            body: { detail: "Server error" },
          });
          return;
        }
        req.reply({
          body: {
            ...pricesFixture,
            items: [pricesFixture.items[0]],
            total: 1,
          },
        });
      }).as("prices");
    });
    cy.intercept("DELETE", "**/api/v1/prices/759?*", (req) => {
      failRefresh = true;
      req.reply({
        statusCode: 204,
        body: "",
      });
    }).as("deletePrice");

    visitAsUser("/prices");
    cy.wait("@prices");
    cy.contains(".v-chip", "1 / 1").should("be.visible");

    cy.get("#price_759").find(".mdi-dots-vertical").closest("button").click();
    cy.contains(".v-list-item", "Delete").click({ scrollBehavior: false });
    cy.get(".v-dialog").contains("button", "Delete").click();

    cy.wait("@deletePrice");
    cy.wait("@prices");
    cy.get("#price_759").should("not.exist");
    cy.contains(".v-chip", "0 / 1").should("not.exist");
    cy.contains(".v-chip", "1 prices").should("not.exist");
  });

  it("prevents a pending pre-deletion today stats request from overwriting the refreshed cache on Home", () => {
    let statsCallCount = 0;

    cy.fixture("prices.json").then((pricesFixture) => {
      cy.intercept("GET", "**/api/v1/prices?*", (req) => {
        if (req.query.size === "1") {
          req.reply({
            body: {
              ...pricesFixture,
              items: [pricesFixture.items[0]],
              total: 9,
            },
          });
          return;
        }
        req.reply({
          body: {
            ...pricesFixture,
            items: [pricesFixture.items[0]],
            total: 10,
          },
        });
      }).as("prices");
    });
    cy.intercept("GET", "**/api/v1/challenges*", {
      body: { items: [], total: 0 },
    }).as("challenges");
    cy.intercept("GET", "**/api/v1/stats*", {
      body: {
        price_count: 10,
        proof_count: 5,
        location_with_price_count: 3,
        user_with_price_count: 2,
        updated: "2026-12-31T00:00:00Z",
      },
    }).as("totalStats");
    cy.intercept("GET", "**/api/v1/stats/today?*", (req) => {
      statsCallCount += 1;
      const createdGte = req.query.created__gte || "2026-12-31T00:00:00.000Z";
      if (statsCallCount === 1) {
        req.reply({
          delay: 2500,
          body: {
            price_count: 5,
            proof_count: 2,
            location_with_price_count: 1,
            user_with_price_count: 1,
            created__gte: createdGte,
          },
        });
        return;
      }
      req.reply({
        body: {
          price_count: 4,
          proof_count: 2,
          location_with_price_count: 1,
          user_with_price_count: 1,
          created__gte: createdGte,
        },
      });
    }).as("todayStats");
    cy.intercept("DELETE", "**/api/v1/prices/759?*", {
      statusCode: 204,
      body: "",
    }).as("deletePrice");

    visitAsUser("/");
    cy.wait("@prices");
    cy.get("#price_759").find(".mdi-dots-vertical").closest("button").click();
    cy.contains(".v-list-item", "Delete").click({ scrollBehavior: false });
    cy.get(".v-dialog").contains("button", "Delete").click();

    cy.wait("@deletePrice");
    cy.wait("@todayStats");
    cy.wait("@todayStats");
    cy.contains(".v-card", "Prices").contains("+4").should("be.visible");
    cy.contains(".v-card", "Prices").contains("+5").should("not.exist");
    cy.get('a[href="/prices"]').first().click();
    cy.location("pathname").should("eq", "/prices");
    cy.go("back");
    cy.location("pathname").should("eq", "/");
    cy.contains(".v-card", "Prices").contains("+4").should("be.visible");
    cy.contains(".v-card", "Prices").contains("+5").should("not.exist");
  });
});
