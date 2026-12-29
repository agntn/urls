# AGENTS.md

Keep AGENTS.md updated with project status.

## Status

- Scaffolded as an `@agntn` provider library inspired by `projectdiscovery/urlfinder`: unified
  passive URL discovery over seven sources (alienvault, arquivo, commoncrawl, urlscan, vefsafn, virustotal, wayback)
  with CLI, Pi/OMP extensions, MCP server, and AI SDK tools.
- Full gate green: lint (shared `@agntn/ox` spread; readonly allow-list is host ABI and three classes), typecheck
  (tsc + extensions), unit tests, and the three eval gates (CLI, MCP, packed) in offline and
  live mode.
- Global CLI (`urls`) installed and smoke-tested.
- Tools live once in `src/tools.ts` (`defineTool` from `@agntn/tools`); MCP, the AI SDK, Pi, OMP
  and the CLI take that list through the adapters. Every host hands the model the same text from
  `formatDiscoverPages`, and the pages ride along as `details` (AI SDK output, `providers --json`).
  `test/unit/docs-samples.test.ts` holds that text under a third of the same pages as JSON.
- CLI help loads without the MCP SDK; `runCli` imports the server only when `mcp` runs.
  `test/eval-cli.mjs` guards this boundary on the built CLI.
- Agent surfaces (MCP, AI SDK, Pi, OMP) answer with bounded pages: `DEFAULT_DISCOVER_LIMIT`
  (100) unless `limit` says otherwise, the cut named on the block's first line, `hasMore` and
  `truncated` in the details, `reference` opt-in on every host. Library and `urls discover` stay
  unbounded.
- No HTTP client dependency: `getJSON` moved to plain `fetch`, so importing the library (the Pi and
  OMP first call) dropped from 41 to 6 ms and MCP start to `tools/list` from 193 to 161 ms.
- The OMP status line comes from `describeCall` and the adapter, drawn with `pi.pi.Text`; nothing
  imports `@oh-my-pi/pi-coding-agent` at runtime. Compiled OMP injects no `/tui`, so the unit test
  throws on that import. The extension passes its own `renderResult`: the adapter's default result
  line is a status and a badge, and OMP then never draws the answer. Ten lines collapsed, all of
  them expanded.
- A reader that quits early (`urls providers | head -1`) ends the CLI quietly: `runCli` exits on
  `EPIPE` from stdout or stderr and rethrows any other stream error. `test/eval-cli.mjs` closes the
  pipe before the first write.
