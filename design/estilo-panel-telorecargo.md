# Propuesta de estilo para el panel TeLoRecargo

Los paneles de usuario y agente compartirán la identidad de la landing. La pantalla de operación dará prioridad al saldo, la compañía, el monto y el número, con el mismo orden visual desde la selección hasta el comprobante.

## Identidad visual

| Elemento | Propuesta |
| --- | --- |
| Tipografía | Manrope, la fuente de la landing. Texto de 14–16 px y títulos de 24–28 px. Importes con números tabulares para alinearlos en tablas y comprobantes. |
| Fondo y superficies | Fondo azul claro `#F5FAFF`, tarjetas blancas y divisores `#D7E5F1`. |
| Texto | Azul marino `#08385F` para títulos y contenido principal. Azul grisáceo `#526F86` para texto auxiliar. |
| Acciones | Azul `#005D9C` con texto blanco para la acción primaria. Celeste `#38B6FF` con texto marino para acentos y selecciones. |
| Formas y espacio | Campos y botones con radio de 10 px, tarjetas con radio de 14 px y espaciado en múltiplos de 4 px. |
| Estados | Verde para operaciones aprobadas, ámbar para pendientes y rojo para fallidas. Cada estado lleva un texto visible. |

## Componentes y pantallas

| Pantalla | Tratamiento |
| --- | --- |
| Inicio | Saldo en lugar visible y accesos a Recargas, Paquetes e Historial. Mostrar las operaciones recientes con importe, compañía y estado. |
| Recargas y paquetes | Tarjetas de compañía con nombre y logotipo. La opción elegida muestra precio, vigencia y beneficios. Corazón para Favoritos y flechas para Comparar, siempre con tooltip y estado visible. |
| Modal de recarga | Importe y número juntos en escritorio y apilados en móvil. Confirmar el número antes de enviar. Mantener visible el costo total y dar prioridad a «Enviar recarga». Mostrar el folio, el número y el resultado al terminar. |
| Favoritos y Comparar | Compartir las fichas del catálogo. En Comparar, alinear precio, vigencia y beneficios por fila. Mantener visible el límite de cuatro en la lista de comparación. |
| Historial y cartera | Usar el mismo formato MXN, estados y filtros. En móvil, cada movimiento destaca el importe, el estado y el acceso al detalle. |
| Mi cuenta y agentes | Usar el mismo encabezado, secciones de datos y acciones. Mostrar las funciones de gestión de agentes según los permisos de la sesión. |

## Implementación

1. Crear un tema MUI compartido para los paneles de usuario y agente. Definir en él la paleta, tipografía, espaciado, radios y estilos de campos, diálogos, botones y tooltips. Aplicarlo también a los diálogos que se renderizan mediante portales.
2. Llevar esas mismas variables a los componentes con CSS del panel, con alcance en su contenedor. La landing sigue siendo la referencia visual y Administración conserva su propio layout.
3. Aplicar el tema primero al flujo de recarga para validar interacción, lectura del precio y comprobante. Extenderlo al catálogo, Favoritos, Comparar, cartera, historial, cuenta y agentes.
4. Verificar en móvil y escritorio con ambos roles. Comprobar navegación con teclado, foco visible, iconos con nombre accesible, importes alineados y estados de carga, error y éxito.

La primera pantalla para revisar es el modal de recarga. Ahí se puede validar que la identidad de la landing funciona con formularios densos y que el precio y la confirmación siguen a la vista.
