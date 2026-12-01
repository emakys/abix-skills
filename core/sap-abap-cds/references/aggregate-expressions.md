# CDS Aggregate Expressions

<!-- ABIX: sección movida desde SKILL.md (límite de 500 líneas). Contenido original de secondsky/sap-skills, GPL-3.0. -->


## Aggregate Functions

```sql
define view Z_AGG_EXAMPLE as select from vbap as i
{
  i.vbeln,
  sum(i.netwr) as TotalAmount,
  avg(i.netwr) as AvgAmount,
  max(i.netwr) as MaxAmount,
  min(i.netwr) as MinAmount,
  count(*) as ItemCount
}
group by i.vbeln
having sum(i.netwr) > 1000
```
