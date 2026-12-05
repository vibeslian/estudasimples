# EstudaSimples: instrucciones para Claude

## Bitácora (regla fija)
Mientras trabajamos, cada vez que terminemos algo importante (algo se probó, se decidió, se rompió, se publicó) apúntalo tú solo en la Bitácora del Cerebro REONDIAL, sin que Lian te lo pida. Incluye comandos que funcionaron, errores exactos, rutas y enlaces. Nunca guardes contraseñas ni claves.

La Bitácora está en Notion: página "Cerebro REONDIAL", subpágina "Bitácora" (https://app.notion.com/p/3fa6f3cf411681f19918d9e5eca11b63). Al apuntar, indica de qué proyecto se trata (EstudaSimples).

## Publicar: IndexNow es un paso fijo (regla fija)
Cada vez que publiques algo en EstudaSimples (push a `main`), el orden es: publicar, esperar el deploy, verificar en vivo (URLs 200, pruebas) y **después ejecutar tú mismo IndexNow**, sin que Lian lo pida:
- `node indexnow.mjs --cambiadas`: avisa las URLs nuevas o cambiadas del último commit (HEAD~1 → HEAD).
- `node indexnow.mjs --todas`: si cambiaste el menú, el CSS, el JS, partials, `build*.mjs` o `site.config.json` (cambios que afectan a todas las páginas). El script avisa cuando pasa esto.
- Si un solo push junta varios commits, usa `node indexnow.mjs --cambiadas <commit-anterior-al-push> HEAD`.
- Pon el resultado (código 200/202 y cuántas URLs) en el reporte a Lian, en español simple, y en la Bitácora.
- Nunca escribas el valor de la clave en chats, Bitácora ni documentos; en esos lugares di solo "archivo de clave". Detalles: `docs/indexnow.md`.
- Google no usa IndexNow: Search Console y la lista de URLs para pedir indexación se siguen entregando aparte.

## Junta semanal: todos los lunes (regla fija, desde el 5/12/2026)
Cuando Lian escriba «haz la junta», «junta de hoy» o algo parecido (normalmente un lunes), hacer SIEMPRE el mismo estudio, sin que tenga que explicar nada:
- **Cómo:** seguir paso a paso `docs/juntas/como-hacer-la-junta.md` (datos, dos directores independientes, análisis de rendimiento, decisiones) y las secciones de `docs/juntas/agenda-fija.md`. El calendario de ese archivo dice qué toca medir cada lunes con fecha.
- **Datos del sitio en un comando:** `node metricas-junta.mjs` (7 días) y `node metricas-junta.mjs 28`: páginas vistas, visitas, páginas por visita, tiempo, origen (Google, IAs, redes), aparato, clics de venta, pedidos y Hotmart.
- **Search Console y Cloudflare** se miran en el Chrome de Lian (él abre la sesión). Si no está abierto, decirlo al empezar y seguir con lo demás.
- Resultado en `docs/juntas/AAAA-MM-DD.md`, en la Bitácora y en el chat en español simple. Cambios de SEO: solo con pruebas, revisor y el «sí» de Lian para publicar.
- Si Lian pide la junta otro día, se hace igual, con los 7 días que terminan ayer.

## Modo de trabajo con Lian (regla fija, desde el 20/10/2026)
Lian trabaja directo conmigo: soy su asesor y su programador a la vez. Estas reglas valen en todas las conversaciones futuras.

### Reglas
1. Hablar en **español simple**. Lian es principiante: explicar QUÉ se hace y PARA QUÉ antes de hacerlo.
2. No dejar nada para después: lo que se pueda hacer ahora, se hace ahora.
3. Trabajar por **etapas**. Antes de una etapa grande, dar el plan en 3-5 líneas y empezar. Preguntar solo si una decisión no se puede deshacer (pagos, borrar cosas, publicar algo sensible).
4. Usar **subagentes** cuando ayude (investigar, revisar, probar en paralelo) para ahorrar tokens.
5. **Revisar el trabajo antes de decir que terminó**: pruebas, verificación en vivo y capturas.
6. Al final de cada etapa **que cambie el sitio, los datos o los textos legales**, y **antes de decir que está lista**, lanzar un subagente revisor que NO haya visto el trabajo. Debe revisar el código, la verificación en vivo, los textos en portugués, las normas ABNT y los datos (enlaces, precios, fechas) contra sus fuentes. Corregir lo que encuentre. Al subagente se le da un encargo completo y autosuficiente, y se le prohíbe hacer clic en enlaces de afiliado con tag y escribir la clave de IndexNow.
7. Al final de cada respuesta separar siempre:
   - **Lo que hice** (corto).
   - **Tareas manuales para ti**: solo lo que Lian debe hacer (capturas, claves, cuentas, pagos). **Siempre paso a paso** (1, 2, 3...), con el nombre exacto de cada menú y botón, dónde hacer clic y qué debe ver en pantalla, y qué me manda de vuelta; sin suponer que se acuerda de nada ni que conoce el panel (Amazon, Hotmart, AdSense, Search Console, Cloudflare). Si no estoy seguro del nombre de un menú, lo digo y le pido una captura.
   - **Próximo paso**.
8. **Solo cuando Lian lo pida** ("dame el informe") **o cuando haga falta abrir otra conversación** (regla 13), dar un bloque de código titulado **"INFORME PARA CLAUDE"**, de máximo 25 líneas, para que Lian lo copie a su asesor y haga una segunda revisión. No darlo por costumbre: Lian quiere ahorrar tokens. Incluye: qué se hizo, commits, URLs afectadas, resultado de pruebas, lo que encontró el revisor, lo que no se pudo verificar y el próximo paso. Sin relleno.
9. Si el asesor de Lian pide correcciones y Lian las pega tal cual: aplicarlas y dar un nuevo informe corto.
10. Nunca escribir contraseñas, CPF, datos bancarios ni la clave de IndexNow (las contraseñas las escribe Lian). No abrir programas visibles ni dejar archivos en Descargas. Los archivos del Kit TCC nunca se publican.
11. Cada cosa importante (se probó, se decidió, se rompió, se publicó) se apunta sola en la Bitácora del Cerebro REONDIAL (ver la sección "Bitácora"), con comandos, errores, rutas y enlaces.
12. Para indexar en Google, dar como máximo **3 URLs**: solo las importantes y que no estén ya indexadas.
13. (Cambiada el 21/10/2026, igual que en FériasClaras y en el CLAUDE.md global.) Seguimos en la misma conversación. Pedirle a Lian que abra una **conversación nueva** SOLO cuando haga falta (por ejemplo, si esta ya gasta demasiado contexto o tokens sin necesidad), y entonces darle el INFORME PARA CLAUDE y el resumen para retomar en un bloque de código.
14. Lo que Lian diga en la conversación actual manda sobre estas reglas.

### Lista de espera (en este orden)
a) Cursos de Hotmart en el bloque de afiliados: TCC Sem Desespero, Defender TCC, Como fazer TCCs em Direito. Hay que sacar sus hotlinks (Lian los pega en el chat). Cómo se agregan: `docs/afiliados.md`. Estado al 20/10/2026:
   - *Como fazer TCCs, dissertações e teses em Direito* (Salah Khaled Jr., Canal Ciências Criminais; ID Hotmart 307763; comisión hasta R$ 35,76 sobre R$ 199): Lian ya es afiliado (afiliación de 1 clic; no llega e-mail).
   - Hotlinks que Lian pegó el 20/10/2026 (públicos): `https://go.hotmart.com/K108121126P` (redirige a cursosementorias.com.br/tccs, probablemente el curso de Derecho), `https://go.hotmart.com/J108121092B` (redirige a la página de Hotmart "TCC sem Desespero: método para elaborar o seu trabalho de final de curso", producto S18063000C) y `https://go.hotmart.com/K108121114B` (redirige a defendertcc.com.br).
   - **Estado 20/10/2026 noche: los 3 destinos están rotos, no se pone ninguno.** Lian los abrió y los 3 dan error (también `www.defendertcc.com.br`). Se confirmó que `cursosementorias.com.br` y `defendertcc.com.br` no existen en el DNS (NXDOMAIN) y que la página de Hotmart de "TCC sem Desespero … S18063000C" da 404: el problema es de los productores (su página de ventas), no del sitio. Defender TCC = producto Hotmart ID 53590 (R$ 197, comisión hasta R$ 88,50, cookie 60 días, "Você já é afiliado!"), su hotlink K108121114B es válido pero lleva a la página muerta. Siguiente: Lian busca en Hotmart → "Mercado de Afiliação" productos de TCC/ABNT/monografia con página de venta que sí abra; me pasa nombre y hotlink; yo compruebo adónde redirige (curl) ANTES de ponerlos. Nunca recomendar un enlace que no cargue.
   - **Actualización 21/10/2026: PUBLICADO el primer curso de Hotmart.** *ABNT Descomplicada* (ID 1496737, Ju Gulka | Jornada Acadêmica, R$ 197, comisión 20 %, cookie eterno; Lian afiliado el 21/10/2026), hotlink `https://go.hotmart.com/G108129335U` → HTTP 200 en la página de ventas de Hotmart (commit `04f7dc8`), en 4 guías (normas-abnt, citacao-abnt, como-fazer-referencia-abnt, modelo-de-artigo-cientifico-abnt); las guías solo de formato siguen sin bloque. Los textos legales ya citan "a Hotmart". Siguen pendientes los otros cursos (Defender TCC, Derecho, TCC Sem Desespero) solo si su página de ventas carga. Candidato siguiente: *Masterclass Citações (ABNT)* del mismo productor (R$ 47).
   - Antes de ponerlos, mostrar en las páginas legales y en el bloque la frase de afiliado de Hotmart y mantener la etiqueta "Link de afiliado" (un curso solo para Derecho debe decirlo en la frase y aparecer solo donde tenga sentido).
   - **Hotmart y otros sitios (regla del 21/10/2026):** Lian inicia sesión en su Chrome y Claude navega con la sesión abierta (extensión Claude in Chrome). Nunca se usan ni se piden enlaces de login, contraseñas o códigos pegados en el chat. Aceptar términos o afiliarse requiere un "sí" explícito de Lian en el chat.
