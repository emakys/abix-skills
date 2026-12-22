# 06 · Integración y conectividad

<!-- abix:toc -->
## Contents

- Hasta dónde llega ABIX
- Arquitectura de comunicación
- Servicio de comunicación por proceso ✅
- Conectores y proxies de Colombia ✅
- AIF ✅
- Transacciones de revisión ✅
- Certificados y firma
- Diagnóstico de una excepción de comunicación
- Reportes estatutarios: envío a la autoridad
<!-- /abix:toc -->

## Hasta dónde llega ABIX

ABIX lee tablas y código de SAP (solo lectura). **No llega** a SOAMANAGER, a los monitores de mensajes, a STRUST ni a SAP Integration Suite (CPI). En este subproceso tu papel es: leer lo que sí está en tablas (estado, proceso, servicio, interfaz), decir **qué revisar, dónde y en qué orden**, e interpretar lo que el usuario pegue (logs, mensajes de error, capturas).

## Arquitectura de comunicación

Según la documentación de SAP (confírmala con la guía de instalación del país y release):

- **S/4HANA on-premise o nube privada, escenario clásico**: el eDocument sale por un **proxy SOAP consumidor** (`CO_EDO_*`) configurado en SOAMANAGER (puerto lógico). Llega a **SAP Integration Suite (Cloud Integration)**, donde el paquete de integración de SAP para el país firma, transforma y llama al servicio de la autoridad. La respuesta vuelve por el mismo camino.
- **Escenario con servicio de DRC en la nube**: el proceso usa el servicio de comunicación de la edición en la nube (`EDOPROCESS.SERVICE` = `D` o `X`). El conector es la variante `_CI` (`CL_EDOC_INTF_CONN_CO_CI`).
- **AIF**: algunos países y escenarios procesan los mensajes con Application Interface Framework.
- El antiguo servicio en **BTP Neo** se dio de baja: valida que la arquitectura actual del cliente no dependa de él.

## Servicio de comunicación por proceso ✅

`EDOPROCESS.SERVICE` (dominio `EDOC_COM_SERVICE`):

| Valor | Significado |
|---|---|
| vacío | Sin integración de servicio en la nube (proxy SOAP propio, AIF o PI) |
| `D` | Edición en la nube: integración estándar |
| `X` | Edición en la nube: escenarios de cambio Peppol o por país/región |

```sql
SELECT PROCESS, REF_PROCESS, SERVICE FROM EDOPROCESS WHERE PROCESS LIKE 'CO%'
```

`EDOCUMENT.INTERFACE_TYPE`, `INTERFACE_ID` e `INTERFACE_GUID` dicen por dónde salió cada documento.

## Conectores y proxies de Colombia ✅

- **Conectores**: `CL_EDOC_INTF_CONN_CO` (proxy SOAP) y `CL_EDOC_INTF_CONN_CO_CI` (Integration Suite / edición en la nube). Genérico: `CL_EDOC_INTF_CONN_STANDARD`, `CL_EDOC_INTF_CONN_EXT`.
- **Proxies consumidores** (clases `CO_EDO_*`):

| Proxy | Uso |
|---|---|
| `CO_EDO_CO_INVOICE_V1_0`, `CO_EDO_CO_INVOICE_V1_1` | Envío de factura |
| `CO_EDO_CO_CREDIT_NOTE_V1_0`, `_V1_1`, `CO_EDO_CO_DEBIT_NOTE_V1_0`, `_V1_1` | Notas crédito y débito |
| `CO_EDO_CO_GET_STATUS_V1_0`, `CO_EDO_CO21_GET_STATUS_V2_0` | Consulta de estado |
| `CO_EDO_CO_QUERY_RANGES_V1_0`, `CO_EDO_CO21_QUERY_RANGES_V2_0` | Consulta de rangos de numeración autorizados |
| `CO_EDO_CO21_ATTACHMENT_V2_0` | Documento adjunto (AttachedDocument) |
| `CO_EDO_CO21_SUBSQNTDOC_V1_0` | Eventos (documentos subsiguientes) |
| `CO_EDO_CO21_SEND_PAYROLL`, `CO_EDO_CO21_RECEIVE_PAYROLL`, `CO_EDO_CO21_GET_PAYROLL_STATUS` | Nómina electrónica |

