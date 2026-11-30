# Códigos MM y errores frecuentes

Valores de dominio y mensajes estándar verificados en un S/4HANA 2023 (DD07T, T163Y, T100). Los textos
dependen del idioma de inicio de sesión.

## Contenido
- Historial del pedido (VGABE)
- Estado de la factura (RBSTAT)
- Tipo de posición (PSTYP) e imputación (KNTTP)
- Mensajes frecuentes y dónde mirar

## Historial del pedido (VGABE)

| VGABE | Operación |
|---|---|
| 1 | Entrada de mercancías |
| 2 | Recepción de factura |
| 3 | Cargo posterior |
| 4 | Anticipo |
| 6 | Salida de mercancías para traslado |
| 8 | Entrega por traslado |
| 9 | Hoja de entrada de servicios |
| P | Entrada preliminar de factura |

## Estado de la factura (RBSTAT)

| RBSTAT | Estado |
|---|---|
| 5 | Contabilizada |
| 4 | Correcta (contabilizada, no concluida) |
| A / B | Entrada preliminar / entrada preliminar completa |
| 3 | Errónea |
| 2 | Borrada |

## Tipo de posición (PSTYP) e imputación (KNTTP)

| PSTYP | Tipo | Letra en español (`EPSTP`) |
|---|---|---|
| 0 | Normal | (vacía) |
| 2 | Consignación | C |
| 3 | Subcontratación | L |
| 7 | Traslado | V |
| 9 | Servicio | F |

La letra cambia con el idioma (en inglés consignación es K, traslado U, servicio D): en consultas y
lógica usar `PSTYP`. Texto: `SELECT PSTYP, EPSTP, PTEXT FROM T163Y WHERE SPRAS = '{idioma}'`.

Imputación estándar (`KNTTP`): K centro de coste, F orden, P proyecto, A activo fijo. Cada sistema
puede definir otras: `SELECT KNTTP, KNTTX FROM T163I WHERE SPRAS = '{idioma}'`.

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| M7 021 | & por debajo de & & & | Falta de stock: MARD/MCHB del material, centro y almacén; stock especial (`SOBKZ`) |
| M7 053 | Sólo es posible contabilizar en los períodos &1 y &2 de la sociedad &3 | Período MM (`MARV`, transacción MMPV) y período FI (OB52) |
| M7 090 | Datos de contabilidad aún no actualizados para material & & | Vista de contabilidad (MBEW) del material en ese centro |
| M8 534 | Saldo distinto de cero: & Debe: & Haber: & | Cantidades/importes de MIRO contra EKBE (`VGABE` 1 y 2), tolerancias |

Para otro mensaje: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.
