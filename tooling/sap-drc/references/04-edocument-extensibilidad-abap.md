# 04 · eDocument: extensibilidad ABAP (BAdIs)

<!-- abix:toc -->
## Contents

- Regla de oro
- BAdIs del spot ES_EDOCUMENT ✅
- Otras BAdIs útiles ✅
- Filtros ✅
- Firmas verificadas ✅
- CL_EDOC_SOURCE ✅
- Plantilla: implementación de EDOC_ADAPTOR
- Cómo encontrar la estructura de salida
- Despliegue en ABIX + SE19
- Implementaciones existentes
<!-- /abix:toc -->

## Regla de oro

Las clases de mapeo de SAP (`CL_EDOC_MAP_*`), las clases de país (`CL_EDOCUMENT_*`) y los conectores (`CL_EDOC_INTF_CONN_*`) **no se modifican**. Todo ajuste va por BAdI, en una clase Z propia, con filtro de país.

## BAdIs del spot ES_EDOCUMENT ✅

Spot `ES_EDOCUMENT` (paquete `GLO-EDO`):

| BAdI | Interfaz | Métodos | Para qué |
|---|---|---|---|
| `EDOC_ADAPTOR` | `IF_EDOC_ADAPTOR` | `IS_RELEVANT`, `CHANGE_EDOCUMENT_TYPE`, `GET_VARIABLE_KEY`, `SET_OUTPUT_DATA`, `SET_VALUE_MAPPING`, `SET_FIX_VALUES`, `RESTRICT_CANCEL`, `CHANGE_FORM` | **La principal**: relevancia, tipo, numeración, contenido del XML, mapeo de valores |
| `EDOC_CUSTOM_FIELDS` | `IF_EDOC_CUSTOM_FIELDS` | `FILL_EDOC_CUSTOM_FIELDS`, `FILL_EDOC_LOCAL_CUSTOM_FIELDS` | Campos propios en el eDocument (para el cockpit) |
| `EDOC_INTERFACE_CONNECTOR` | `IF_EDOC_INTERFACE_CONNECTOR` | `TRIGGER`, `CANCEL`, `RESUBMIT`, `PREPARE_MESSAGES`, `PULL_MESSAGES`, `PULL_REQUEST`, `PREPARE_PULL_REQUEST`, `COMMUNICATE_ACTION`, `GET_EDOCUMENT`, `DISPLAY_EDOCUMENT`, `DOWNLOAD_XML`, `DELETE_REQUEST`, `CLEAN_UP_MESSAGES`, `NAVIGATE_TO_MONITOR` | Cómo se comunica el eDocument (lo implementa SAP por país; un conector propio solo para integraciones no estándar) |
| `EDOC_PARTNER_CONNECTOR` | `IF_EDOC_PARTNER_CONNECTOR` | `TRIGGER`, `CHANGE_EMAIL_TO_CUSTOMER` | Envío al cliente (correo con XML/PDF) |

## Otras BAdIs útiles ✅

| BAdI | Interfaz | Métodos / uso |
|---|---|---|
| `EDOCUMENT_INT_CONN_EXT` (spot propio) | `IF_EDOCUMENT_INT_CONN_EXT` | `GET_SOURCE_DATA`, `TRIGGER`, `PREPARE_MESSAGES`, `PULL_MESSAGES`, `DISPLAY_EDOCUMENT`, `CLEAN_UP_MESSAGES` |
| `EDOC_INCOM_DATA` (`ES_EDOC_INCOMING`) | `IF_EDOC_INCOM_DATA` | `DETERMINE_COMPANY_CODE`, `DETERMINE_EDOC_GUID`, `DETERMINE_SOLUTION` (documentos recibidos) |
| `EDOC_INCOM_CONNECTOR` (`ES_EDOC_INCOMING`) | `IF_EDOC_INCOM_CONNECTOR` | Conector de recibidos |
| `EDOC_AUTO_PROCESS` | `IF_EDOC_AUTO_PROCESS_BADI` | Procesamiento automático |
| `EDOCUMENT_BASE_EXT`, `EDOCUMENT_MESSAGE_EXT` | `IF_EDOCUMENT_BASE_EXT`, `IF_EDOCUMENT_MESSAGE_EXT` | Extensiones del núcleo |
| `EDOC_ADAPTOR_CLOUD`, `EDOC_CUSTOM_FIELDS_CLOUD` (`ES_EDOCUMENT_CLOUD`) | `IF_EDOC_ADAPTOR_CLOUD`, … | Variantes para la edición en la nube |

Colombia tiene además el spot `ES_EDOCUMENT_CO_STLMT` (liquidaciones). Lista completa del sistema:

```sql
SELECT BADI_NAME, INTERFACE_NAME FROM BADI_MAIN WHERE BADI_NAME LIKE 'EDOC%'
SELECT BADI_NAME, ENHSPOTNAME FROM BADI_SPOT WHERE ENHSPOTNAME LIKE 'ES_EDOC%'
```

## Filtros ✅

Tabla `BADI_FILTER` (`BADI_NAME`, `FILTER_NAME`, `TYPE`):

