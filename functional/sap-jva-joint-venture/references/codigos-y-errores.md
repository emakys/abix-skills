# Errores JVA frecuentes

Mensajes estándar verificados en un S/4HANA 2023 (`T100`, clase `GJ`). Los textos dependen del idioma.

## Contenido
- Mensajes frecuentes y dónde mirar
- Casos frecuentes sin número fijo

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| GJ 013 | Falta indicador de recuperación &1 para sociedad &2 | `T8JJ` de la sociedad; `RECID` del objeto de coste |
| GJ 014 / GJ 015 | Indicador de recuperación &1 debe ser no facturable / ha de ser facturable | `T8JJ-XRECR`/`BILLB` y el tipo de contabilización |
| GJ 027 | El elemento PEP no pertenece a una venture | `PRPS-VNAME` vacío o de otra venture |
| GJ 061 | La función CJV & requiere un indicador de recuperación | `RECID` en el objeto o en la contabilización |
| GJ 037 | Sin autorización para actualizar maestro venture en sociedad & | Autorizaciones JV del usuario |

## Casos frecuentes sin número fijo

| Síntoma | Revisar |
|---|---|
| El cutback no reparte a los partners | Grupo de participación vigente a la fecha (`T8JG`), porcentajes (`T8J9C`, suma 100%), partner con `STOPPAY` |
| Coste sin venture en ACDOCA | `VNAME` del objeto de coste (`CSKS`/`PRPS`/`AUFK`) |
| Facturación JIB incorrecta | Indicador de recuperación facturable (`T8JJ`) y tipo de facturación (`ACDOCA-BTYPE`) |

Para el texto exacto de un mensaje: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = 'GJ' AND MSGNR = '{numero}'`.
