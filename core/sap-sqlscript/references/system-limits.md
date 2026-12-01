# SQLScript System Limits

<!-- ABIX: sección movida desde SKILL.md (límite de 500 líneas). Contenido original de secondsky/sap-skills, GPL-3.0. -->


| Limit | Value |
|-------|-------|
| Table locks per transaction | 16,383 |
| Tables in a statement | 4,095 |
| SQL statement length | 2 GB |
| Procedure size | Bounded by SQL statement length (2 GB) |

> **Note:** Actual limits may vary by HANA version. Consult SAP documentation for version-specific limits.
