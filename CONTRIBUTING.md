# Contributing to Open Prices Frontend

## Help with translating

The translation for all openfoodfacts GitHub repositories, including this one, is done in a Crowdin project: <https://crowdin.com/project/openfoodfacts>

In Crowdin, after selecting the target language, add `open-prices-frontend` as a filter to check the translations that only belong to this GitHub repository.

## Help with developing

### Before you open a pull request

Open Prices is maintained by a small team, and every review takes time. To avoid wasted work on both sides:

1. **Start from an approved issue.** Pick an issue labeled [🏄‍♀️ good first issue](https://github.com/openfoodfacts/open-prices-frontend/issues?q=is%3Aissue+is%3Aopen+label%3A%22%F0%9F%8F%84%E2%80%8D%E2%99%80%EF%B8%8F+good+first+issue%22) or [help wanted](https://github.com/openfoodfacts/open-prices-frontend/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22), or comment on / open an issue first and wait for a maintainer to confirm the change is wanted and how to approach it.
2. **Pull requests not linked to an approved issue may be closed without review.** Exceptions: typo and documentation fixes.
3. **One issue at a time.** Finish (or drop) your current one before picking another.
4. **Use the app first.** Add a few prices and proofs on [prices.openfoodfacts.org](https://prices.openfoodfacts.org): knowing how contributors use Open Prices is the best way to make useful changes.

Not sure where to start? Ask in [#220](https://github.com/openfoodfacts/open-prices-frontend/issues/220).

### AI usage

AI tools are welcome, with a human in the loop:

- Disclose the tool and how you used it in the pull request template.
- You must understand, and be able to explain, every line you submit. Reviewers will ask.
- Stay within the scope of the issue: no unrequested refactors or extra features.
- Write issue and PR comments yourself, or at least read and edit them before posting.

Pull requests that look like unreviewed AI output will be closed.

### Installation

If you don't already have Node.js installed, we recommend using [`nvm`](https://github.com/nvm-sh/nvm) to manage different node versions.

We use [yarn](https://classic.yarnpkg.com/) (v1, classic) for package management. If you don't have it yet:

```sh
corepack enable        # Node.js 16.10 to 24 (Corepack is no longer bundled from Node.js 25)
# or
npm install -g yarn
```

### Run the project

1. Install/update packages with command `yarn`
2. Run in development mode with `yarn dev`

   After this you should be able to access the website at <http://localhost:5173/>.

3. Run the back-end on your device. To do so, get and run the code of the server here: <https://github.com/openfoodfacts/open-prices>.
4. You can start your first contribution :tada:

### Build

```sh
yarn build
```

The build script sets `NODE_OPTIONS=--max-old-space-size=8192` to give Vite/Rollup enough heap for production bundling. This frontend includes a large generated locale data set under `src/data`, and the default Node.js heap limit can otherwise fail with `JavaScript heap out of memory` during build.

### Lint & format

We use [ESLint](https://eslint.org/) for linting and [Prettier](https://prettier.io/) for formatting.

```sh
yarn lint          # or yarn lint:fix
yarn format        # or yarn format:check
```

There is also a pre-commit configuration set up with [husky](https://typicode.github.io/husky/) and [lint-staged](https://github.com/lint-staged/lint-staged).

### Git blame

Formatting-only commits (such as the Prettier reformat) are listed in `.git-blame-ignore-revs`. GitHub skips them automatically; to skip them locally as well, run once:

```sh
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

### Tests

```sh
yarn test:run
```

### Update packages

```sh
# select packages to update (will also update package.json)
yarn upgrade-interactive --latest
# alternative: update package.json manually, then run
yarn install
# make a branch & commit
git checkout -b <username>/packages-update-YYYY-MM-DD
git commit -am "chore(deps): Update packages"
```