| BAdI | Filtros |
|---|---|
| `EDOC_ADAPTOR` | `COUNTRY`, `GENERIC_FILTER` |
| `EDOC_INTERFACE_CONNECTOR` | `COUNTRY`, `GENERIC_FILTER`, `INTERFACE_TYPE` |
| `EDOC_PARTNER_CONNECTOR` | `COUNTRY`, `GENERIC_FILTER` |
| `EDOC_CUSTOM_FIELDS` | `PROCESS` |
| `EDOC_INCOM_DATA` | `COUNTRY` |
| `EDOC_INCOM_CONNECTOR` | `SOLUTION` |
| `EDOCUMENT_INT_CONN_EXT`, `EDOCUMENT_BASE_EXT`, `EDOCUMENT_MESSAGE_EXT` | `COUNTRY` |

**Siempre** pon el filtro de país (`COUNTRY = CO`) en la implementación; sin él, el código corre para todos los países que usan eDocument.

## Firmas verificadas ✅

`IF_EDOC_ADAPTOR` (incluye `IF_BADI_INTERFACE`):

```abap
METHODS is_relevant
  IMPORTING io_source      TYPE REF TO cl_edoc_source
  CHANGING  cx_relevant    TYPE abap_bool.
METHODS set_output_data
  IMPORTING iv_edoc_guid       TYPE edoc_guid OPTIONAL
            iv_edoc_type       TYPE edoc_type OPTIONAL
            iv_interface_id    TYPE edoc_interface_id OPTIONAL
            io_source          TYPE REF TO cl_edoc_source OPTIONAL
            is_additional_info TYPE any OPTIONAL
  CHANGING  cs_output_data     TYPE any
  RAISING   cx_edocument.
METHODS get_variable_key
  IMPORTING io_source    TYPE REF TO cl_edoc_source
            iv_edoc_type TYPE edoc_type
  CHANGING  value(cv_varkey) TYPE edoc_varkey.
METHODS change_edocument_type
  IMPORTING io_source    TYPE REF TO cl_edoc_source
  CHANGING  cv_edoc_type TYPE edoc_type.
METHODS set_value_mapping
  CHANGING  ct_value_mapping TYPE edoc_value_mapping_tab.   " VMAPNAME, EXT_VALUE, INT_VALUE
METHODS set_fix_values
  CHANGING  ct_fix_values TYPE edoc_fix_value_tab.          " FIXVALUENAME, FIELDVALUE
METHODS restrict_cancel DEFAULT IGNORE
  IMPORTING is_edocument TYPE edocument
            io_source    TYPE REF TO cl_edoc_source
  CHANGING  cv_restrict  TYPE abap_bool.
METHODS change_form DEFAULT IGNORE
  IMPORTING is_edocument TYPE edocument OPTIONAL
  CHANGING  cv_form_name TYPE fpwbformname.
```

`IF_EDOC_CUSTOM_FIELDS`:

```abap
METHODS fill_edoc_custom_fields
  IMPORTING iv_process_status TYPE edoc_status
            is_source_data    TYPE any
            is_edocument      TYPE edocument
  CHANGING  cs_ci_edocument   TYPE any.
METHODS fill_edoc_local_custom_fields
  IMPORTING iv_process_status    TYPE edoc_status
            is_source_data       TYPE any
            is_edocument         TYPE edocument
            is_edocument_local   TYPE any
  CHANGING  cs_ci_edocument_local TYPE any.
```

Para las demás interfaces, léelas (`ReadInterface` en modo REPO, `GetInterface` en modo SAP) antes de escribir la clase. **No agregues ni renombres parámetros.**

## CL_EDOC_SOURCE ✅

Es el documento fuente que reciben casi todos los métodos. Métodos públicos útiles: `GET_DATA`, `GET_HEADER`, `GET_FI_DATA`, `GET_PARTNER`, `GET_CUSTOMER`, `GET_SUPPLIER`, `GET_LOCATION`, `GET_POSTING_DATE`, `GET_BLART`, `READ_TEXT`, `IS_CANCELLED`, `IS_CANCELLATION`, `GET_REVERSED_SOURCE_KEY`, `GET_SOURCE_CREATED_BY`, `DETERMINE_EDOC_TYPE`. Subclases por tipo de fuente ✅ (`SEOMETAREL`, `RELTYPE = '2'`): `CL_EDOC_SOURCE_SD` (facturas SD), `CL_EDOC_SOURCE_FI_INVOICE` (documentos FI), `CL_EDOC_SOURCE_CI_DOCUMENT` (facturación convergente), `CL_EDOC_SOURCE_FICA_DOCUMENT`, `CL_EDOC_SOURCE_STLMT` (liquidaciones), `CL_EDOC_SOURCE_FILE` (recibidos), `CL_EDOC_SOURCE_INVOICE_VERIF`, `CL_EDOC_SOURCE_DELIVERY`, `CL_EDOC_SOURCE_GOODS_MOVEMENT`, `CL_EDOC_SOURCE_PURCH_ORD`, entre otras. Para datos específicos haz `CAST` a la subclase después de comprobar el tipo (`IS INSTANCE OF`). Lee la firma de cada método antes de usarlo.

