# Exa Search Plugin for Antigravity

Exa is an AI-native search and content retrieval engine built specifically for LLMs and autonomous agents. Unlike traditional keyword search engines, Exa understands semantic queries, extracts clean Markdown content from any URL, and runs multi-step autonomous research agents.

## What's Included

- **MCP Server (`v3.7.0`)** — Zero-install Remote Streamable HTTP connection to `https://mcp.exa.ai/mcp` (no local npm download, always latest, zero `auth.json` proxy conflict) exposing `web_search_exa`, `web_fetch_exa`, `agent_run`, and `agent_run_status`
- **Skills (5 Included — synced to `exa-labs/agent-skills`)**:
  - `exa-search` — Precision semantic web search with domain, category, and freshness filters
  - `exa-contents` — High-fidelity full-text, highlights, and subpage extraction from target URLs
  - `build-with-exa` — Architect applications and agent pipelines using Exa APIs and SDKs
  - `company-research` — Deep competitor analysis, financials, news, and organizational intelligence
  - `lead-generation` — Automated ICP discovery, signal enrichment, and structured prospect lists

## Authentication

- **OAuth (Desktop App):** Open the Exa plugin card and click **Sign in**. To get a copyable OAuth URL for another browser profile, run `/mcp` in Antigravity CLI (`agy`), select `exa`, and choose **Authenticate**.
- **API Key:** Set `EXA_API_KEY` in `~/.gemini/config/antigravity-plugins.keys.json` or run `.\update.ps1 -ExaKey <KEY>` (`./update.sh --exa-key <KEY>`). Keys are validated via `POST https://api.exa.ai/contents {}` (`$0.00`) before writing `mcp_config.json`.
