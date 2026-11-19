# Brevo en EstudaSimples: enviar desde contato@estudasimples.com.br

Hoy el correo del sitio solo RECIBE: Cloudflare Email Routing (registros MX `route1/2/3.mx.cloudflare.net`) reenvía contato@ al Gmail de Lian. Para ENVIAR con esa dirección se usa la misma cuenta de Brevo de FériasClaras (plan gratis: 300 correos al día).

## Estado (18/11/2026)
- HECHO por Claude: dominio estudasimples.com.br **Autenticado** en Brevo (método manual, sin dar acceso a Cloudflare).
	- Registros en Cloudflare: TXT `@` brevo-code, CNAME `brevo1._domainkey` y `brevo2._domainkey` (DNS only) y TXT `_dmarc` = `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com`.
	- El SPF no se tocó: FériasClaras funciona igual, con DKIM alineado.
- HECHO: remitente «Lian · Estuda Simples <contato@estudasimples.com.br>» **Verificado** (DKIM del dominio + DMARC).
- HECHO (18/11, con el «sí» de Lian): regla de Cloudflare Email Routing «contato@estudasimples.com.br → lianmarcosmartinez@gmail.com», activa.
	- Antes había 0 reglas: contato@ rebotaba con «endereço não encontrado», y por eso el código de Gmail no llegaba.
	- El catch-all sigue desactivado.
- FALTA (Lian): el paso 6, Gmail «Enviar e-mail como» con la chave SMTP («Gmail estudasimples»). Pedir de nuevo el código de confirmación.

## Pasos (Claude los hace en Chrome con la sesión de Lian; las claves las escribe Lian)
1. **Brevo → Remetentes, domínios e IPs → Domínios → Adicionar domínio:** `estudasimples.com.br`. Brevo muestra 3 registros: TXT `brevo-code`, y CNAME `brevo1._domainkey` y `brevo2._domainkey`.
2. **Cloudflare → estudasimples.com.br → DNS:** crear esos 3 registros, con los CNAME en «DNS only» (nube gris), igual que en FériasClaras.
3. **SPF:** agregar Brevo al registro SPF existente: `v=spf1 include:_spf.mx.cloudflare.net include:spf.brevo.com ~all`. Nunca crear un segundo registro SPF; se edita el que existe.
4. **DMARC** (recomendado por Gmail): TXT `_dmarc` con `v=DMARC1; p=none; rua=mailto:contato@estudasimples.com.br`.
5. **Brevo → Domínios → Verificar.** Luego, en **Remetentes**: agregar `Lian · Estuda Simples <contato@estudasimples.com.br>`.
6. **Gmail → Configurações → Contas e importação → Enviar e-mail como → Adicionar outro endereço:** `contato@estudasimples.com.br`, desmarcar «Tratar como alias».
   - Servidor SMTP: `smtp-relay.brevo.com`, porta 587, TLS.
   - Usuário: el «login SMTP» que muestra Brevo en **SMTP e API**.
   - Senha: una **chave SMTP** nueva creada en Brevo. **La escribe Lian**, Claude nunca la ve.
   - Gmail manda un código a contato@, que llega al mismo Gmail por el reenvío. Lian lo copia.
7. Probar: enviar un correo de prueba desde contato@ a otra dirección y revisar que no caiga en spam.

## Costos y límites
- Gratis: hasta 300 correos al día.
- No se envía nada masivo: solo mensajes uno a uno (bibliotecas, blogs, clientes).
