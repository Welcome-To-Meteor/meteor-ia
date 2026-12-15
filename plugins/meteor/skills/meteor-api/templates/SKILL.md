---
name: meteor-api-templates
description: Montar un workspace desde una plantilla ya armada en vez de configurarlo pieza por pieza.
---

# Plantillas del marketplace

**Cuándo:** Montar un workspace desde una plantilla ya armada en vez de configurarlo pieza por pieza.

Cubre 3 herramienta(s) de Meteor (Plantillas).

## Herramientas

### `met_list_snapshots`

Lista las plantillas (Snapshots) publicadas en el marketplace, con qué incluye cada una. Cada entrada trae `id` y `slug`, y no son intercambiables: met_get_snapshot pide el `slug` y met_install_snapshot pide el `id`.

_Scope:_ `snapshots:read`

### `met_get_snapshot`

Detalle de una plantilla por su `slug`: qué incluye, qué deberás conectar y vista previa de la guía. Para instalarla hace falta el `id` (UUID) de la misma entrada del catálogo, que es lo que recibe met_install_snapshot.

_Scope:_ `snapshots:read`

### `met_install_snapshot`

Instala una plantilla en el workspace de la key (aditivo, idempotente; todo llega desactivado). Requiere tener acceso a la plantilla (reclamada si es gratis, comprada si es de pago). Devuelve el id de la instalación para seguir su progreso y checklist.

_Scope:_ `snapshots:install`

## Para leer entero

- [Plantillas (Snapshots)](https://developers.meteor.com.co/guias/snapshots.md) — Descubre e instala implementaciones completas (Mets, flujos, colecciones, integraciones) en un workspace con una API key.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
