from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.oxml import OxmlElement as E
from docx.oxml.ns import qn
from docx.enum.text import WD_TAB_ALIGNMENT
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
d=Document()
s=d.sections[0]
s.page_width=Inches(8.5);s.page_height=Inches(11)
s.left_margin=s.right_margin=Inches(.82);s.top_margin=Inches(1.1);s.bottom_margin=Inches(.87);s.header_distance=Inches(.37);s.footer_distance=Inches(.4)
ink='1D2025';gold='FFC107';red='B33612';gray='475463';white='FFFFFF'
def font(r,n,b=False,c=ink):
 r.font.name='Calibri';r.font.size=Pt(n);r.bold=b;r.font.color.rgb=RGBColor.from_string(c);return r
def txt(p,t,n=12,b=False,c=ink):
 for i,v in enumerate(t.split('*')): font(p.add_run(v),n,b or i%2==1,c)
def space(p,a=0,b=0,l=1.07):
 f=p.paragraph_format;f.space_before=Pt(a);f.space_after=Pt(b);f.line_spacing=l
def node(el,k,**attrs):
 o=E('w:'+k)
 for a,v in attrs.items():o.set(qn('w:'+a),str(v))
 el.append(o);return o
def line(p,side,color):
 node(node(p._p.get_or_add_pPr(),'pBdr'),side,val='single',sz=14,space=5,color=color)
for name in ['Normal','Heading 1','Heading 2','Title']:
 st=d.styles[name];st.font.name='Calibri';st.font.size=Pt(12);st.font.color.rgb=RGBColor.from_string(ink)
 for bord in st.element.xpath('./w:pPr/w:pBdr'):bord.getparent().remove(bord)
def band(p):
 p.style="Normal";space(p);p.paragraph_format.tab_stops.add_tab_stop(Inches(6.83),WD_TAB_ALIGNMENT.RIGHT)
p=s.header.paragraphs[0];band(p);p.add_run().add_picture('public/assets/logoc.png',width=Inches(2.32));txt(p,'\tPunto de venta    /    Manual de operación',10,True,gray);line(p,'bottom',gold)
p=s.footer.paragraphs[0];band(p);line(p,'top','DBE0E6');txt(p,'Mi Tienda en Línea MX     /     Facturación global\t',9.5,True,gray)
for k in ['PAGE','NUMPAGES']:
 if k=='NUMPAGES':txt(p,'   /   ',10,True,red)
 node(p._p,'fldSimple',instr=k)
def table(rows,widths,kind='table',size=11.5):
 t=d.add_table(rows=0,cols=len(widths));t.autofit=False
 for col,w in zip(t.columns,widths):col.width=Inches(w)
 mar=node(t._tbl.tblPr,'tblCellMar')
 for side in ['top','left','bottom','right']:node(mar,side,w=(76 if rows[0][0]=='Dato' else 105) if side in ['top','bottom'] else 145,type='dxa')
 for i,row in enumerate(rows):
  rr=t.add_row();pr=rr._tr.get_or_add_trPr();node(pr,'cantSplit')
  if not i and kind=='table':node(pr,'tblHeader')
  for j,(cell,v,w) in enumerate(zip(rr.cells,row,widths)):
   cell.width=Inches(w);cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
   bg=ink if not i else ('F0F3F6' if i%2 else 'FAFBFC');fg=white if not i else ink
   if kind=='note':bg,fg=(gold,ink) if j==0 else ('FFF4CD',ink)
   if kind=='warn':bg,fg=(red,white) if j==0 else ('FFF0E9',ink)
   if kind=='route':bg,fg=(gold,ink) if j==len(row)-1 else (ink,white)
   node(cell._tc.get_or_add_tcPr(),'shd',fill=bg)
   p=cell.paragraphs[0];space(p,l=1.03);txt(p,v,size,(not i and kind!='note' and kind!='warn') or not j,fg)
def grid(head,*rows,w=1.9):table([head]+list(rows),[w,6.84-w])
def note(a,b,warning=False):
 p=d.add_paragraph();space(p,l=1);font(p.add_run(' '),5);table([[a,b]],[1.46,5.38],'warn' if warning else 'note')
def h(t):
 p=d.add_paragraph(style='Heading 2');space(p,11,5);txt(p,t,15,True)
def body(t):
 p=d.add_paragraph();space(p,1,6);txt(p,t)