Cada proxy necesita su **puerto lógico** en SOAMANAGER. Proxy sin puerto (o con el puerto apuntando a otro tenant) = excepción de comunicación.

```sql
SELECT CLSNAME FROM SEOCLASS WHERE CLSNAME LIKE 'CO_EDO_CO%'
```

## AIF ✅

Tablas `EDOAIFIDXREQ` y `EDOAIFIDXRES` (índices de pedido y respuesta), BAdI `EDOC_AIF` (`IF_EDOC_AIF`) y transacción `/AIF/ERR` (monitor de errores de AIF). Si el país usa AIF, los errores de transformación aparecen ahí y no en SRT.

## Transacciones de revisión ✅

| Transacción | Para qué |
|---|---|
| `SOAMANAGER` | Puertos lógicos de los proxies consumidores (URL, autenticación, certificado) |
| `SRT_MONI` | Monitor de mensajes de servicios web en el backend |
| `SRT_UTIL` | Registro de errores y trazas de servicios web |
| `SXMB_MONI` / `SXI_MONITOR` | Monitor de mensajes XI/PI (si el escenario pasa por PI) |
| `SM59` | Destinos HTTP o RFC |
| `STRUST` | Certificados y PSE (cliente SSL, firma) |
| `/AIF/ERR` | Errores de AIF |
| `EDOC_COCKPIT`, `EDOC_BACKGROUND` | Reenviar, consultar estado, procesamiento masivo |

## Certificados y firma

- **Canal SSL** entre S/4 e Integration Suite: certificado del servidor en el PSE cliente SSL (`STRUST`) y autenticación del puerto lógico (usuario técnico o certificado de cliente).
- **Firma del documento** (XAdES en Colombia, con certificado de un proveedor autorizado por la DIAN): en el escenario con Integration Suite se configura en el tenant (almacén de claves del paquete de integración), no en S/4. Un certificado vencido produce rechazos de firma o fallos de comunicación.
- Revisa vencimientos antes de cada fin de año y antes de renovar la resolución de numeración.

## Diagnóstico de una excepción de comunicación

Síntoma: estado `COMM_EXC` (o el documento queda en `SIGNED`/`SEND_REQ` sin avanzar).

1. **Datos en SAP** (ABIX los lee): proceso, `INTERFACE_ID`, `INTERFACE_TYPE`, servicio del proceso, último paso (`LAST_PROCSTEP`) e historial.
2. **Mensaje en el backend**: `SRT_MONI` (o `SXMB_MONI` / `/AIF/ERR` según el escenario). ¿Salió el mensaje? ¿Con qué error HTTP?
3. **Puerto lógico** del proxy en `SOAMANAGER`: existe, URL correcta, autenticación válida.
4. **Certificados** en `STRUST`: cadena del servidor, vigencia.
5. **Integration Suite**: monitor de procesamiento de mensajes del tenant (lo revisa el usuario). Errores de mapeo, firma o respuesta de la autoridad.
6. **Autoridad**: servicio caído o rechazo de autenticación (habilitación del software, PIN, ambiente de pruebas o producción).
7. Corregido el canal, **reenvía** desde `EDOC_COCKPIT`. No cambies el estado por tabla.

Errores frecuentes y su lectura:

| Error | Dónde mirar |
|---|---|
| HTTP 401 / 403 | Autenticación del puerto lógico o del tenant |
| HTTP 404 | URL del puerto lógico (endpoint del paquete de integración) |
| HTTP 500 con detalle de mapeo | Paquete de integración: versión del contenido o datos del documento |
| SSL handshake | `STRUST`: certificado del servidor no confiable o vencido |
| Timeout | Red, proxy corporativo, disponibilidad del servicio |

## Reportes estatutarios: envío a la autoridad

Los reportes SRF pueden enviarse electrónicamente si el país lo soporta. Estados `SUI`, `STG`, `SOK`, `SDE`, `SGF` (`references/01`). `SRF_RUNTIME 012` ("En este sistema no está configurado el envío de archivos") indica que falta la configuración de envío. BAdI `SRF_AFTER_COMM_RESPONSE` para reaccionar a la respuesta. En Colombia, los medios magnéticos se suelen generar en SAP y presentar por los servicios de la DIAN fuera del sistema: confirma con el cliente cómo los presenta.
