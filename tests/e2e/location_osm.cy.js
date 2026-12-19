describe("OSM location links", () => {
  const osmLookup = { method: "GET", pathname: "/api/v1/locations/osm/NODE/1" };

  it("shows only the not-found alert when the lookup returns 404", () => {
    cy.intercept(osmLookup, {
      statusCode: 404,
      body: { detail: "Location not found" },
    }).as("lookup");

    cy.visit("/locations/osm/node/1");
    cy.wait("@lookup");
    cy.get('[data-name="location-not-found-alert"]')
      .should("be.visible")
      .closest(".v-row")
      .prev(".v-row")
      .should("not.exist");
    cy.get('[data-name="location-card"]').should("not.exist");
    cy.location("pathname").should("equal", "/locations/osm/node/1");
  });

  it("opens the canonical detail page for a known location", () => {
    cy.fixture("prices.json").then(({ items: [{ location }] }) => {
      cy.intercept(osmLookup, { body: { id: location.id } });
      cy.intercept(
        { method: "GET", pathname: `/api/v1/locations/${location.id}` },
        { body: location },
      );
      cy.intercept(
        { method: "GET", pathname: "/api/v1/prices" },
        {
          body: { items: [], total: 0 },
        },
      );

      cy.visit("/locations/osm/node/1");
      cy.location("pathname").should("equal", `/locations/${location.id}`);
      cy.get('[data-name="location-card"]').should("be.visible");
      cy.get('[data-name="location-not-found-alert"]').should("not.exist");
    });
  });

  it("reports a server error without treating it as a missing location", () => {
    cy.intercept(osmLookup, {
      statusCode: 500,
      body: { detail: "Location lookup unavailable" },
    }).as("lookup");
    const alert = cy.stub().as("lookupError");
    cy.on("window:alert", alert);

    cy.visit("/locations/osm/node/1");
    cy.wait("@lookup");
    cy.get("@lookupError").should(
      "have.been.calledWithMatch",
      "Location lookup unavailable",
    );
    cy.get('[data-name="location-not-found-alert"]').should("not.exist");
    cy.get('[role="progressbar"]').should("not.exist");
  });
});
