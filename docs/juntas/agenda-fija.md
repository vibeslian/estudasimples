# Agenda fija de la junta semanal (cada lunes)

Decidido por Lian el 5/12/2026. Cada junta sigue estas secciones, en este orden, y se guarda como `docs/juntas/AAAA-MM-DD.md`.
Los pasos para hacerla y el calendario con lo que toca cada lunes están en `como-hacer-la-junta.md`. Lian solo escribe «haz la junta».

## 1. Números (con la fuente al lado)
- **Search Console** (clics que llegan desde Google; 7 y 28 días): clics, apariciones, posición media.
- **Contador propio** (todas las páginas vistas, vengan de donde vengan: Google, IAs, enlaces, directo): vistas por día y páginas más vistas.
- No mezclar las dos cifras: Search Console cuenta personas que llegan desde Google; el contador cuenta páginas vistas (una persona puede ver varias).
- **Comando para el contador** (solo lee la base, no cambia nada): `node metricas-junta.mjs` (7 días contra los 7 anteriores) o `node metricas-junta.mjs 28`. Da: páginas vistas y por día, **visitas**, **páginas por visita**, **% de visitas que vieron 2+ páginas**, **tiempo medio por página** (estimado por franjas) y las franjas de tiempo, **de dónde llegan** (Google, IAs como ChatGPT/Gemini/Perplexity, otros buscadores, redes, otros sitios, directo), **celular o computador**, clics del camino a la venta, páginas más vistas, páginas de entrada y páginas por donde entra gente desde una IA. Las visitas se cuentan desde el 5/12/2026: fiables desde el 13/12 (7 días) y el 3/1/2027 (28 días).
- **Lo que hay que mirar cada semana:** si suben las visitas desde IAs (señal de que nos recomiendan), qué páginas retienen más (más tiempo y más 2+ páginas) y cuáles hacen que la gente se vaya en menos de 10 s (candidatas para la sección 2).
- **Bing Webmaster Tools** (bing.com/webmasters → Rendimiento de la búsqueda; pestañas «Palabras clave» y «Páginas»): clics, apariciones, CTR y posición en Bing. Ya está activado. Bing + Yahoo traen la mayoría de las visitas, así que las candidatas de la sección 2 se eligen mirando Google **y** Bing.
- Cloudflare Web Analytics (panel de Cloudflare → el sitio → Analytics) sirve de segunda opinión para visitas, países y sitios de origen; necesita la sesión de Lian abierta en Chrome.
- Camino a la venta: vistas del servicio, clics «pedir», pedidos (con su «Veio de»), pagos, ventas de la Hotmart.

## 2. Análisis de optimización de rendimiento (nuevo, 5/12/2026)
Objetivo: subir en Google las páginas que ya tenemos.
1. **Posiciones actuales:** sacar de Search Console (28 días) cada página con sus búsquedas principales, posición, apariciones y clics.
2. **Elegir candidatas** (máximo 3 por semana), en este orden:
   - posición 4 a 20 con muchas apariciones y pocos clics (Google nos muestra, pero no nos eligen);
   - búsquedas en la segunda página (11 a 20) que valen la pena;
   - páginas que bajaron de posición (no solo de apariciones: si la posición se mantiene, es temporada).
3. **Buscar la clave de cada una:** ¿qué pregunta literal hace la gente y la página no responde arriba? ¿El título y la descripción dicen lo que buscan? ¿Qué tienen las 3 primeras de Google que la nuestra no tiene? ¿Le faltan enlaces internos?
4. **Hacerlo:** el cambio, con pruebas, revisor y publicación como siempre. Anotarlo en `docs/competencia/registro-de-cambios.md` con fecha, qué cambió, la búsqueda objetivo y su posición antes.
5. **Regla de no tocar:** una página cambiada NO se vuelve a tocar hasta pasadas **4 semanas** desde su publicación. Al cumplirse, se compara (4 semanas antes contra 4 después):
   - si mejoró: no se toca más; se pasa a otra página;
   - si no mejoró o empeoró: se prueba UN ajuste distinto (no repetir lo mismo) y se vuelve a esperar 4 semanas.
   - **Excepción (Lian, 7/12/2026):** la regla de las 4 semanas es para cuando no hay una opción clara. Si un cambio es seguro y claramente mejora el rendimiento sin riesgo (por ejemplo, un título que no dice lo que la gente busca), se hace aunque la página haya cambiado hace poco; se anota en el registro igual.
   - Excepciones: errores, datos falsos o enlaces rotos se arreglan en el acto.
6. Durante una actualización grande de Google (Google Search Status Dashboard) no se hacen cambios de SEO: se espera a que termine para poder medir.

## 3. Crecimiento constante (las 5 tareas fijas)
1. Mejorar las páginas de la sección 2.
2. Páginas nuevas solo si pasan las 3 preguntas: hay gente que lo busca (datos), podemos responder mejor que lo que hoy sale en Google, y lleva a una herramienta o al servicio. Más o menos 1 o 2 por semana.
3. Enlaces desde otros sitios (bibliotecas, profesores, directorios de herramientas): estado de los mensajes enviados.
4. Canales donde están los estudiantes (YouTube, TikTok, Pinterest): qué se publicó y qué trajo.
5. Medir cada dos semanas lo que se cambió y repetir lo que funcionó.

## 4. Ventas
Pedidos y pagos de la semana, de qué página vino cada pedido («Veio de»), seguimiento de pedidos sin pagar, y una acción concreta para conseguir clientes esa semana.

## 5. Decisiones, pendientes de Lian y próxima junta
