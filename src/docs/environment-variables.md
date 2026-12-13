# Environment Variables & Debugging

## Debug logging

The tool can write structured logs to a file for debugging test execution. To enable debug logging, set **both** of these environment variables:

| Variable | Description |
|----------|-------------|
| `CLI_LOG_LEVEL` | Log level (case-insensitive): `TRACE`, `DEBUG`, `INFO`, `WARN`, `ERROR`. Any other value disables logging silently. |
| `CLI_LOG_DIR` | Directory path where log files are written. Created automatically if it doesn't exist. |

**Both must be set together.** If either is missing, logging is not activated.

### Usage

```bash
export CLI_LOG_LEVEL=DEBUG
export CLI_LOG_DIR=/tmp/api-tester-logs
rs --suite=/path/to/suite.yml
```

Log files are created with the pattern: `cli_log_yyyy_MM_dd_HHmmss.log`

Each run creates a **new log file**; old files are never deleted automatically.

Log line format:
```
2026-06-05 14:30:45.123 [main] DEBUG io.github.snytkine.apitester... - Message here
```

## Report generation

These variables control how the HTML report is rendered. They can be set in the OS environment
or in the suite's `.env` file (OS environment takes precedence).

| Variable | Default | Scope | Description |
|----------|---------|-------|-------------|
| `REPORT_NO_JS` | unset (JS enabled) | HTML report only | Set to `true` to disable the inline JavaScript JSON formatter. JSON bodies are pretty-printed server-side and no `<script>` tag is emitted. Use when the report must render without JavaScript. |
| `REPORT_NO_MINIFY` | unset (minification enabled) | HTML report only | Set to `true` to skip the HTML minification step. The raw Thymeleaf output is written as-is. Useful for debugging the report template. |