## Plantilla: implementación de EDOC_ADAPTOR

Esqueleto que compila: los métodos sin `DEFAULT IGNORE` deben existir aunque estén vacíos. Lo que va dentro de `set_output_data` depende de la estructura del mensaje (ver la sección siguiente). No inventes nombres de componentes.

```abap
CLASS zcl_edoc_adaptor_co DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_edoc_adaptor.
ENDCLASS.

CLASS zcl_edoc_adaptor_co IMPLEMENTATION.

  METHOD if_edoc_adaptor~is_relevant.
    " Sin cambios: no se toca cx_relevant y queda la decisión estándar.
  ENDMETHOD.

  METHOD if_edoc_adaptor~change_edocument_type.
  ENDMETHOD.

  METHOD if_edoc_adaptor~get_variable_key.
  ENDMETHOD.

  METHOD if_edoc_adaptor~set_output_data.
    " Solo el mensaje que interesa (IDs de interfaz en EDOMAPCLASSDET / EDOINT).
    CHECK iv_interface_id = 'CO_INVOICE_TRANSM'.

    " Ruta del componente confirmada leyendo la clase de mapeo y el tipo del proxy.
    ASSIGN COMPONENT '<COMPONENTE>' OF STRUCTURE cs_output_data TO FIELD-SYMBOL(<lv_target>).
    IF sy-subrc <> 0.
      RETURN.  " la estructura no es la esperada: no romper el envío
    ENDIF.
    " <lv_target> = ... (dato leído de io_source)
  ENDMETHOD.

  METHOD if_edoc_adaptor~set_value_mapping.
  ENDMETHOD.

  METHOD if_edoc_adaptor~set_fix_values.
  ENDMETHOD.

ENDCLASS.
```

Reglas del código:

- Comprueba `sy-subrc` en cada `ASSIGN` y no lances excepciones por datos opcionales: una excepción en `SET_OUTPUT_DATA` deja el eDocument en error.
- En Colombia (UBL 2.1), un tag obligatorio vacío provoca rechazo de la DIAN: si llenas un campo obligatorio, valida que el valor no quede vacío.
- Nada de `COMMIT WORK` ni actualizaciones de base de datos dentro de la BAdI.

## Cómo encontrar la estructura de salida

`CS_OUTPUT_DATA` es `TYPE ANY`: su tipo real es la estructura del proxy del mensaje.

1. Interfaz y clase de mapeo:
   `SELECT INTERFACE_ID, EDOC_TYPE, SOURCE_TYPE, MAPPING_CLASS FROM EDOMAPCLASSDET WHERE PROCESS = 'COINV'`
2. Lee la clase de mapeo (`ReadClass CL_EDOC_MAP_CO_SD_UBL_21`) y busca el tipo de la estructura que llena y los nombres de sus componentes.
3. Para mapeo de valores, busca en la clase de mapeo los nombres de mapeo de valores (`VMAPNAME`) que usa. Esos son los que tiene sentido llenar en `SET_VALUE_MAPPING`.
4. Escribe la ruta del componente (`ASSIGN COMPONENT`) solo después de confirmarla.

## Despliegue en ABIX + SE19

Camino recomendado: **`/drc badi EDOC_ADAPTOR CO <necesidad>`** (`references/07`): ABIX lee la interfaz real y las implementaciones existentes y revisa por código la clase escrita. A mano:


1. Escribe la clase en el repositorio del workspace (`zcl_edoc_adaptor_co.clas.abap` + `.clas.xml`).
2. El usuario la despliega con el botón de ABIX (crea, sube y activa la clase).
3. **La implementación de BAdI no la crea ABIX** (el conector solo lee enhancements). Dile al usuario que la cree en **SE19** con estos datos exactos:
   - Spot: `ES_EDOCUMENT`
   - Implementación de enhancement: nombre Z que elija (p. ej. `ZEI_EDOC_ADAPTOR_CO`), en un paquete transportable
   - Implementación de BAdI: `ZBI_EDOC_ADAPTOR_CO` para la BAdI `EDOC_ADAPTOR`
   - Clase: `ZCL_EDOC_ADAPTOR_CO`
   - Filtro: `COUNTRY = CO`
   - Activarla
4. Prueba: reprocesa un eDocument en `EDOC_COCKPIT` (en DEV/QAS) y revisa el XML generado.

## Implementaciones existentes

Antes de crear una, mira si el cliente ya tiene:

```sql
SELECT BADI_IMPL, ENHNAME, ACTIVE FROM BADIIMPL_ENH WHERE BADI_NAME = 'EDOC_ADAPTOR'
```

Después lee la clase y los filtros con `GetEnhancementImpl` (por el `ENHNAME`). `EDOC_ADAPTOR` es de uso múltiple (`BADI_MAIN.SINGLE_USE` vacío) ✅: dos implementaciones activas con el mismo filtro corren las dos, en un orden que no controlas.