b) Sitios para backlinks (investigar + mensajes de contacto).
c) Mensajes para grupos de estudiantes.
d) Post de LinkedIn.
e) Folha de redação ENEM.
f) Kit TCC.
g) Plan mensual con IA.
h) Videos del canal acheiunsite (ya hay 5 guiones).

### Pendientes fijos
- Encender `/anuncie/` cuando el sitio pase de 10 mil visitas al mes (ver `docs/anuncie.md`).
- **Amazon Associates:** Lian se inscribió el **20/10/2026 a las 14:27**; el e-mail de bienvenida dice que Amazon revisará la inscripción y mandará **otro e-mail de bienvenida** (aprobación). Plazo de 180 días ≈ **18/04/2027** (3 ventas calificadas; confirmar en el panel). Si llega un rechazo, apagar el bloque (`afiliados.ativo: false`) y avisar. Las compras con sus propios enlaces no cuentan.
- Revisar AdSense el **27/10/2026** (estado de cada sitio en adsense.google.com → Sites). Estado al 20/10/2026: AdSense está en **feriasclaras.com.br** (código y ads.txt en vivo); **estudasimples.com.br NO lo tiene** (sin código, `/ads.txt` da 404). Para ponerlo en Estuda Simples hace falta una etapa propia: Lian agrega el sitio en AdSense y pasa el código; yo lo agrego por configuración (apagado por defecto), creo `ads.txt` y preparo el aviso de cookies que la Política ya promete antes de mostrar anuncios personalizados. Cuidar PageSpeed 90+ móvil y CLS 0.
- Revisar Search Console y Cloudflare **una vez por semana**.
- Si el libro de Cervo (`8576050471`) se agota en Amazon, reemplazarlo (ver `docs/afiliados.md`).
