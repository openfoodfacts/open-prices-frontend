describe("Price history", () => {
  it("links each editor to their own profile and leaves anonymous edits unlinked", () => {
    cy.fixture("prices.json").then(({ items: [price] }) => {
      cy.intercept(
        { method: "GET", pathname: `/api/v1/prices/${price.id}` },
        {
          body: {
            ...price,
            owner: "price-owner",
            updated: "2024-03-22T12:00:00Z",
          },
        },
      );
      cy.intercept(
        { method: "GET", pathname: `/api/v1/prices/${price.id}/history` },
        {
          body: [
            {
              history_id: 2,
              history_date: "2024-03-22T12:00:00Z",
              history_type: "~",
              history_user_id: "history-editor",
            },
            {
              history_id: 1,
              history_date: "2024-03-21T12:00:00Z",
              history_type: "~",
              history_user_id: null,
              history_change_reason: "Automated correction",
            },
          ],
        },
      );

      cy.visit(`/prices/${price.id}`);
    });

    cy.get('[data-name="history-card"]').within(() => {
      cy.contains("a", "history-editor").should(
        "have.attr",
        "href",
        "/users/history-editor",
      );
      cy.get('a[href="/users/history-editor"]').should("have.length", 1);
      cy.contains("a", "price-owner").should(
        "have.attr",
        "href",
        "/users/price-owner",
      );
      cy.contains("Automated correction")
        .closest("li")
        .find("a")
        .should("not.exist");
    });
  });
});