- Pi peer range is `>=0.84.2 <2` (#40): the packed extension ran in Pi 1.5.2 with a scripted
  provider (a listing, a page, an auth failure, a missing `domain`) and in compiled omp 18.22.2.
  `test/eval-packed.mjs` resolves the tarball next to every peer host at its dev pin.
- Docs site in `docs/` (Docus on Cloudflare Workers, urls.agntn.dev): guide, one page per source,
  and `/discover`, an explorer over `runDiscoverPage`. It bundles `src/` through an alias, is a
  member of the root workspace with its own `AGENTS.md`, and stays out of the root lint. D1 (EU
  jurisdiction) and KV are both `agntn-urls`.
- v0.2.0 is the first public release (0.1.0 on npm was a test run). It reached npm with provenance
  through a manual Publish dispatch: a tag checkout needs `--no-git-checks`, and a rerun would
  reuse the broken workflow from the tag, so `publish.yml` takes `workflow_dispatch` with a `tag`.
  The input is checked out as `refs/tags/<tag>`, so `tag=main` fails instead of publishing `main`;
  `test/unit/release.test.ts` pins that line.
- A local MCP server needs a restart, not `pnpm build`: inside a checkout `dist/cli.mjs mcp` serves
  `src/mcp.ts` (see Conventions). `test/eval-cli.mjs` proves both modes and each guard.
- `@agntn/*` skips pnpm's one-day `minimumReleaseAge` (`pnpm-workspace.yaml`, #37). On pnpm 11.3.0
  a clean `pnpm i --frozen-lockfile` refused `@agntn/tools@0.2.1` four hours after it shipped. These
  are our own packages, so one scope pattern covers every sibling and every bump, no pin per version.

## Stack

- **Runtime**: Node.js >= 26
- **Language**: TypeScript (strict, `erasableSyntaxOnly`)
- **Build**: obuild (one bundle; every provider file is a separate lazy input, `dist/providers/*.mjs`)
- **Tools**: `@agntn/tools` 0.3 (bundled TypeBox, never a bare `typebox` import) on MCP SDK 2
  (`@modelcontextprotocol/server`); citty, consola, zod and `@modelcontextprotocol/sdk` are gone
  from `dependencies`
- **Registry**: lazy manifest (`builtins` in `src/providers/index.ts`); `create()` is async,
  single-flight, retries a rejected load; `sideEffects: false`; subpath `./providers/*`
- **Tests**: Import from `vite-plus/test`. Testing a docs helper? The publish job runs the whole suite without `docs/node_modules` or `docs/.nuxt`. Put its test dependencies in the root `devDependencies`.
- **Lint**: Spread `@agntn/ox` into `vite.config.ts`. The readonly exceptions cover host APIs, mutable library types and three classes (`Provider`, `UrlCollector`, `UrlsError`). Only `no-unsafe-*` is off for the subprocess evals.
- **Package manager**: pnpm 12, one workspace with `docs/`; versions live in the `deps` and `dev`
  catalogs of `pnpm-workspace.yaml`

## Scripts

- `pnpm build` - production build
- `pnpm dev` - stub build for development
- `pnpm test` runs once. `pnpm test:watch` waits for edits.
- `pnpm test:cli` / `pnpm test:mcp` / `pnpm test:packed` - eval gates (live network unless
  `URLS_EVAL_OFFLINE=1`)
- `pnpm lint` and `pnpm fmt` build the library before Vite+ checks or fixes the code.
- `pnpm typecheck` - base tsc + extensions tsc
- `pnpm release` - test, build, changelogen release
- `pnpm run docs` / `pnpm docs:build` - docs site dev server and Workers build, from `docs/`

## Structure

```text
src/core/                  - types, errors, client, registry, resolve, all, url helpers, format
src/core/discover.ts       - runDiscover (explicit / all / fallback) and the bounded
                             runDiscoverPage; no `@agntn/tools`, the docs worker imports it
src/providers/             - one file per passive source; lazy-loaded from the builtins manifest
src/tools.ts               - one defineTool per tool; executors behind a cached import()
src/tool-operations.ts     - the tool executors: one sanitized text, the pages as details
src/cli-commands.ts        - CLI-only `discover` and the options `runCli` gets
src/cli-operations.ts      - behind `urls discover`: unbounded lines, comma lists, `--jsonl`
src/cli.ts                 - runCli; a bare `mcp` in a checkout serves `src/mcp.ts`
src/ai.ts, src/mcp.ts      - toAiTools and createMcpServer over the same list
src/server-info.ts         - name, version, description for `--help` and MCP
extensions/pi/             - registerPiTools over dist/tools.mjs (src/tools.ts in a checkout)
extensions/omp/            - registerOmpTools; both import() specifiers stay literal
docs/                      - Docus site for urls.agntn.dev; a workspace member, see docs/AGENTS.md
test/unit/                 - vitest unit tests
test/eval-cli.mjs etc.     - packaged/CLI/MCP subprocess gates
```

## Conventions

- ESM only; published files are `.mjs` / `.d.mts`.
- Lazy manifest: `src/providers/index.ts` exports only metadata + loaders; modules load on the
  first `create()` for a key. `register(Class, meta)` is for elements outside the package. New
  providers need their file, `export`ed class, and a manifest entry - the build input list is
  derived from the directory, not written by hand.
- All interface fields are `readonly`; function params keep named library types (the repo-local
  allow list covers the internal ones).
- HTTP: plain `fetch` on both paths, no client library; one would load on every Pi/OMP first
  call and MCP start. CDX-style dumps go through `getTextLines` (status classified before body
  read, early break cancels the reader, 60s default timeout); JSON through `getJSON` (body parsed
  whatever the content type, a non-2xx keeps its text as `HTTPError.body`, 30s default timeout).
- Local MCP from source: a bare `urls mcp` from the built bin imports `src/mcp.ts` by runtime URL
  when `URLS_DIST` is not `1`, Node strips types (`process.features.typescript`), the path has no
  `node_modules` segment and the file exists (the npm package ships only `dist`). Anything else,
  `mcp --help` included, goes to `runCli` and the bundle. Every runtime import on that path is a
  `dependency`, so no devDependency guard. `test/eval-mcp.mjs` sets `URLS_DIST=1` to keep testing
  the bundle. Relative imports end in `.ts` and `erasableSyntaxOnly` holds, or plain Node cannot
  run `src/`.
- Two discover commands, on purpose. The tool `urls_discover` is the bounded page for a model;
  the CLI's `discover` (`urls_list` in `src/cli-commands.ts`, CLI only) takes its place there and
  stays what a pipe wants: bare URLs, unbounded, comma lists, `-p -n -m -f -j`, `--no-scope`.
  It has no `--json` (`-j` is the data form), prints nothing on stdout for an empty result and
  says so on stderr. The long aliases citty had (`-ns`, `-us`, `-uos`) are gone: `runCli` takes one
  letter.
- Tool text: `formatDiscoverPages` writes a `[source] N URLs for "domain"` line with the limit note,
  then one URL per line, a dated one ending in `first..last` capture days, and under
  `reference: true` a `via <query URL>` line where the query changes. `ext`, `queryKeys`, `source`
  and `input` stay in the details: the URL and the header already say them. Source text goes
  through `oneLine` in the formatter (the docs worker uses it too) and `sanitizeText` in the
  executor; `domain` and `provider` through `sanitizeLine` before they are echoed.
- `src/core/**` and `src/providers/**` import no package, so the docs worker bundles them with no
  dependency of its own. `@agntn/tools` stays in `src/tools.ts`, `tool-operations.ts`, `cli*.ts`,
  `mcp.ts` and `ai.ts`, which nothing under `docs/` imports.
- Cancellation: every provider request takes `options.signal`, composed with the timeout in the
  client; a caller abort surfaces as the caller's reason. Every adapter hands the host's signal to
  `execute` as `context.signal`.
- An unknown `provider` key throws `UnknownProviderError` with the registered keys in its message,
  since MCP, Pi and OMP show the agent only the message. A typo costs one retry, not a call to
  `urls_providers`.
- Domain input: every source _request_ is built from `resolveDomain()`, the derived hostname of a
  bare domain or full URL; unparseable input, path-traversing hosts (`.`, `..`, empty labels),
  single-label public suffixes (except `localhost`), and schemeless userinfo are rejected before
  I/O. That hostname is the query target, not program scope.
- Result scope is URL-shaped: default `inScope` is only a host safety net on the URL's host.
  `urlScope` / `urlOutScope` match the full URL (prefix with `/` `?` `#` boundary, or `*` glob).
  Do not treat scope as DNS records or as a domain list. Dedup keys go through `normalizeUrl`.
  CDX sources pass archive timestamps into the collector as `firstSeen` / `lastSeen`.
- Limit: `MAX_DISCOVER_RESULTS` (100000) is the published bound. `UrlCollector` clamps provided
  limits; the tool and command schemas use the same constant and refuse the rest. Absent limit stays
  unbounded aside from per-source page safeguards on the library and CLI only: the agent
  surfaces (MCP, AI SDK, Pi, OMP) go through `runDiscoverPage`, which defaults to
  `DEFAULT_DISCOVER_LIMIT` (100, next to the bound in `core/types.ts`) and fetches one URL past
  the bound to report `hasMore`; a full page at the published bound reports `hasMore` too, since
  the probe cannot look further, and so does a source that stopped on its own with more still
  there (page safeguard: AlienVault 20 pages, urlscan and VirusTotal 50; a cursor VirusTotal
  refuses to follow; an Arquivo response that fills its 10000-row request cap), which it reports
  through `DiscoverOptions.onTruncated` and the page carries as `truncated`. Filters cannot
  reach those rows, because they apply to what the source returned. `reference` stays off the
  records and the text unless the call asks for it, on any host.

## API audit (2026-09-02)

| Source      | Verdict      | Notes                                                                                                                           |
| ----------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| alienvault  | live         | `otx.alienvault.com/api/v1/indicators/domain/{d}/url_list`, paginated                                                           |
| arquivo     | live         | `arquivo.pt/wayback/cdx` NDJSON `matchType=domain`, `prefix` per `urlScope`; `output=txt` rejected; omit `limit` hangs          |
| wayback     | live         | `web.archive.org/cdx/search/cdx` text `matchType=domain`, `prefix` per `urlScope`; `collapse=urlkey` hangs, dedupe in collector |
| urlscan     | live         | answers without key at small volumes; cursor pagination via `search_after`                                                      |
| vefsafn     | live         | `vefsafn.is/cdx` NDJSON `matchType=domain`, `prefix` per `urlScope`; `output=txt` rejected; `limit` ignored                     |
| virustotal  | live (v3)    | legacy `vtapi/v2` answers 403 HTML (dead); v3 `domains/{d}/urls` with `x-apikey`                                                |
| commoncrawl | blocked here | `index.commoncrawl.org` refused here; tests mock HTTP; CDX URLs stay on configured origin                                       |

## Contributions

- Pull requests and issues use short, freeform descriptions focused on why a change is needed.