def steps(*items):
 for i,item in enumerate(items):
  p=d.add_paragraph();space(p,1,6);p.paragraph_format.left_indent=Inches(.31);p.paragraph_format.first_line_indent=Inches(-.31);p.paragraph_format.tab_stops.add_tab_stop(Inches(.31));txt(p,str(i+1)+'.\t',12,True,red);txt(p,item)
def page(n,cat,title,intro):
 p=d.add_paragraph();p.paragraph_format.page_break_before=n>1;space(p,0,3);txt(p,f'{n:02}     /     {cat}',11,True,red)
 p=d.add_paragraph(style='Heading 1');space(p,0,7,1);txt(p,title,28 if n==1 else 23,True)
 body(intro)
d.core_properties.title='Facturación global en el punto de venta'
d.core_properties.author='Mi Tienda en Línea MX'
page(1,'Guía rápida','Facturación global en el POS','Usa este manual para emitir facturas al público en general, localizar comprobantes y resolver ventas reservadas desde el punto de venta.')
table([['Panel de tienda','Punto de venta','Facturas','Factura global']],[1.77,1.82,1.45,1.8],'route')
h('Primera factura en seis pasos')
steps('Entra al panel de la tienda. Busca tu terminal y pulsa *Iniciar sesión*.','Abre *Facturas* y elige *Factura global*. Confirma la *Sucursal* y el *Mes*.','Elige el método de pago. Marca las ventas y revisa el *Total seleccionado*.','Pulsa *Timbrar global*. Elige cómo agrupar las ventas y comprueba cuántas facturas se generarán.','Pulsa *Sí, timbrar* una sola vez. Mantén la pantalla abierta hasta ver el resultado.','Abre *Ver facturas*. Comprueba el estado *Timbrado*, el total y el UUID de cada lote. Guarda el XML y, si está disponible, el PDF.')
h('Encuentra tu tarea')
grid(['Páginas','Qué encontrarás'],['2 a 3','Acceso al POS, periodo permitido, datos fiscales y TAEConta.'],['4 a 6','Ventas disponibles, filtros, botones de la tabla y selección.'],['7 a 8','Confirmación, formas de agrupar y ejemplos con importes.'],['9 a 10','Historial, documentos, estados y solución de errores.'],['11 a 12','Conciliación, liberación manual y lista de comprobación.'],w=1.45)
note('Si hay duda','Si el sistema no confirma el timbrado, consulta el historial antes de volver a enviar. Podrías generar un comprobante duplicado.',True)
page(2,'Preparación','Entra con la sesión correcta','Para consultar o timbrar facturas globales, abre el POS desde el panel de tu tienda. Una sesión exclusiva de terminal tiene funciones limitadas.')
h('Abre el módulo')
steps('En el panel de la tienda, localiza el punto de venta. En *Buscar punto de venta*, escribe el nombre o código de la terminal.','Pulsa *Iniciar sesión* en la terminal correcta. Dentro del POS, abre *Facturas*.','Selecciona *Factura global*. Si aparece *Acceso restringido*, pide al responsable de la tienda que revise el módulo Facturas y el acceso a TAEConta.','Confirma la *Sucursal*. La lista global reúne ventas de la sucursal elegida, incluidas las de otras terminales. Verifica el *Mes* antes de seleccionar.')
h('Qué puedes hacer con cada acceso')
grid(['Dónde estás','Qué puedes hacer'],['Individual','Consultar ventas de la terminal y gestionar la factura de una venta concreta. Una venta pendiente aquí puede estar excluida de Global.'],['Factura global','Desde el panel de tienda, revisar ventas disponibles, emitir comprobantes, consultar el historial y conciliar lotes.'],['Solo terminal POS','Una terminal activa con acceso puede usar *Configurar acceso a TAEConta*. Para facturación global, vuelve a entrar desde el panel de la tienda.'])
h('Comprueba el periodo')
body('El POS usa la hora de Ciudad de México. Permite timbrar el mes actual y el anterior durante las primeras 72 horas después del cierre. Otros meses se pueden consultar.')
note('Ejemplo','Diciembre de 2026 se puede timbrar hasta el 3 de enero de 2027 inclusive, según el reloj del sistema. Desde el 4 de enero queda disponible para consulta.')
page(3,'Preparación','Verifica el acceso a TAEConta','La tienda necesita RFC, razón social, régimen fiscal, código postal fiscal y acceso válido a TAEConta. Si faltan datos fiscales, solicita que se completen en el perfil de la tienda.')
h('Identifica el aviso')
grid(['Situación','Cómo actuar'],['Acceso válido','El POS ya verificó la cuenta. Continúa si el periodo es válido y tienes ventas seleccionadas.'],['Falta configurar','Pulsa *Configurar acceso*. Si entraste solo como terminal, usa *Configurar acceso a TAEConta*.'],['Acceso rechazado','Pulsa *Actualizar acceso*. Revisa si cambió la contraseña en TAEConta o si el correo corresponde a otra cuenta.'],['Verificación pendiente','Espera y pulsa *Volver a verificar*. Si el servicio no responde, evita cambiar la contraseña solo por ese aviso.'],['Sin permisos','Confirma que la tienda y la terminal estén activas. Si cambió la sesión, cierra el módulo y vuelve a entrar.'])
h('Actualiza las credenciales')
steps('En *Acceso a TAEConta*, verifica el correo y escribe la contraseña completa. La pantalla no muestra la contraseña guardada.','Pulsa *Guardar y verificar*. Para salir sin enviar cambios, pulsa *Cancelar*. El cambio afecta a toda la tienda.','Si TAEConta acepta el acceso, se guarda y el POS vuelve a consultar las ventas en la vista global. Verifica la selección antes de continuar.','Si rechaza el cambio, se conserva la configuración anterior. Corrige el correo y vuelve a escribir la contraseña.')
note('Importante','Guardar las credenciales no genera facturas. Si el POS sigue bloqueado, revisa los datos fiscales, el mes y los avisos pendientes.')

