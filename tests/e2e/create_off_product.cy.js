const productCode = "0000000000000";
const emptyPage = { items: [], total: 0, page: 1, size: 10, pages: 0 };

function visitCreateProduct(
  flavor = "off",
  challengeCategories = ["en:hazelnut-spreads"],
) {
  cy.intercept(
    { method: "GET", pathname: `/api/v1/products/code/${productCode}` },
    { statusCode: 404, body: { detail: "Product not found" } },
  ).as("missingProduct");
  cy.intercept(
    { method: "GET", pathname: "/api/v1/prices" },
    { body: emptyPage },
  );
  cy.intercept(
    { method: "GET", pathname: "/api/v1/challenges" },
    { body: { items: [{ categories: challengeCategories }] } },
  ).as("challenges");

  cy.visit(
    `/experiments/create-off-product?product_code=${productCode}&flavor=${flavor}`,
    {
      onBeforeLoad(win) {
        win.localStorage.setItem(
          "app",
          JSON.stringify({ user: { language: "en", token: "test-token" } }),
        );
      },
    },
  );
  cy.wait("@missingProduct");
  cy.wait("@challenges");
}

function enterCategorySearch(query) {
  cy.get('[data-name="category-suggestions"] input').clear().type(query);
}

describe("Create Open Food Facts product category suggestions", () => {
  it("shows suggestions for the selected flavor and refreshes them when the flavor changes", () => {
    visitCreateProduct();
    enterCategorySearch("Apples");
    cy.contains(".v-list-item-title", "Apples").should("be.visible");

    cy.get(".v-select").first().click();
    cy.contains(".v-list-item", "Open Products Facts").click();
    enterCategorySearch("Autogas");
    cy.contains(".v-list-item-title", "Autogas").should("be.visible");
    cy.get('[data-name="category-suggestions"] input').clear();
    enterCategorySearch("en:hazelnut-spreads");
    cy.contains(".v-list-item-title", "en:hazelnut-spreads").should(
      "be.visible",
    );
  });

  it("shows an empty state when the selected flavor has no bundled categories", () => {
    visitCreateProduct("obf", []);
    cy.get('[data-name="category-suggestions-empty"]').should(
      "contain",
      "No suggestions available. You can still add a category manually.",
    );
  });

  it("reports a failed taxonomy load while keeping category entry available", () => {
    cy.intercept(
      { method: "GET", pathname: "/src/data/categories/en.json" },
      { statusCode: 500, body: "Taxonomy unavailable" },
    ).as("failedTaxonomy");
    visitCreateProduct();
    cy.wait("@failedTaxonomy");
    cy.contains(
      "Category suggestions could not be loaded. You can still add categories manually.",
    ).should("be.visible");
    cy.get('[data-name="category-suggestions"] input').type("Manual category");
    cy.get('[data-name="category-suggestions"] input').should(
      "have.value",
      "Manual category",
    );
  });
});