See [HTML Report → Report Options](html-report.md#report-options) for a full behaviour matrix
and usage examples.

---

## Terminal UI behavior

The tool automatically detects your environment and chooses an output mode (interactive UI or JSON). These environment variables influence that detection:

| Variable | Effect |
|----------|--------|
| `NO_COLOR` | If set to any value, disables ANSI color output and the interactive UI (follows [no-color.org](https://no-color.org/) convention). |
| `CI` | If set to any value, disables the interactive UI. Most CI systems (GitHub Actions, GitLab CI, Jenkins, CircleCI, etc.) set this automatically. |
| `COLUMNS` | Terminal width detection override. Parsed as an integer; defaults to 80 if absent or unparseable. The interactive UI is disabled if the detected width is below 40 columns. |

## Lifecycle hooks

| Variable | Effect |
|----------|--------|
| `CMDREST_ALLOW_SCRIPTS` | Set to `true` (case-insensitive) to permit a suite's **script** [lifecycle hooks](lifecycle-hooks.md) to run, equivalent to passing `--allow-scripts`. Read from the OS environment or the suite's `.env` file. When a suite declares script hooks and this is unset (and `--allow-scripts` is not passed), the run aborts before any hook or test executes. |

## HTTP proxy

All four are read from the OS environment or the suite's `.env` file. See
[Requests Through a Proxy](requests-through-a-proxy.md) for the full picture.

| Variable | Effect |
|----------|--------|
| `HTTP_PROXY` | Proxy used for `http://` targets, as `http://host[:port]`. May embed credentials (`http://user:pass@host:port`). Applies **automatically** to any rest-client that does not declare a `proxy` key — no opt-in flag needed. The lowercase `http_proxy` is also accepted; uppercase wins if both are set. |
| `HTTPS_PROXY` | Same, for `https://` targets. Note this names the proxy used *for TLS destinations* — the proxy URL itself is still `http://`, because the client connects to the proxy in plaintext and tunnels the endpoint's TLS through it with `CONNECT`. The lowercase `https_proxy` is also accepted. |
| `NO_PROXY` | Comma- and/or space-separated list of target hosts that **skip** the `HTTP_PROXY` / `HTTPS_PROXY` proxy and connect directly: `*` (every host), a domain such as `example.com` or `.example.com` (matches the domain and all its subdomains), a host name such as `localhost`, or a literal IP such as `127.0.0.1` or `::1` (matches only that same literal — no DNS lookup). Any entry may end in `:port`. CIDR ranges are not supported; unrecognised entries are ignored. Applies to the environment proxy only — not to a rest-client's own `proxy` object unless `PROXY_USE_ENV=true` makes the environment proxy replace it. The lowercase `no_proxy` is also accepted; uppercase wins if both are set. See [Skipping the proxy for some hosts](requests-through-a-proxy.md#skipping-the-proxy-for-some-hosts-no_proxy). |
| `PROXY_USE_ENV` | Set to `true` (case-insensitive) so that `HTTP_PROXY` / `HTTPS_PROXY` **override** a `proxy` object declared on a rest-client. Not needed for the variables to work at all — only to resolve a conflict. The override is all-or-nothing: the YAML block is discarded entirely, credentials included. |

A rest-client that declares `proxy: false` ignores all four; that opt-out cannot be overridden.

### Keeping proxy credentials out of your suite

Proxy credentials belong in the environment, never in a committed test-suite file:

```bash
# .env
PROXY_USER=jsmith
PROXY_PASSWORD=s3cr3t
```

```yaml
proxy:
  url: "http://proxy.mycompany.com:8080"
  username: "[[${env.PROXY_USER}]]"
  password: "[[${env.PROXY_PASSWORD}]]"
```

### Output mode selection (evaluated in order)

1. If `--ui` flag is supplied → **interactive UI always** (overrides all environment variables)
2. If `--no-ui` flag is supplied → **JSON output always** (overrides all environment variables)
3. Otherwise, auto-detect based on the above variables and TTY state

### Examples

**Force JSON output in CI:**

```bash
# CI environment variable is already set by the CI platform
rs --suite=/path/to/suite.yml --no-ui > results.json
```

**Disable colors but keep interactive UI:**

```bash
# Set NO_COLOR but use --ui to override the UI disabling
NO_COLOR=1 rs --suite=/path/to/suite.yml --ui
```

**Disable UI in Docker with TTY:**

```bash
docker run \
  -e NO_COLOR=1 \
  -v $(pwd):/tests \
  api-tester-cli \
  rs --suite=/tests/suite.yml --no-ui
```

---

## Using `.env` files for secrets

Place a `.env` file next to your test suite YAML (or in your current working directory). It will be automatically loaded and merged with environment variables. You can also point at an explicit file with `--env-file` (see [env-file resolution order](#env-file-resolution-order) below).

**.env file (in suite directory):**

```
API_KEY=sk-12345abcde
DB_PASSWORD=postgres123
OAUTH_TOKEN=oauth_abc123def456
API_USER=testuser
API_PASSWORD=testpass123
ADMIN_USER=admin
ADMIN_PASSWORD=adminpass456
```

In your test suite:

```yaml
# For bearer token authentication
request:
  headers:
    Authorization: "Bearer [[${env.API_KEY}]]"
    x-api-key: "[[${env.API_KEY}]]"

# For HTTP Basic Auth (client-level default)
rest-client:
  auth:
    type: "basic"
    username: "[[${env.API_USER}]]"
    password: "[[${env.API_PASSWORD}]]"

# For HTTP Basic Auth (per-request override)
request:
  auth:
    type: "basic"
    username: "[[${env.ADMIN_USER}]]"
    password: "[[${env.ADMIN_PASSWORD}]]"
```

**Priority:** System environment variables take precedence. If both `.env` and a system environment variable define the same key, the system value is used.

**Best practice:** Never commit `.env` to version control. Add `.env` to your `.gitignore`. This way, each developer and CI environment can have its own secrets without risk of accidental exposure.

**Tip:** You can also set credentials via environment variables without using `.env`:

```bash
export API_USER=myusername
export API_PASSWORD=mypassword
rs --suite=suite.yml
```

This is especially useful in CI/CD pipelines where secrets come from a secure secret management system (GitHub Secrets, GitLab CI Variables, Jenkins Credentials, etc.).

### `.env` file format

```
KEY1=value1
KEY2=value2
# Comments are allowed
KEY3=value with spaces
```

The `dotenv-java` library supports the standard `.env` file format.

### env-file resolution order

The file that supplies the `env` namespace is resolved in the following order:

1. **`--env-file=<path>` supplied** → that exact file is used. It need not be named `.env`, so you can keep per-environment files (`dev.env`, `staging.env`, `prod.env`) and swap them per invocation. If the path does not point to an existing regular file, the command **fails with an error and aborts** — this is the only case where a missing env file is treated as an error, because you asked for a specific file.
2. **No `--env-file`** → the CLI looks for `.env` in the **current working directory**.
3. **No `.env` in the current working directory** → the CLI falls back to `.env` in the **directory containing the suite YAML file** (the historical default).

Cases 2 and 3 fail **silently**: if no `.env` is found anywhere, the run proceeds with only the process/system environment variables. As always, system environment variables take precedence over same-named entries in the resolved env file.

**Run the same suite against different environments:**

```bash
rs --suite=/path/to/suite.yml --env-file=/path/to/dev.env
rs --suite=/path/to/suite.yml --env-file=/path/to/staging.env
rs --suite=/path/to/suite.yml --env-file=/path/to/prod.env
```