page(4,'Consulta mensual','Interpreta las ventas del mes','En Factura global, los importes del mes y la selección actual tienen alcances distintos. Antes de timbrar, compara el total seleccionado con los tickets que quieres incluir.')
grid(['Indicador','Qué representa'],['Total facturable','Suma de las ventas disponibles de la sucursal y el mes. No cambia al filtrar por folio.'],['IVA del mes','IVA de las ventas disponibles. No lo sumes de nuevo al importe que aparece en pantalla.'],['Total seleccionado','Suma de las ventas marcadas que coinciden con el método de pago y el folio activos. Es el importe que debes revisar en el modal.'],['Por revisar','Número de ventas excluidas que requieren revisión. Una venta con varios motivos cuenta una sola vez.'],['Registros','Cantidad de ventas que cumplen los filtros de búsqueda. Puede ser mayor que el número de casillas marcadas.'])
h('Ejemplo de una consulta mensual')
body('Supón que una sucursal tiene una sola terminal y que ambas pantallas cubren el mismo mes. En este ejemplo, las ventas se distribuyen así.')
table([['Individual','Disponible en Global','Por revisar'],['281 ventas','227 ventas','54 ventas']],[2.28,2.28,2.28])
body('La suma coincide en este ejemplo. En otra sucursal puede variar por las ventas de otras terminales, las ya facturadas y las reservas de otros lotes.')
h('Cuándo usar Actualizar')
body('Pulsa *Actualizar* si cambiaron las ventas o si acabas de corregir un dato. Al recargar la vista principal se limpian el folio, el filtro de pago y las casillas. Cambiar de sucursal o mes también reinicia la selección.')
note('Sin registros','Prueba *Todos*, borra el folio y confirma la sucursal y el mes. Si sigue vacío, revisa el historial y los motivos de exclusión.')
page(5,'Elegibilidad','¿Por qué falta una venta?','Pulsa *Ver motivos de exclusión* junto a *Por revisar* para leer las causas posibles. El contador no identifica el motivo exacto de cada ticket. Primero busca el folio en *Individual*.')
grid(['Situación','Qué revisar antes de continuar'],['Cliente asignado','La factura global excluye ventas vinculadas a un cliente, aunque no tengan ISR. Revisa la venta en Individual.'],['Factura solicitada','Si el cliente pidió su propia factura, atiende esa solicitud mediante el flujo individual.'],['Retención de ISR','Verifica el desglose del ticket en Individual. Las ventas con retención quedan fuera de Global.'],['Importe o pago','Comprueba que el pago esté liquidado y que el importe sea positivo. Una venta sin pagar no es elegible.'],['IVA incompatible','Una venta que no puede representarse con un solo concepto al 0 % o 16 % queda fuera. Revisa el detalle de sus artículos.'],['Pago no identificado','Comprueba el método registrado en la venta. Si falta o no se reconoce, no se puede agrupar.'],['Pago dividido','Un ticket pagado con formas distintas, por ejemplo efectivo y débito, queda fuera. Agrupar otros tickets no divide ese ticket.'],['Ya facturada','Busca el comprobante antes de emitir otro. Las ventas facturadas ya no figuran entre las disponibles.'],['Reservada','Abre *Ver facturas* y busca el lote. La venta podría pertenecer a un envío sin confirmar. Consulta la página 11.'],w=1.95)
h('Si el ticket no aparece en ninguna lista')
body('Comprueba que estás en la terminal que realizó la venta. Anota sucursal, periodo, folio, importe y fecha para que el responsable pueda localizar el registro.')
note('Evita duplicados','No cambies el cliente ni la forma de pago solo para que una venta aparezca como disponible.',True)
page(6,'Selección','Filtra y marca los tickets','La tabla reúne todas las ventas disponibles del mes sin paginación visible. El filtro activo se identifica por el fondo negro, las letras blancas y la marca amarilla.')
h('Elige una forma de pago')
table([['01','03','04','28'],['Efectivo','Transferencia','Tarjeta de crédito','Tarjeta de débito']],[1.36,1.62,1.94,1.92])
body('Pulsa *Todos* para reunir los métodos. Cada tarjeta muestra el importe mensual, la cantidad de ventas y, cuando corresponde, la selección acumulada del método.')
grid(['Control','Cómo se usa'],['Folio y lupa','Escribe parte del folio. La tabla se filtra mientras escribes. La lupa te lleva a la lista. Si falta el folio del ticket, puede aparecer el número interno con el signo #.'],['Ver por día','Muestra un día a la vez. Usa las flechas para cambiar de día. El calendario vuelve al día más reciente del listado.'],['Ver todas','Recupera todas las fechas que coinciden con el método y el folio. Incluye las ventas sin fecha de periodo.'],['Compacta','En escritorio, cambia la altura de las filas. En pantallas pequeñas se muestran tarjetas.'],['Seleccionar','Marca una venta disponible. Vuelve a pulsar la casilla para quitarla.'],['Seleccionar todas','Marca las ventas disponibles de la lista mostrada. Si estás viendo un día, marca ese día. Para todo el mes, usa primero *Ver todas*.'],['Limpiar','Desmarca las ventas que coinciden con el método y el folio actuales. Para quitar todo, pulsa *Todos*, borra el folio y pulsa *Limpiar*.'],w=1.85)
note('Ojo con el día','Cambiar de día no borra las marcas anteriores. Para facturar solo un día, limpia la selección antes de marcarlo y confirma la cantidad en el modal.',True)
page(7,'Emisión','Confirma cómo se van a facturar','Una factura global puede reunir varios tickets con la misma forma de pago. Cada comprobante admite hasta 500 ventas. Una venta con pagos mixtos no se reparte entre lotes.')
h('Antes de pulsar Sí, timbrar')
steps('Revisa la barra de selección. Las ventas marcadas fuera del filtro de pago o folio quedan fuera del envío actual.','Pulsa *Timbrar global*. El modal muestra sucursal, periodo, total, ventas y método. Si seleccionaste varios métodos, revisa el desglose.','Elige la agrupación. Con una sola venta, el modal pide confirmar esa venta directamente.','Si algo no coincide, pulsa *Cancelar*. Si todo es correcto, pulsa *Sí, timbrar* o *Sí, timbrar N facturas*. Comprueba el número antes de aceptar.')
grid(['Opción del modal','Resultado'],['Una sola factura global','Reúne todas las ventas seleccionadas de un mismo método si no pasan de 500.'],['Una factura por forma de pago','Separa efectivo, transferencia, crédito y débito. Cada grupo genera su propio CFDI.'],['Agrupar en lotes','Si un método supera 500 ventas, se divide en lotes de hasta 500. El modal indica el total de facturas.'],['Una factura global por venta','Genera un CFDI global por cada ticket. Si necesitas facturar a nombre de un cliente, usa *Individual*.'],w=2.05)
h('Durante el envío')
body('El POS procesa los lotes uno tras otro. Mantén la pantalla abierta y sigue el contador. Si un envío falla, se detienen los siguientes. Los comprobantes ya emitidos siguen vigentes.')
note('Control final','Al terminar, compara los lotes emitidos con la cantidad que confirmaste. Ante una diferencia, revisa el historial antes de continuar.')
page(8,'Ejemplos de operación','Comprueba el resultado esperado','Estos casos usan importes ilustrativos en pesos mexicanos. Puedes seguirlos para revisar la selección sin pulsar el botón final de timbrado.')
h('Caso A. Solo efectivo dentro de una selección mixta')
table([['Forma de pago','Tickets marcados','Importe'],['Efectivo','3','$1,200.00'],['Tarjeta de débito','2','$800.00'],['Total','5','$2,000.00']],[2.6,2.15,2.09])
steps('Con *Todos*, marca los cinco tickets. El total debe ser *$2,000.00*.','Pulsa *Efectivo*. El modal debe mostrar *3 ventas por $1,200.00*. Las otras dos están fuera del filtro.','Para emitir una factura por $1,200.00, elige la opción agrupada. Si necesitas incluir también débito, cancela y vuelve a *Todos* antes de confirmar.')
h('Caso B. Dos formas de pago')
body('Con los cinco tickets seleccionados, el modo agrupado genera dos CFDI, uno de $1,200.00 y otro de $800.00. La opción por venta genera cinco CFDI. En ambos casos, el importe conjunto es $2,000.00.')
h('Caso C. Más de 500 ventas')
body('Si tienes 520 ventas de efectivo y 30 de transferencia, el modo agrupado genera tres facturas. Dos facturas reúnen las ventas en efectivo, una con 500 y otra con 20. La otra incluye las 30 transferencias.')
h('Caso D. La segunda factura falla')
body('El primer lote ya timbrado se conserva. Revisa el segundo en el historial y comprueba si quedó reservado. El tercero no se envió. Cuando se resuelva el problema, vuelve a revisar las ventas disponibles.')
note('Recuerda','Después del envío, el POS vuelve a consultar las ventas. Comprueba otra vez las casillas antes de preparar un nuevo lote.')

