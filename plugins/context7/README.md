# Context7 Plugin for Antigravity

Context7 solves a common problem with AI coding assistants: outdated training data and hallucinated APIs. Instead of relying on stale knowledge, Context7 fetches current documentation directly from source repositories.

## What's Included

- **MCP Server (`v4.9.20`)** — Remote Streamable HTTP connection to `https://mcp.context7.com/mcp` (matches official `upstash/context7` Antigravity configuration, no local npm download, no `auth.json` proxy interception)
- **Skills** — Official `context7-mcp` skill with instructions on resolving libraries and fetching documentation

## Authentication

- **OAuth (Default for Subscriptions):** Open the Context7 plugin card in Antigravity and click **Sign in** to link your Context7 account/subscription (tokens refresh automatically in `~/.gemini/antigravity/mcp_oauth_tokens.json`). To get a copyable OAuth URL, run `/mcp` in Antigravity CLI (`agy`), select `context7`, and choose **Authenticate**.
- **Optional API Key:** If you prefer a static `ctx7sk-...` API key instead of OAuth, run `.\update.ps1 -Context7Key ctx7sk-...` (`./update.sh --context7-key ctx7sk-...`). Pass `-ClearKeys` / `--clear-keys` anytime to return to native OAuth Sign-In.

## Available Tools

### resolve-library-id

Searches for libraries and returns Context7-compatible identifiers.

### query-docs

Fetches documentation for a specific library, ranked by relevance to your question, with explicit `version` support.
