# Códigos QM y errores frecuentes

Valores estándar verificados en un S/4HANA 2023 (`TQ30T`, `TQ31T`, `TQ15T`, `TQ80_T`, `T100`). Los
textos dependen del idioma; cada sistema puede agregar tipos y orígenes propios: leerlos con las
consultas de `consultas-verificadas.md`.

## Contenido
- Orígenes de lote y tipos de inspección
- Tipos de catálogo
- Tipos de aviso
- Mensajes frecuentes y dónde mirar

## Orígenes de lote y tipos de inspección

| Origen (`HERKUNFT`) | Texto | Tipo de inspección estándar (`ART`) |
|---|---|---|
| 01 | Entrada de mercancías | 01 Inspección de entrada en EM para pedido |
| 03 | Producción | 03 Inspección intermedia para orden de producción |
| 04 | Entrada de mercancías de producción | 04 Inspección en EM desde producción |
| 05 | Otra entrada de mercancías | 05 Inspección en otras entradas de mercancía |
| 08 | Traslado | 08 Inspección en traslado |
| 89 | Otros | 89 Inspección de otro tipo |

## Tipos de catálogo

| Catálogo | Uso |
|---|---|
| 1 | Atributos de la característica |
| 2 | Medidas |
| 3 | Decisiones de empleo |
| 5 | Causas |
| 8 | Acciones |
| 9 | Clases de defecto |
| D | Codificación |
| E | Ubicaciones de defecto |

## Tipos de aviso

Calidad: Q1 reclamación de clientes, Q2 notificación de defectos a proveedor, Q3 aviso interno.
Mantenimiento (misma tabla `QMEL`): M1 solicitud, M2 aviso de avería, M3 aviso de actividad.
Texto en `TQ80_T` (`QMART`, `QMARTX`, idioma `SPRAS`).

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| QA 027 | El lote de inspección & está en tratamiento. No es posible modificar | Bloqueo por otro usuario (SM12) |
| QA 058 | No es posible crear lote de inspección por motivo de defecto | Origen y tipo de inspección del aviso |
| QA 068 | No es posible el traslado de cantidades para lote de inspección &1 | Stock en calidad, decisión de empleo y movimientos del lote |

Otros casos frecuentes:

| Síntoma | Revisar |
|---|---|
| No se crea el lote en la entrada de mercancías | `QMAT` (tipo 01 activo para el material y centro) |
| El stock queda en control de calidad | Falta la decisión de empleo (`QAVE`) o el traslado de cantidades |
| No se puede cerrar el lote | Características sin valorar (`QAMR-MBEWERTG`) |

Para el texto exacto de un mensaje: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.