page(9,'Historial','Localiza y descarga una factura','El lote identifica el envío dentro del POS. La serie y el folio sirven para localizarlo en TAEConta. El UUID es el identificador fiscal del comprobante timbrado.')
h('Si conoces el número de lote')
body('Escríbelo en *Número de lote* y pulsa *Consultar lote*. También puedes pulsar el botón del lote en los resultados de un envío. Revisa el estado, el periodo, las ventas y el total.')
h('Si no recuerdas el número')
steps('Pulsa *Ver facturas*. El historial abre con la sucursal y el mes actuales. Puedes cambiar esos filtros dentro del modal sin modificar la selección principal.','En *Estado*, elige *Todos*, *Pendiente*, *Enviado*, *Por conciliar*, *Timbrado* o *Liberado*. Los envíos más recientes aparecen primero.','Identifica la fila por serie, folio, número de lote, fecha, total y cantidad de ventas. Pulsa *Ver detalle* o *Revisar lote*.')
grid(['Botón','Qué hace'],['PDF','Abre la representación de la factura cuando está disponible. Puedes guardarla desde el visor del navegador.'],['XML','Abre el archivo del comprobante. Guárdalo y verifica el UUID. Los enlaces aparecen solo si el sistema recibió los documentos.'],['Volver a la tabla','Regresa desde el detalle a la lista, con los mismos filtros y la posición anterior.'],['Actualizar','Vuelve a consultar el historial con los filtros del modal. *Reintentar* repite la consulta fallida del detalle.'],['Cerrar o ×','Sale del historial y regresa a Factura global.'],w=1.8)
note('Falta el PDF','Si el estado dice Timbrado, revisa el UUID y el XML. Que falte el PDF no es motivo para volver a emitir la factura.',True)
page(10,'Solución de problemas','Decide qué hacer según el estado','Si la respuesta tarda o se interrumpe, anota la hora, el importe y la sucursal. Busca el lote en Ver facturas antes de repetir la operación.')
grid(['Estado del lote','Siguiente acción'],['Pendiente','El proceso comenzó. Espera y pulsa *Actualizar* dentro del historial.'],['Enviado','El proveedor recibió el envío o está procesándolo. Consulta de nuevo el estado sin repetir el timbrado.'],['Por conciliar','Las ventas siguen reservadas. Pulsa *Revisar lote* y compara la serie y el folio en TAEConta. Sigue la página 11.'],['Timbrado','Comprueba total, folio y UUID. Descarga los documentos disponibles. No reenvíes esas ventas.'],['Liberado','El historial conserva la confirmación y los números de venta. Busca las que sigan disponibles en el mes original.'])
h('Si aparece un mensaje de error')
grid(['Aviso o código','Cómo resolverlo'],['401 o 403','Revisa la sesión de tienda y los permisos. Si editas TAEConta desde un POS, verifica que siga activo y vinculado.'],['404','Confirma el número de lote y la tienda. Busca por sucursal y mes en *Ver facturas*.'],['409','Una venta está reservada o cambió el lote. Actualiza y revisa el historial. Si ocurrió al liberar, detente y verifica el motivo.'],['422','Lee el mensaje. Revisa credenciales, periodo, pagos o selección. Si falló la nota de liberación, corrígela antes de confirmar.'],['503 de acceso','Si el POS indica que no se reservó el lote, espera y pulsa *Volver a verificar*. Los lotes previos conservan su estado.'],['502 o desconexión','El timbrado puede haberse completado. Conserva el lote si aparece y consulta TAEConta. No repitas el envío por tu cuenta.'],w=1.8)
page(11,'Conciliación','Revisa un lote antes de liberarlo','Un lote por conciliar puede tener una factura emitida aunque el POS no muestre UUID. La confirmación manual deja constancia de lo que verificaste en TAEConta.')
h('Primero verifica el comprobante')
steps('En *Ver facturas*, elige la sucursal, el mes y el estado *Por conciliar*. Pulsa *Revisar lote*.','Anota el número del lote, serie, folio, importe y cantidad de ventas. Lee el error. En tu cuenta de TAEConta, busca exactamente esa serie y folio.')
grid(['Resultado en TAEConta','Decisión'],['Sí aparece un CFDI','No liberes ni vuelvas a timbrar. Guarda UUID, XML y datos del lote. Solicita la conciliación al responsable de facturación.'],['No puedes verificarlo','Cancela. Si falta acceso, el proveedor no responde o tienes dudas, conserva la reserva hasta aclararlo.'],['Confirmaste que no se emitió','Solo con esa confirmación y autorización de la tienda, continúa con los pasos siguientes.'],w=2.05)
h('Cómo liberar las ventas')
steps('Pulsa *Liberar ventas*. Solo aparece para lotes en revisión sin indicios de emisión y con serie y folio disponibles. Si no aparece, solicita revisión.','Compara de nuevo el lote, serie, folio, periodo, cantidad y total. Marca la casilla únicamente después de comprobar que no existe el CFDI.','En *Nota de verificación*, escribe de 10 a 1000 caracteres. Registra qué consultaste y el resultado. No incluyas contraseñas.','Pulsa *Confirmar liberación* una vez. Comprueba el aviso de éxito y la cantidad liberada. El historial y la lista de ventas se actualizan.')
note('Si falla','Si hay conflicto o se pierde la conexión, actualiza el historial. No repitas la confirmación sin revisar el estado. Liberar no cancela ni emite un CFDI.',True)
page(12,'Cierre y consulta rápida','Comprueba el cierre del proceso','Antes de salir del POS, concilia lo seleccionado con lo que efectivamente quedó timbrado. Guarda una referencia por lote para poder localizarlo más adelante.')
h('Lista de comprobación')
grid(['Momento','Qué debes comprobar'],['Antes de enviar','Sucursal, periodo, folios, forma de pago, cantidad de ventas e importe seleccionado. Revisa también las marcas fuera del filtro.'],['En el modal','Número de facturas y modo de agrupación. Si algo no coincide, pulsa *Cancelar*.'],['Después de timbrar','Estado de cada lote, folio, UUID, total y archivos disponibles. La suma de comprobantes debe coincidir con lo que se emitió.'],['Si hubo interrupción','Separa lotes timbrados, envíos por conciliar y ventas que no se enviaron. No marques todo de nuevo.'],['Después de liberar','Comprueba *Liberado*, fecha, tienda, nota y ventas históricas. Solo vuelve a seleccionar las ventas elegibles dentro del plazo.'])
h('Registro de seguimiento')
body('Puedes completar esta tabla en Word o imprimirla. Usa una copia por cada lote que necesite seguimiento.')
grid(['Dato','Anotación de la tienda'],['Sucursal y periodo','____________________________________________'],['Lote, serie y folio','____________________________________________'],['Ventas e importe','____________________________________________'],['Estado y UUID','____________________________________________'],['Fecha y responsable','____________________________________________'],['Siguiente acción','____________________________________________'],w=2.12)
note('Para pedir ayuda','Comparte el número de lote, la fecha y el mensaje de error con el responsable de facturación. Evita compartir contraseñas o datos de acceso.')

d.save('docs/Manual-Facturacion-Global-POS.docx')

