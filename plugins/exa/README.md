# Exa Search Plugin for Antigravity

Exa is an AI-native search and content retrieval engine built specifically for LLMs and autonomous agents. Unlike traditional keyword search engines, Exa understands semantic queries, extracts clean Markdown content from any URL, and runs multi-step autonomous research agents.

## What's Included

- **MCP Server (`v3.5.1`)** — Connects Antigravity to Exa's semantic search (`web_search_exa`), clean URL content extraction (`web_fetch_exa`), and autonomous deep research agent (`agent_run`) via direct local `exa-mcp-server/dist/stdio.cjs` (optional `web_search_advanced_exa` supported via Exa MCP URL/config)
- **Skills (5 Included — synced to `exa-labs/agent-skills`)**:
  - `exa-search` — Precision semantic web search with domain, category, and freshness filters
  - `exa-contents` — High-fidelity full-text, highlights, and subpage extraction from target URLs
  - `build-with-exa` — Architect applications and agent pipelines using Exa APIs and SDKs
  - `company-research` — Deep competitor analysis, financials, news, and organizational intelligence
  - `lead-generation` — Automated ICP discovery, signal enrichment, and structured prospect lists

## Available Tools

### web_search_exa
Performs semantic and neural web searches with real-time content extraction.

### web_fetch_exa
Crawls and extracts clean, LLM-ready Markdown text and metadata from one or more URLs.

### agent_run
Dispatches an autonomous multi-step research agent to investigate complex topics and synthesize verified citations.

## Usage Examples

- "Search the web using Exa for recent CVEs affecting JWT authentication libraries"
- "Fetch the clean Markdown content of this documentation page with Exa"
- "Run a deep competitive research report on cloud security posture management startups"
