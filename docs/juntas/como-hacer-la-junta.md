# Cómo se hace la junta semanal (todos los lunes)

Decidido por Lian el 5/12/2026: **cada lunes se hace el mismo estudio, con el mismo método**, para poder comparar semana contra semana.
Lian solo tiene que escribir en el chat algo como **«haz la junta»** o **«junta de hoy»**. Claude hace todo lo de abajo, sin que Lian tenga que acordarse de nada.
Qué secciones lleva y en qué orden: `agenda-fija.md`. Este archivo dice **cómo** se hace y **qué toca cada fecha**.

## Antes de empezar (lo único que hace Lian)
1. Abrir **Chrome** (el suyo, con la extensión de Claude) con la sesión iniciada en **Search Console** (search.google.com/search-console) y, si puede, en **Cloudflare** (dash.cloudflare.com).
2. Escribir en el chat: «haz la junta».
Si Chrome no está abierto, Claude lo dice al empezar y sigue con lo demás; Search Console se completa cuando Lian lo abra.

## Pasos de Claude (siempre los mismos)
1. **Leer lo anterior:** la última junta (`docs/juntas/AAAA-MM-DD.md` más reciente), `agenda-fija.md`, este archivo (sección «Calendario»: qué toca hoy) y `docs/competencia/registro-de-cambios.md` (qué páginas se cambiaron y cuándo se pueden volver a tocar).
2. **Sacar los datos** (anotar la fuente de cada número):
   - **Contador propio:** `node metricas-junta.mjs` (7 días) y `node metricas-junta.mjs 28` (28 días). Solo lee la base.
   - **Search Console** (Chrome de Lian; si no, el conector de Ahrefs con los datos de Search Console, si responde): clics, apariciones, CTR y posición media de 7 y 28 días contra el periodo anterior; páginas y búsquedas con su posición (para la sección 2 de la agenda); informe «IA generativa».
   - **Google Search Status Dashboard** (status.search.google.com): si hay una actualización grande en curso.
   - **Pedidos y pagos, y ventas de la Hotmart:** salen en el mismo comando `node metricas-junta.mjs` (sin datos personales: código, estado, paquete, valor y «vino de»). Si hay pagos nuevos a precio de lanzamiento, preguntar a Lian por los de WhatsApp y subir `servico.lancamento.usadas`.
   - **Gmail:** respuestas de bibliotecas, profesores o directorios a los que se escribió.
   - **Bing Webmaster Tools** (bing.com/webmasters, en el Chrome de Lian; ya está activado): clics, apariciones, CTR y posición de Bing; pestaña «Páginas» para ver las que tienen muchas apariciones y pocos clics. Bing + Yahoo traen 3 de cada 4 visitas (7/12/2026): es una fuente tan importante como Search Console.
   - **Cloudflare Web Analytics** (si hay sesión): visitas, países y sitios de origen, como segunda opinión.
3. **Dos directores independientes** (subagentes con modelo económico, que no vieron el trabajo): un **analista de ventas** y un **especialista en SEO**. Reciben los mismos datos (un archivo de contexto) y cada uno propone sus 3 prioridades por separado. Claude decide y explica si no coinciden.
4. **Análisis de optimización de rendimiento** (sección 2 de la agenda): máximo 3 páginas por semana, respetando la regla de las 4 semanas sin tocar.
5. **Escribir la junta** en `docs/juntas/AAAA-MM-DD.md`, con el mismo formato que las anteriores: Google · Nuestros números · Análisis de rendimiento · Enlaces y canales · Ventas · Decisiones · Cómo medimos · Próxima junta (con fecha).
6. **Aplicar las decisiones de poco riesgo** con pruebas y revisor, y **publicar solo con el «sí» de Lian** en el chat. Cada cambio de SEO se anota en `docs/competencia/registro-de-cambios.md`.
7. **Bitácora** (Notion, Cerebro REONDIAL → Bitácora, arriba de todo) y respuesta a Lian en español simple, con «Lo que hice / Tareas manuales para ti / Próximo paso».

