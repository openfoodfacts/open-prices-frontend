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
});
