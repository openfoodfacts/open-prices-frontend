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

function selectFile(inputIndex, fileName, mimeType) {
  // content that the browser can't display, nor compress
  cy.get('input[type="file"]')
    .eq(inputIndex)
    .selectFile(
      { contents: Cypress.Buffer.from("original file"), fileName, mimeType },
      { force: true },
    );
}

function uploadAndCheckOriginalFileSent(fileName) {
  cy.contains("button", "Find the shop location").click();
  cy.contains(".v-dialog .v-tab", "Recent").click();
  cy.contains(".v-dialog .v-tabs-window .v-card", LOCATION.osm_name).click();
  cy.contains("button", /^Upload$/).click();
  cy.wait("@proofUpload").then(({ request }) => {
    const body = Cypress.Buffer.from(request.body).toString();
    expect(body).to.include(`filename="${fileName}"`);
    expect(body).to.include("original file");
  });
}

describe("Proof upload", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/api/v1/**", {
      body: { items: [], total: 0, page: 1, size: 10, pages: 0 },
    });
    cy.intercept("POST", "**/api/v1/proofs/upload?*", {
      statusCode: 201,
      body: {
        id: 1,
        type: "RECEIPT",
        file_path: "0001/proof.webp",
        image_thumb_path: "0001/proof.400.webp",
        owner: "test",
        location_id: LOCATION.id,
        location: LOCATION,
        date: "2026-01-01",
        currency: "EUR",
        price_count: 0,
        created: "2026-01-01T12:00:00Z",
      },
    }).as("proofUpload");
    cy.visit("/proofs/add/receipt", {
      onBeforeLoad(window) {
        window.localStorage.setItem(
          "app",
          JSON.stringify({
            user: {
              username: "test",
              token: "test",
              last_currency_used: "EUR",
              favorite_locations: [],
              recent_locations: [LOCATION],
            },
          }),
        );
      },
    });
  });

  it("sends the original picture if the browser can't read it (ex: HEIC)", () => {
    selectFile(1, "receipt.heic", "image/heic");
    // no preview: file name instead, and no crop
    cy.get('[data-name="proof-image-preview-fallback"]').contains(
      "receipt.heic",
    );
    cy.contains("button", "Anonymize").should("be.visible");
    cy.contains("button", "Crop").should("not.exist");
    uploadAndCheckOriginalFileSent("receipt.heic");
  });

  it("sends PDFs as is", () => {
    cy.contains("button", "Select a picture").click();
    cy.contains("Select a PDF (max 10 pages)").should("be.visible");
    cy.get("body").type("{esc}");
    selectFile(2, "receipt.pdf", "application/pdf");
    cy.get('[data-name="proof-image-preview-fallback"]').contains(
      "receipt.pdf",
    );
    cy.contains("button", "Anonymize").should("be.visible");
    cy.contains("button", "Crop").should("not.exist");
    uploadAndCheckOriginalFileSent("receipt.pdf");
  });
});
