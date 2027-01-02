describe("Discounted price", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/api/v1/**", {
      body: { items: [], total: 0, page: 1, size: 10, pages: 0 },
    });
    cy.visit("/prices/add/single", {
      onBeforeLoad(window) {
        window.localStorage.setItem(
          "app",
          JSON.stringify({ user: { username: "test", token: "test" } }),
        );
      },
    });
    cy.contains("label", "Discount").click();
    cy.contains(".v-col", "Discounted price").find("input").as("discounted");
    cy.contains(".v-col", "Full price").find("input").as("full");
  });

  it("swaps the discounted price and the full price", () => {
    cy.get("@discounted").type("2.50");
    cy.get("@full").type("1.99");
    cy.get("[data-name=swap-prices-button]").click();
    cy.get("@discounted").should("have.value", "1.99");
    cy.get("@full").should("have.value", "2.50");
  });

  it("moves a price to the empty field, and back", () => {
    cy.get("@discounted").type("2.50");
    cy.get("[data-name=swap-prices-button]").click();
    cy.get("@discounted").should("have.value", "");
    cy.get("@full").should("have.value", "2.50");
    cy.get("[data-name=swap-prices-button]").click();
    cy.get("@discounted").should("have.value", "2.50");
    cy.get("@full").should("have.value", "");
  });

  it("only shows the button for discounted prices", () => {
    cy.get("[data-name=swap-prices-button]").should("be.visible");
    cy.contains("label", "Discount").click();
    cy.get("[data-name=swap-prices-button]").should("not.exist");
  });
});
