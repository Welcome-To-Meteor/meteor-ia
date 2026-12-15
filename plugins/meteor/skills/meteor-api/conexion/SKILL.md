---
name: meteor-api-conexion
description: Saber en qué workspace estás, qué permisos trae tu clave y qué herramientas puedes usar, antes de tocar nada.
---

# Orientarse en la cuenta conectada

**Cuándo:** Saber en qué workspace estás, qué permisos trae tu clave y qué herramientas puedes usar, antes de tocar nada.

Cubre 1 herramienta(s) de Meteor (MCP).

## Herramientas

### `met_whoami`

Empieza aquí en una sesión nueva. Devuelve el workspace sobre el que operas, si la key es de prueba o real (`livemode`), sus scopes y sus límites, y —lo que no está en ningún otro lado— el catálogo completo de tools con cuáles tienes disponibles y cuáles no, con el motivo: `missing_scope` (falta el scope que dice `scope`), `not_in_tool_allowlist` o `test_mode_restricted`. Úsalo también cuando una tool que esperabas no aparece o algo falla por permisos: dice qué pedirle al dueño de la cuenta en vez de reintentar a ciegas. No consume Energía.

_Scope:_ `mcp:use`

## Para leer entero

- [Integraciones MCP](https://developers.meteor.com.co/guias/integraciones-mcp.md) — Registra tu propio servidor MCP HTTP y ejecuta sus tools desde tus Mets.
- [Autenticación](https://developers.meteor.com.co/guias/autenticacion.md) — Autentica cada request a la API REST con una API key en el header Authorization Bearer. Cómo crearla, qué scopes darle y cómo mantenerla segura.
- [Apps OAuth de terceros](https://developers.meteor.com.co/guias/oauth-apps.md) — Conecta tu app con autorización del usuario, PKCE S256 y tokens rotativos, sin pedir API keys.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
