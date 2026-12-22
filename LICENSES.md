# Licencias de las skills

Este repositorio reúne skills de tres orígenes. Cada skill de terceros lleva su propio archivo
`LICENSE` en su carpeta, y ABIX Studio lo descarga junto con la skill.

| Origen | Licencia | Skills | Qué exige al distribuirlas |
|---|---|---|---|
| [secondsky/sap-skills](https://github.com/secondsky/sap-skills) (Eduard Jiglau, sap-ai-skills.com) | GPL-3.0 | 32: todas las de `core/`, `btp/`, `ui/`, `data/`, y `tooling/sap-api-style`, `tooling/sap-hana-cli` | Texto de la licencia junto a la skill, autoría original intacta, cambios marcados y distribuidos también bajo GPL-3.0 |
| [likweitan/abap-skills](https://github.com/likweitan/abap-skills) (Lik Wei) | MIT | 4: `tooling/sap-abap-cloud`, `tooling/sap-abap-cloud-migration`, `tooling/sap-atc-cloudification`, `tooling/sap-badi-enhancement` | Aviso de copyright y de permiso junto a la skill |
| ABIX Studio | Propia (no GPL) | 20: todas las de `functional/`, y `tooling/abix-studio`, `tooling/sap-adobe-forms`, `tooling/sap-brfplus`, `tooling/sap-clean-core`, `tooling/sap-drc`, `tooling/sap-mcp-tools` | — |

## Cambios de ABIX sobre las skills GPL-3.0

Sobre las 32 skills de secondsky, ABIX cambia la `description` del frontmatter (español, frases de
activación) y agrega secciones propias marcadas con `<!-- ABIX … -->`. Cada `SKILL.md` lo declara en
`metadata.abix_modifications`. Esos cambios se distribuyen bajo la misma GPL-3.0.

## Skills mantenidas por ABIX (NO sincronizar)

`core/sap-abap-cds` y `core/sap-sqlscript` se reestructuraron el 30-nov-2026 (secciones movidas a
`references/` para bajar de 500 líneas, bloques de código corregidos, agentes y comandos inexistentes
quitados). Desde entonces las mantiene ABIX: **no se sincronizan con secondsky**, porque el sync deshace
la reestructuración. Siguen siendo GPL-3.0 (obra derivada) y lo declaran en `plugin.json` (`abix_fork`).
Si secondsky publica una mejora útil, se incorpora a mano.

## Al sincronizar con los orígenes

El sync reemplaza `SKILL.md`. Después de cada sync, correr:

```
node evals/apply-licenses.mjs <gpl-3.0.txt> <mit-likweitan.txt>
```

Rehace los `LICENSE` y el aviso de modificación, y no duplica nada si se corre dos veces. Después,
`node evals/apply-descriptions.mjs` (descripciones en español), `node evals/fix-dead-skill-links.mjs`, `node evals/apply-abix-blocks.mjs` y `node evals/add-reference-tocs.mjs core tooling ui`.
El texto oficial de la GPL-3.0 está en https://www.gnu.org/licenses/gpl-3.0.txt y el MIT de
likweitan en https://raw.githubusercontent.com/likweitan/abap-skills/main/LICENSE.

Una skill nueva tomada de un tercero debe declarar `repository` en su `plugin.json`: así la
reconoce el script.
