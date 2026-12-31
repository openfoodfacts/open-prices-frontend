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

function selectLocation() {
  cy.contains("button", "Find the shop location").click();
  cy.contains(".v-dialog .v-tab", "Recent").click();
  cy.contains(".v-dialog .v-tabs-window .v-card", LOCATION.osm_name).click();
}

function uploadAndCheckOriginalFileSent(fileName) {
  selectLocation();
  cy.contains("button", /^Upload$/).click();
  cy.wait("@proofUpload").then(({ request }) => {
    const body = Cypress.Buffer.from(request.body).toString();
    expect(body).to.include(`filename="${fileName}"`);
    expect(body).to.include("original file");
  });
}

function visitWithUser(url) {
  cy.visit(url, {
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
}

const PROOF = {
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
};

const REFUSED = {
  statusCode: 400,
  body: { file: ["Upload a valid image."] },
};

describe("Proof upload", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/api/v1/**", {
      body: { items: [], total: 0, page: 1, size: 10, pages: 0 },
    });
    cy.intercept("POST", "**/api/v1/proofs/upload?*", {
      statusCode: 201,
      body: PROOF,
    }).as("proofUpload");
    visitWithUser("/proofs/add/receipt");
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

  it("goes back to the filled form if the file is refused", () => {
    cy.intercept(
      { method: "POST", url: "**/api/v1/proofs/upload?*", times: 1 },
      REFUSED,
    ).as("proofRefused");
    cy.on("window:alert", cy.stub().as("alert"));
    selectFile(1, "broken.heic", "image/heic");
    selectLocation();
    cy.contains("button", /^Upload$/).click();
    cy.wait("@proofRefused");
    cy.get("@alert").should("not.have.been.called");
    cy.get('[data-name="proof-upload-failed-alert"]')
      .should("be.visible")
      .and("contain", "broken.heic");
    // the form is still filled: the upload can be retried
    cy.contains(LOCATION.osm_name).should("be.visible");
    cy.get('[data-name="proof-image-preview-fallback"]')
      .contains("broken.heic")
      .should("be.visible");
    cy.contains("button", /^Upload$/).click();
    cy.wait("@proofUpload");
    cy.contains("1 proof uploaded").should("be.visible");
  });

  it("uploads the other files if one is refused and allows per-photo retry", () => {
    let failBroken = true;
    cy.intercept("POST", "**/api/v1/proofs/upload?*", (request) => {
      const body = Cypress.Buffer.from(request.body).toString();
      request.reply(
        failBroken && body.includes('filename="broken.heic"')
          ? REFUSED
          : { statusCode: 201, body: { ...PROOF, type: "PRICE_TAG" } },
      );
    }).as("proofUpload");
    cy.on("window:alert", cy.stub().as("alert"));
    visitWithUser("/proofs/add/price-tags");
    cy.get('input[type="file"]')
      .eq(1)
      .selectFile(
        ["broken.heic", "first.heic", "second.heic"].map((fileName) => ({
          contents: Cypress.Buffer.from("original file"),
          fileName,
          mimeType: "image/heic",
        })),
        { force: true },
      );
    selectLocation();
    cy.contains("button", "Upload 3 proofs").click();
    cy.wait(["@proofUpload", "@proofUpload", "@proofUpload"]);
    cy.contains("2 proofs uploaded").should("be.visible");
    cy.get("@alert").should("not.have.been.called");
    cy.get('[data-name="proof-upload-failed-alert"]')
      .should("be.visible")
      .and("contain", "broken.heic");
    // Retry the failed photo inline
    cy.then(() => {
      failBroken = false;
    });
    cy.get('[data-name="proof-upload-retry-btn"]').click();
    cy.wait("@proofUpload");
    cy.contains("3 proofs uploaded").should("be.visible");
    cy.get('[data-name="proof-upload-failed-alert"]').should("not.exist");
  });
});
