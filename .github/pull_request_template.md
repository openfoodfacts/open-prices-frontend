<!--
Thank you for contributing to Open Prices!
Please provide a description of your changes below.
-->

### Description

<!-- Please include a summary of the change and which issue is fixed. Please also include relevant motivation and context.-->

### Screenshot or video

<!-- Insert a screenshot or a video to provide visual record of your changes (if visible) -->

<!--
Tip: a Before / After table makes UI changes easy to review. Copy it out of this comment:

| Before | After |
|---|---|
| ![Before](./before.png) | ![After](./after.png) |

Taking the screenshots:
- Manually: run the app on `main` (before) and on your branch (after), and take the same screenshot in both.
- Or automate it, e.g. with a throwaway Cypress spec (not committed) that mocks the API with `cy.intercept`,
  then run it on both branches and save the element with `cy.get(...).screenshot("before")` / `("after")`.
  Run it with `--config trashAssetsBeforeRuns=false`, otherwise the second run deletes the first screenshot.

Adding them to the description:
- On github.com: drag & drop each image into its table cell when editing the description.
- With GitHub CLI (v2.99+, push access needed): keep the `./before.png` / `./after.png` links in your body file, then run
  gh pr edit <number> --body-file body.md --attach ./before.png --attach ./after.png
  gh uploads the files and rewrites the links (paths are relative to the body file).
-->

### Related issue(s) and discussion

<!-- Please use a linking keyword like `Fixes:` or `Closes:` followed by the issue number - doc: https://docs.github.com/en/issues/tracking-your-work-with-issues/linking-a-pull-request-to-an-issue#linking-a-pull-request-to-an-issue-using-a-keyword -->

- Fixes: <!-- #1 -->
- [ ] This PR is linked to an approved issue: labeled `🏄‍♀️ good first issue` / `help wanted`, or confirmed by a maintainer (see [Before you open a pull request](https://github.com/openfoodfacts/open-prices-frontend/blob/main/CONTRIBUTING.md#before-you-open-a-pull-request)). Otherwise it may be closed without review. Exceptions: typo and documentation fixes.

---

### Checklist: Author Self-Review

<!-- replace [ ] by [x] for each item you have completed -->

- [ ] I have performed a self-review of my own code (including running it).
- [ ] I understand the changes I'm proposing and why they are needed.
- [ ] My changes generate no new warnings or errors (linting, console).
- [ ] I have made corresponding changes to the documentation (if applicable).

## Large Language Models usage disclosure

<!-- Open-Source is a community and human process. Let's keep it that way, so that it is enjoyable for contributors AND reviewers :-) -->

- [ ] I did **not** use an LLM or AI tool to write this PR.
- [ ] I used an LLM / AI agent — details below:
  - **Agent / tool name and version:** <!-- e.g. GitHub Copilot (GPT-4o), Claude Sonnet 4.5, Cursor -->
  - **How it was used:** <!-- e.g. agentic (fully automated), autocomplete (suggestions accepted), review (checked my code) -->
  - **I have reviewed and take full responsibility for all AI-generated code in this PR.**
