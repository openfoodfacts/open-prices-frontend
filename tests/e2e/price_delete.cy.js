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
    cy.intercept("GET", "**/api/v1/prices?*", {
      fixture: "prices.json",
    }).as("prices");
    cy.intercept("DELETE", "**/api/v1/prices/759?*", {
      statusCode: 204,
      body: "",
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
