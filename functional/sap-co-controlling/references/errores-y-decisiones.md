# Errores CO frecuentes y decisiones

Mensajes estándar verificados en un S/4HANA 2023 (`T100`). Los textos dependen del idioma de inicio de sesión.

## Contenido
- Mensajes frecuentes y dónde mirar
- Liquidación de órdenes
- Reparto o distribución
- Tipo de orden

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| KI 235 | La cuenta & requiere una imputación relevante para la sociedad CO | La cuenta es clase de coste y falta el objeto CO (centro de coste, orden, PEP); o imputación por defecto (OKB9) |
| KI 248 | La cuenta & requiere una imputación real relevante p. contabilidad de costes | Se imputó solo a un objeto estadístico; falta un objeto real |
| KI 100 | Objeto imputación CO pertenece a sociedad &3 y no a &4 | Centro de coste u orden de otra sociedad (`CSKS-BUKRS`, `AUFK-BUKRS`) |
| KO 141 | Gestión de órdenes no activa en la sociedad CO | Activación de componentes del área de controlling (OKKP) |
| KD 506 | Defina una clase de coste de liquidación para el tipo de receptor & | Esquema de imputación (OKO6) y perfil de liquidación (OKO7) |

Para un mensaje que no esté en la tabla:
`SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.

## Liquidación de órdenes

1. La orden tiene regla de liquidación (`COBRB` por el `OBJNR` de `AUFK`).
2. El receptor es válido y está abierto en el período (centro de coste no bloqueado, PEP liberado).
3. El perfil de liquidación (OKO7) permite ese tipo de receptor y su esquema de imputación (OKO6)
   asigna una clase de coste secundaria (KD 506 si falta).
4. Después de liquidar, la orden muestra movimientos `VRGNG = 'KOAO'` en ACDOCA.

## Reparto o distribución

| Criterio | Reparto (`RKIU`) | Distribución (`RKIV`) |
|---|---|---|
| Clase de coste en el receptor | Secundaria (categoría 42) | La primaria original |
| Detalle de origen en el receptor | Se pierde | Se conserva |
| Uso típico | Gastos generales agregados | Cuando el receptor necesita ver la cuenta original |
| Ciclos | `T811C` (cabecera), `T811S` (segmentos) | igual |

## Tipo de orden

- Clase de orden (`AUTYP`): 01 orden interna CO, 10 orden de fabricación, 30 orden de mantenimiento.
- El tipo de orden (`AUART`, texto en `T003P`) define numeración, perfil de liquidación, perfil
  presupuestario y estadística. Una orden estadística no recibe costes reales: los reales van al
  objeto real de la imputación.
