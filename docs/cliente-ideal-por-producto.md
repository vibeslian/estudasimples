# Cliente ideal por producto (idea de Lian, 8/12/2026)

**Principio (Lian):** cada producto o servicio, actual o futuro, tiene un cliente ideal que está en un **momento** concreto del trabajo. Para cada uno se hace una página específica, que le habla a esa persona en ese momento, y las guías de ese momento llevan a esa página. Antes de crear un producto nuevo se define primero su cliente ideal.

## Lo que encontramos hoy (8/12/2026)
- **El Kit TCC (R$ 29,90, Hotmart) está encendido, pero le habla a la persona equivocada.**
	- Su página (/kit-tcc/) dice que es «para quem já tem o conteúdo e quer o trabalho no formato da ABNT».
	- Esa es la misma persona que compra el servicio de formatação: quien ya escribió todo prefiere pagar R$ 60 y no tocar el Word.
	- El Kit es un modelo de Word para escribir dentro. Sirve sobre todo a quien **empieza**: si escribe desde el primer día en el modelo, al final no tiene que formatear nada.
- **Las guías de quien empieza ofrecen el servicio de quien terminó.**
	- Las guías de inicio son como-fazer-tcc, introducao-do-tcc, referencial-teorico-do-tcc y metodologia-do-tcc.
	- Muestran la caja «Já escreveu esta parte? Eu deixo o TCC inteiro nas normas» (en `build-convite-guias.mjs`).
	- Quien está empezando todavía no tiene nada que formatear.
- **Casi nadie llega a la página del Kit.**
	- No aparece entre las páginas con apariciones en Google ni en Bing.
	- Tuvo unas 2 vistas por semana (junta del 30/11). Ventas: 0.
- **Lo que busca quien empieza** (Ubersuggest, Brasil, búsquedas por mes en Google, 8/12/2026):
	- «como fazer tcc»: 4.400.
	- «modelo de tcc»: 2.900.
	- «modelo de tcc pronto»: 1.000.
	- «como fazer tcc passo a passo»: 720.
	- «modelo de tcc da abnt»: 590.
	- «modelo de tcc abnt»: 480.
	- «modelo de tcc pronto word»: 320.
	- «como começar o tcc»: 260.
	- «modelo de tcc word»: 170.
	- En Bing, /guias/como-fazer-tcc/ ya tiene 1.500 apariciones en 3 meses.
	- Ojo: «modelo de tcc pronto» lo buscan también quienes quieren un TCC ya escrito. La página tiene que dejar claro que es un modelo vacío y formateado, no un trabajo hecho.

## El mapa
| Producto | Cliente ideal (momento) | Qué le preocupa | Qué busca | Página | Guías que llevan ahí |
|---|---|---|---|---|---|
| **Kit TCC** (R$ 29,90) | Empieza el TCC o tiene poco escrito | No saber cómo armar el archivo; perder tiempo con el formato al final | modelo de tcc, modelo de tcc pronto/word/abnt, como começar o tcc | /kit-tcc/ reorientada a quien empieza | como-fazer-tcc, introdução, referencial teórico, metodologia, normas-abnt-tcc, normas-abnt-no-word |
| **Formatação** (R$ 60 / R$ 100) | Ya escribió todo; la entrega está cerca | Que se lo devuelvan por formato; no saber usar el Word | formatação abnt tcc, formatar tcc, quanto custa formatar tcc | /formatacao-abnt-tcc/ (ya existe) | sumário, referências, margens, numeração, considerações finais, agradecimentos, resumo, apêndice, folha de aprovação |
| **Pronto para a banca** (paquete) | Entrega o defensa en días | Que la banca o el orientador encuentre errores en citas y referencias | revisão abnt tcc, conferir referências | sección o página propia más adelante | citação, referências, slides-abnt |
| **Entrega urgente 24 h** (agregado) | Plazo de 1 o 2 días | No llegar | formatação tcc urgente | dentro de la del servicio (por ahora) | — |
| **Curso ABNT Descomplicada** (Hotmart, afiliado) | Quiere aprender ABNT para muchos trabajos (pós, muchos artigos) | Depender de otros cada vez | curso abnt, aprender normas abnt | bloque en las guías de normas (ya existe) | normas-abnt, citação, referências, artigo |
| **Productos futuros** | Se define el cliente ideal **antes** de crearlo | — | con datos de búsqueda | una página por cliente ideal | — |

## Plan propuesto (por etapas)
1. **Etapa A, rápida (sin diseño nuevo):** en las guías de inicio, la caja ofrece el **Kit**, no el servicio, con un título para quien empieza (por ejemplo, «Vai começar o TCC? Escreva já no modelo certo»). Las guías del final siguen con el servicio. Con pruebas, revisor y el «sí» de Lian.
2. **Etapa B (primero el diseño):** rehacer la parte de arriba de /kit-tcc/ para quien empieza: título, primera pantalla, «para quem é» y la aclaración de que es un modelo y no un TCC escrito. Primero 2 o 3 bocetos en Design (computador y celular); Lian elige y después se programa. El título de Google apunta a «modelo de tcc abnt no word».
3. **Etapa C:** repetir el método con el servicio (quien terminó), con «Pronto para a banca» y con cada producto nuevo.
4. **Medir:** clics hacia el Kit desde las guías de inicio (el contador ya registra la página de origen), vistas de /kit-tcc/ y ventas en la Hotmart, a las 2 y 4 semanas.

## Estado (8/12/2026)
- **Etapa A hecha:** las 4 guías de inicio (como-fazer-tcc, introdução, referencial teórico, metodologia) muestran la caja del Kit, con el servicio como segunda opción; el enlace lleva el origen `guia-<slug>-inicio` para medir. Si el kit se apaga, vuelve sola la caja del servicio. Prueba: `pruebas/probar-convite-inicio.mjs`.
- **Etapa B hecha:** bocetos en Design (https://claude.ai/artifact/BvqThgCnxzQEyojtJF8a3i). Lian pidió elegir el que diera más confianza: **C «Comece grátis»** (la muestra gratis primero). En /kit-tcc/ cambiaron título de Google («Modelo de TCC ABNT no Word para começar o TCC»), H1, texto de arriba, aviso «é um modelo vazio», sección nueva «Checklist do primeiro dia do TCC», «para quem» y el título final.
- **Medir el 22/12 y el 5/1:** clics «kit» en `node metricas-junta.mjs` (origen `-inicio`), vistas de /kit-tcc/, búsquedas «modelo de tcc» en Bing y Search Console, ventas en la Hotmart.
