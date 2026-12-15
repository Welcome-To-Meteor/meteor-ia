# Meteor IA MCP server

Remote [Model Context Protocol](https://modelcontextprotocol.io) server for **Meteor IA**: the official WhatsApp Business API, a CRM and AI agents (Mets) in one workspace.

Connect GitHub Copilot, VS Code, Claude, ChatGPT, Cursor, Codex or your own agent, and let it work in your Meteor workspace:

- **Operate:** reply to WhatsApp conversations, search and update CRM contacts, schedule reminders and run Mets.
- **Build:** create Mets, build and publish flows, schedule automations and create collections.

The server is hosted by Meteor. There is nothing to install or run locally. This folder holds its documentation; the server source code is not public.

| | |
|---|---|
| Endpoint | `https://api.met.meteor.com.co/api/v1/mcp` |
| Transport | Streamable HTTP |
| Authentication | Sign in with Meteor (OAuth 2.1), or a `met_` API key with the `mcp:use` scope |
| Registry name | `co.com.meteor/meteor` |
| Docs | https://developers.meteor.com.co/mcp.html |

## Requirements

A Meteor account and workspace. Sign up at https://meteor.com.co.

## Configure

Every client uses the same address and signs in with Meteor: you do not create or paste an API key. When the client asks, sign in and approve the permissions.

### GitHub Copilot in VS Code

From the terminal:

```bash
code --add-mcp '{"name":"met","type":"http","url":"https://api.met.meteor.com.co/api/v1/mcp"}'
```

Or add it to `.vscode/mcp.json`:

```json
{
  "servers": {
    "met": {
      "type": "http",
      "url": "https://api.met.meteor.com.co/api/v1/mcp"
    }
  }
}
```

Then open Copilot Chat in **Agent** mode, start the `met` server and sign in with Meteor when VS Code asks.

### Claude Code

```bash
claude mcp add --transport http --scope user met https://api.met.meteor.com.co/api/v1/mcp
claude mcp login met
```

### Codex

```bash
codex mcp add met --url https://api.met.meteor.com.co/api/v1/mcp
codex mcp login met
```

### Cursor

In `.cursor/mcp.json` (project) or the global file:

```json
{
  "mcpServers": {
    "met": { "url": "https://api.met.meteor.com.co/api/v1/mcp" }
  }
}
```

### Claude Desktop and claude.ai

Settings → Connectors → Add custom connector. Name it `Met` and paste `https://api.met.meteor.com.co/api/v1/mcp`.

### Your own agent (API key)

Send a `met_` API key with the `mcp:use` scope as a bearer token:

```
Authorization: Bearer met_...
```

Create keys in Meteor under Settings → Developers.

### Several workspaces

Give each connection its own name, for example `met-my-company`. Each one signs in separately and stays on its workspace.

## Use

Ask your assistant in plain language, for example:

- "Show me the WhatsApp conversations waiting for a reply today and draft the answers."
- "Find the contact with phone +57 300 000 0000 and add the tag `vip`."
- "Create a reminder to follow up with this customer next Monday."
- "Build a flow that greets new WhatsApp contacts and asks what they need."

The tools you see depend on the scopes granted to the connection. Anything without its own tool is reachable through generic tools that call the public Meteor API, except operations excluded on purpose (secrets, binary files, partner endpoints, AI media generation and bulk contact deletion).

## How authentication works

Without credentials the server answers `401` with `WWW-Authenticate`, and the client follows standard OAuth discovery (`/.well-known/oauth-protected-resource` → authorization server → dynamic client registration). The person signs in to Meteor, reviews the permissions and approves them. The token is bound to the workspace where they are signed in, renews itself and can be revoked in Settings → Developers → OAuth apps → Authorized apps.

## Support

- Documentation: https://developers.meteor.com.co/mcp.html
- Changelog: https://developers.meteor.com.co
- Contact: producto@meteor.com.co
