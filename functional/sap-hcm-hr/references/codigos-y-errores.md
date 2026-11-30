# Códigos HCM y errores frecuentes

Valores y mensajes estándar verificados en un S/4HANA 2023 (`T529U`, `HRP1001`, `T100`). Los textos
dependen del idioma de inicio de sesión.

## Contenido
- Tipos de objeto y relaciones OM
- Estado de ocupación y nómina
- Mensajes frecuentes y dónde mirar

## Tipos de objeto y relaciones OM

Tipos: `O` unidad organizativa, `S` posición, `C` puesto, `P` persona. Relaciones más usadas
(`RSIGN` + `RELAT`, de `OTYPE` a `SCLAS`):

| Relación | Significado |
|---|---|
| S A 008 P | La posición está ocupada por la persona |
| S A 003 O / O B 003 S | La posición pertenece a la unidad / la unidad incluye la posición |
| S B 007 C | La posición está descrita por el puesto |
| S A 002 S / S B 002 S | La posición depende de / supervisa a otra posición |

## Estado de ocupación y nómina

- `PA0000-STAT2`: 3 activo, 0 dado de baja, 1 relación laboral suspendida, 2 pensionista.
- `HRPY_RGDIR-SRTZA`: A resultado actual, P anterior, O antiguo. Para el resultado vigente de un
  período, `SRTZA = 'A'`.

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| PG 186 | Se ha salteado por lo menos un infotipo (autorización) | Autorizaciones de HR del usuario (P_ORGIN) |
| PG 050 | El número de personal no existe (seleccionar medida Contratación) | La persona aún no tiene medida de contratación (`PA0000`) |
| PG 046 | Para el número de personal & no existe registro con la misma clave | Clave del infotipo: subtipo y fechas (`BEGDA`/`ENDDA`) |
| PG 002 | Persona ya contratada | Ya existe `PA0000` con estado activo: usar la medida que corresponda |

Para el texto exacto de un mensaje: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.