## Reglas que no cambian
- **No mezclar cifras:** Search Console = personas que llegan desde Google. Contador = todo lo demás (páginas vistas, visitas, IAs, redes). Siempre con la fuente al lado.
- **Comparar siempre igual:** 7 días contra los 7 anteriores y 28 contra los 28 anteriores, terminando ayer (hoy está incompleto).
- **Honestidad:** si un dato no se pudo sacar, se dice «sin datos» y por qué. Nada inventado.
- **No tocar una página cambiada antes de 4 semanas**, salvo errores, datos falsos o enlaces rotos. **Excepción (Lian, 7/12/2026):** la regla de las 4 semanas es para cuando no hay una opción clara. Si un cambio es seguro y claramente mejora el rendimiento sin riesgo (por ejemplo, un título que no dice lo que la gente busca), se hace aunque la página haya cambiado hace poco; se anota en el registro igual.
- **Durante una actualización grande de Google no se hacen cambios de SEO.**
- **Cada junta deja UNA acción concreta para conseguir clientes esa semana** (sección Ventas).

## Calendario (qué toca además de lo fijo)
| Lunes | Qué se mide o se decide además |
|---|---|
| **7/12/2026** | Primera junta con el análisis de rendimiento y el contador nuevo (visitas, IAs, tiempo; solo 2 días de datos, se miran pero no se sacan conclusiones). Respuestas de las bibliotecas (recordatorio del 4/12). Primeros clics de la caja del servicio en las guías. Estado de la «December 2026 core update» de Google. Elegir la acción de ventas de la semana (perfil de Workana o 99Freelas, y publicaciones en grupos). |
| **14/12/2026** | **Primera semana completa del contador nuevo** (visitas, páginas por visita, tiempo, IAs: ya fiables). Medir la caja del servicio en las guías (meta: 15 clics o más en 2 semanas) y «pedir» sobre vistas del servicio (antes 1 de 7). Search Console de las 2 páginas de média (1–13/12 contra 22–28/11). Posición de agradecimentos y fonte-e-espacamento (vigiladas desde el 30/11). Revisar las fuentes caídas de UFRGS y UFMG (desde el navegador). |
| **21/12/2026** | Resultado de la fase 1 de títulos (medida del 16/12). Desde el 17/12 ya se puede cambiar la descripción del sumário («estrutura de exemplo pronta»). Medida del 18/12: guía «Quanto custa» y calculadora de média (comparar con las 2 semanas antes del 4/12). |
| **28/12/2026** | Semana de fiestas (temporada baja: no asustarse por la caída). **30/12:** última medida de la fase 1 (4 semanas). Desde el 30/12 las páginas de la fase 1 se pueden volver a tocar si no mejoraron. |
| **4/1/2027** | Medida del 1/1: «Quanto custa», calculadora de média y repetir las 24 búsquedas del estudio de competencia. Desde el 1/1 se pueden volver a tocar la calculadora y «Quanto custa» si no mejoraron. Desde el 3/1 el contador ya tiene 28 días completos. Plan de enero (fase 3 del estudio: páginas nuevas por intención, imágenes y Word en guías). |
| **11/1, 18/1, 25/1/2027** | Juntas normales. Temporada de TCC del 1.er semestre: vigilar la página del servicio y los pedidos. |
| **1/2/2027** | **Revisar las metas del estudio** (objetivos, no promesas): 30 clics por semana desde Google, 8 de las 24 búsquedas en el top 10, 30 vistas por semana del servicio, 3 opiniones, primer pedido. Repetir las 24 búsquedas. Desde el 31/1 se puede volver a pedir la revisión de AdSense (antes, revisar las páginas de «poco valor»). |
| **Cada lunes** | ¿El contador pasó de 10.000 visitas al mes? Entonces se enciende `/anuncie/` (ver `docs/anuncie.md`). ¿Hay 5 pagos a precio de lanzamiento? Entonces el lanzamiento se apaga solo al subir `usadas` (publicar e IndexNow `--todas`). |

Al pasar el 1/2/2027, Claude agrega las fechas siguientes a este calendario en la misma junta.
