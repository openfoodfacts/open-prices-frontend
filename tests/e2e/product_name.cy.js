const code = "0860009193048";
const name = "SMASH FOODS Blueberry Superfood Jam 10 Count";

function stubProduct(product, priceNames) {
  cy.intercept(
    { method: "GET", pathname: `/api/v1/products/code/${code}` },
    { body: { code, price_count: priceNames.length, ...product } },
  );
  const items = priceNames.map((product_name, index) => ({
    id: 372192 + index,
    type: "PRODUCT",
    product_code: code,
    product_name,
    price: 8.49,
    currency: "USD",
    date: "2026-12-02",
    location: {
      id: 4058,
      type: "OSM",
      osm_name: "Whole Foods Market",
      osm_address_country_code: "US",
    },
    proof: { id: 148728, type: "PRICE_TAG", file_path: "0340/EcMF6Spz8Z.webp" },
  }));
  cy.intercept(
    {
      method: "GET",
      pathname: "/api/v1/prices",
      query: { product_code: code },
    },
    { body: { items, total: items.length, page: 1, pages: 1, size: 25 } },
  );
}

function visitProduct(product, priceNames) {
  stubProduct(product, priceNames);
  cy.visit(`/products/${code}`);
  cy.get('[data-name="price-card"]').should("have.length", priceNames.length);
}

describe("Product names on the detail page", () => {
  it("shows a contributed name for an uncatalogued barcode", () => {
    visitProduct({ source: null, product_name: null }, [null, "  ", name]);
    cy.get("#product-title").should("have.text", name);
    cy.get('[data-name="product-card"]').should("contain", code);
    cy.get('[data-name="product-missing-chip"]').should("be.visible");
  });

  it("prefills the creation form when the most recent price has no name", () => {
    const emptyPage = { items: [], total: 0, page: 1, size: 25, pages: 0 };
    cy.intercept({ pathname: "/api/v1/prices" }, { body: emptyPage });
    cy.intercept({ pathname: "/api/v1/products" }, { body: emptyPage });
    cy.intercept({ pathname: "/api/v1/challenges" }, { body: emptyPage });
    cy.intercept({ pathname: "/api/v1/price-tags" }, { body: emptyPage });
    stubProduct({ source: null, product_name: null }, [null, name]);
    cy.visit(`/products/${code}`, {
      onBeforeLoad(win) {
        win.localStorage.setItem(
          "app",
          JSON.stringify({
            user: { token: "test", username: "contributor", language: "en" },
          }),
        );
      },
    });
    cy.get(
      `a[href="/experiments/create-off-product?product_code=${code}"]`,
    ).click();
    cy.contains(".text-body-2", "Product name")
      .next()
      .find("input")
      .should("have.value", "Smash Foods Blueberry Superfood Jam 10 Count");
  });

  it("prefers the catalogue name when a price uses another name", () => {
    visitProduct({ source: "off", product_name: "Blueberry Jam" }, [name]);
    cy.get("#product-title").should("have.text", "Blueberry Jam");
    cy.get('[data-name="product-missing-chip"]').should("not.exist");
  });

  it("keeps the barcode when neither record has a name", () => {
    visitProduct({ source: null, product_name: null }, [null, "  "]);
    cy.get("#product-title").should("have.text", code);
    cy.get('[data-name="product-missing-chip"]').should("be.visible");
  });
});
