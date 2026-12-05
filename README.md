# @whappy/sdk

SDK TypeScript oficial da API pública do [Whappy](https://whappy.dev), a API de WhatsApp.

- Cobre as 87 operações da API pública ([docs.whappy.dev](https://docs.whappy.dev)): mensagens, status, pareamento, sessão e preferências, perfil e privacidade, bloqueados, contatos, fotos, mídia, chats, grupos, comunidades e gerenciamento de webhooks.
- Não tem dependências. Usa o `fetch` nativo e roda em Node 20+, Bun, Deno, Cloudflare Workers e Vercel Edge.
- É publicado em ESM e CJS, com tipos incluídos.
- Respostas tipadas em camelCase, com datas como `Date` e valores fixos como unions de string.
- Erros tipados por status, com o AppCode (`INSTANCE_NOT_FOUND`, …) em `errorCode`.
- Verifica a assinatura de webhook com Web Crypto e passa nos mesmos vetores do SDK PHP ([whappy-php](https://github.com/ghooby/whappy-sdk-php)).

## Instalação

```bash
npm install @whappy/sdk
```

## Início rápido

```ts
import { Whappy } from "@whappy/sdk"

const whappy = new Whappy("sua-api-key", { instanceId: "ins_01j9x8k2m3n4p5q6r7s8t9v0w1" })

const message = await whappy.messages.text("5511999999999", "Olá!")

message.id     // "msg_…"
message.status // "queued"
```

O envio é **assíncrono**. O que volta é o registro recém-criado (`queued`, ou `pending` se a mídia ainda está sendo processada), não a confirmação de entrega. O resultado real (`sent`, `delivered`, `failed`) chega depois por webhook.

## Configuração

```ts
const whappy = new Whappy("sua-api-key", {
    instanceId: "ins_…",
    baseUrl: "https://api.whappy.dev/v1", // default
    timeout: 30_000,                      // ms
    maxRetries: 2,
    headers: { "X-Trace-Id": "abc" },
    // fetch: meuFetch,                   // outro fetch (proxy, instrumentação…)
    // transport: meuTransport,           // ou um Transport completo
})
```

### Instâncias (`X-Instance-ID`)

Cada número de WhatsApp conectado é uma **instância** (`ins_…`). Quase todas as rotas exigem a instância no header `X-Instance-ID`. As exceções são `pairing.scan()` e `pairing.code()`, que criam a instância, e `webhooks.*`, porque webhook é da organização. Se a rota exige instância e ela não estiver configurada, o SDK lança `MissingInstanceError` antes de qualquer requisição.

O cliente é imutável. `withInstance()` devolve outro cliente, reaproveitando a chave e o transporte:

```ts
const vendas = whappy.withInstance("ins_vendas")
const suporte = whappy.withInstance("ins_suporte")
```

### Retry automático

O SDK tenta de novo até `maxRetries` vezes, respeitando o `Retry-After`:

- **429:** em qualquer método. O throttle rejeita antes de processar, então reenviar não duplica nada.
- **5xx:** só em `GET`. Um `POST /messages/*` que deu 5xx pode já ter registrado a mensagem, e reenviar arriscaria mandar duas vezes. Nesses casos o erro chega até você.

## O que o SDK cobre

| Recurso | Métodos | Rotas |
|---|---|---|
| `messages` | `text`, `image`, `video`, `audio`, `voice`, `document`, `sticker`, `location`, `contact`, `reaction`, `list`, `get`, `edit`, `delete`, `read`, `star`, `pin` | `/messages*` |
| `status` | `text`, `image`, `video`, `voice`, `delete`, `audience` | `/status/*` |
| `pairing` | `scan`, `code`, `qr` | `/pairing/*` |
| `session` | `connect`, `disconnect`, `unpair`, `health`, `ping` | `/connect`, `/disconnect`, `/unpair`, `/health`, `/ping` |
| `preferences` | `get`, `update` | `/preferences` |
| `profile` | `get`, `update`, `photo`, `privacy`, `updatePrivacy`, `disappearing`, `contact`, `business` | `/profile*`, `/contacts/{wid}/profile`, `/contacts/{wid}/business` |
| `blocklist` | `list`, `block`, `unblock` | `/blocklist*` |
| `contacts` | `list`, `get`, `check` | `/contacts`, `/contacts/{wid}`, `/contacts/check` |
| `pictures` | `get` | `/pictures/{wid}` |
| `files` | `upload`, `list`, `get`, `create`, `process`, `keep`, `delete` | `/files*` (sem instância) |
| `media` | `download` | `/media/download` |
| `chats` | `mute`, `unmute`, `pin`, `unpin`, `archive`, `unarchive`, `markRead`, `markUnread`, `delete`, `presence`, `disappearing` | `/chats/{wid}*` |
| `groups` | `list`, `create`, `get`, `update`, `photo`, `removePhoto`, `setting`, `ephemeral`, `participants`, `requests`, `resolveRequests`, `invite`, `leave`, `inviteInfo`, `join` | `/groups*` |
| `communities` | `create`, `link`, `unlink`, `participants` | `/communities*` |
| `webhooks` | `list`, `create`, `get`, `update`, `delete`, `deliveries`, `resend`, `rotateSecret` | `/webhooks*` (sem instância) |

Os `wid` de rota (`…@g.us`, `…@s.whatsapp.net`) podem ser passados como estão: o SDK codifica o `@` como `%40`.

### Scopes

Cada API Key tem seus scopes. Sem o scope, a API responde `403` (`MISSING_SCOPE`) e o SDK lança `PermissionError`, com `error.isMissingScope === true`.

| Scope | Libera |
|---|---|
| `messages:read` | `messages.list()`, `messages.get()` |
| `messages:write` | os demais `messages.*`, `status.*` (menos `status.audience()`) e as escritas de `files.*` |
| `profile:write` | `blocklist.block/unblock`, `profile.update/photo/updatePrivacy/disappearing` |
| `session:write` | `session.connect/disconnect/unpair`, `preferences.update()`, `pairing.*` |
| `groups:write` | as escritas de `groups.*` e `communities.*` |
| `chats:write` | `chats.*` |
| `webhooks:read` / `webhooks:write` | ler / escrever `webhooks.*`. Um não libera o outro |

As demais leituras (sessão, perfis, bloqueados, grupos, contatos, fotos, público de status, arquivos) funcionam com qualquer API Key válida.

## Mensagens: `whappy.messages`

`to` aceita telefone (`5511999999999`), JID (`…@s.whatsapp.net`, `…@g.us`) ou LID. Os campos de mídia aceitam `file_id` (`fil_…`), URL http(s) ou base64.

| Método | Rota | Opções (último argumento) |
|---|---|---|
| `text(to, text)` | `POST /messages/text` | `mentioned` |
| `image(to, image)` | `POST /messages/image` | `caption`, `viewOnce`, `cache`, `mentioned` |
| `video(to, video)` | `POST /messages/video` | `caption`, `viewOnce`, `cache`, `mentioned` |
| `audio(to, audio)` | `POST /messages/audio` | `cache` |
| `voice(to, voice)` | `POST /messages/voice` | `viewOnce`, `cache` |
| `document(to, document)` | `POST /messages/document` | `caption`, `cache`, `mentioned` |
| `sticker(to, sticker)` | `POST /messages/sticker` | `cache` |
| `location(to, lat, lng)` | `POST /messages/location` | `name`, `address` |
| `contact(to, name, phone)` | `POST /messages/contact` | só as opções comuns |

Todas as opções aceitam também as comuns: `delay`, `composing`, `quoted` e `forwarded` (sai marcada como "Encaminhada"). Todos os métodos devolvem `Promise<Message>`.

Em grupo, `mentioned: ["*"]` menciona todos os participantes (menos você), mesmo sem `@` no texto. Vale em `text`, `image`, `video` e `document`.

```ts
await whappy.messages.image("5511999999999", "https://exemplo.com/foto.jpg", { caption: "Olha só", viewOnce: true })

// Menção em grupo + resposta (quote) + tempo de "digitando…"
await whappy.messages.text("120363000000000000@g.us", "Combinado, @5511888888888!", {
    mentioned: ["5511888888888"],
    delay: 0,        // ms antes de começar a digitar (sem valor: sorteado entre 0 e 5000)
    composing: 2000, // ms mostrando "digitando…" (mínimo 1000; sem valor: calculado pelo tamanho)
    quoted: { message: anterior.wid, participant: "5511777777777@s.whatsapp.net" },
})

await whappy.messages.text("120363000000000000@g.us", "Reunião às 15h", { mentioned: ["*"], forwarded: true })
```

### Consultar e agir sobre mensagens

`reaction` é um envio como os outros (entra na fila e devolve `Message`). `edit`, `delete`, `read`, `star` e `pin` falam com o WhatsApp na hora e identificam a mensagem por `chat` + `wid`, então funcionam também com mensagens recebidas. Em grupo, informe `sender` (quem mandou, ou `"self"`).

| Método | Rota | Retorno |
|---|---|---|
| `reaction(to, message, emoji, { sender })` | `POST /messages/reaction` | `Message` (`emoji: ""` remove) |
| `list({ status, type, context, start, end, search, sort, page, limit })` | `GET /messages` | `Page<Message>` |
| `get(id)` | `GET /messages/{id}` | `Message` |
| `edit(chat, wid, text)` | `PATCH /messages` | `void` |
| `delete(chat, wid)` | `DELETE /messages` | `void` (apaga para todos) |
| `read(chat, wids, { sender })` | `POST /messages/read` | `void` (até 50) |
| `star(chat, wid, starred, { sender })` | `POST /messages/star` | `Star` |
| `pin(chat, wid, pinned, { sender, duration })` | `POST /messages/pin` | `Pin` (`24h`, `7d`, `30d`) |

```ts
const page = await whappy.messages.list({ status: ["failed", "canceled"], sort: "-date", limit: 50 })
page.data      // Message[]
page.meta      // { currentPage, lastPage, perPage, total, from, to, path }
page.links.next

await whappy.messages.reaction("5511999999999", message.wid, "👍")
await whappy.messages.pin("5511999999999@s.whatsapp.net", message.wid, true, { sender: "self", duration: "24h" })
```

## Status: `whappy.status`

Postar status é ao vivo, sem fila. Mídia aceita `file_id` (já processado) ou URL http(s), mas não base64. Arquivo ainda processando responde `409` (`STATUS_MEDIA_NOT_READY`): tente de novo em alguns segundos.

```ts
const posted = await whappy.status.text("Promoção hoje!", { background: "#FF5722" })
await whappy.status.image("https://exemplo.com/banner.jpg", { caption: "Novidade" })
await whappy.status.delete(posted.wid)

const audience = await whappy.status.audience() // { mode, list, recipients }
```

## Pareamento: `whappy.pairing`

`scan()` e `code()` **criam** a instância, por isso não precisam de `X-Instance-ID`.

```ts
// Por QR: o QR chega assíncrono, então busque em seguida
const pairing = await whappy.pairing.scan("Atendimento")
const qr = await whappy.withInstance(pairing.instance.id).pairing.qr()
qr.code // "https://wa.me/settings/linked_devices#…" → gere o QR com a lib que preferir

// Por código (digitado no celular em Aparelhos conectados)
const byCode = await whappy.pairing.code("5514996123456", "Suporte")
byCode.code // "1XSK-QX5X"

// Já com as preferências da nova conexão
await whappy.pairing.scan("Vendas", { preferences: { history: true, calls: { reject: true } } })
```

## Sessão: `whappy.session`

| Método | Rota | Retorno |
|---|---|---|
| `connect()` | `POST /connect` | `void` |
| `disconnect()` | `DELETE /disconnect` | `void` (mantém o pareamento) |
| `unpair()` | `DELETE /unpair` | `void` (desloga o WhatsApp) |
| `health()` | `GET /health` | `Health` |
| `ping()` | `GET /ping` | `Ping` |

```ts
import { HealthState } from "@whappy/sdk"

const health = await whappy.session.health()

health.state === HealthState.Ready // "ready" | "syncing" | "unstable" | "disconnected" | "unpaired" | "banned"
health.can.send
health.connection.connected
health.sync.historyBlobsPending
health.session?.uptime // null fora de um episódio de conexão
health.instance.status // "connected"

;(await whappy.session.ping()).isConnected // boolean
```

### Preferências: `whappy.preferences`

O que a conexão faz sozinha. Só os campos enviados mudam, e funciona com a conexão desligada.

```ts
const prefs = await whappy.preferences.get()
prefs.download.mode // "off" | "sync" | "async"

await whappy.preferences.update({
    read: { messages: "immediately" },
    calls: { reject: true, message: "Não atendo ligações, mande mensagem." },
})
```

## Perfil e privacidade: `whappy.profile`

```ts
const me = await whappy.profile.get()                 // Profile
await whappy.profile.update({ about: "Atendimento 9h–18h" })
await whappy.profile.photo(base64Jpeg)                // JPEG/PNG de 192 a 640 px

const privacy = await whappy.profile.privacy()        // PrivacySettings
await whappy.profile.updatePrivacy({ lastSeen: "contacts", readReceipts: "none" })
await whappy.profile.disappearing("7d")               // conversas novas já nascem temporárias

const other = await whappy.profile.contact("5511999999999@s.whatsapp.net")
const business = await whappy.profile.business("5511999999999@s.whatsapp.net")
```

## Arquivos: `whappy.files`

Suba o arquivo uma vez e envie o `id` no lugar da URL, em vez de mandar URL ou base64 em todo envio. Arquivo é da organização: não precisa de instância.

```ts
import { readFile } from "node:fs/promises"
import { UploadType } from "@whappy/sdk"

// calcula tamanho e SHA-256, reserva, manda os bytes pra URL assinada e processa
const file = await whappy.files.upload({
    content: await readFile("catalogo.jpg"),
    name: "catalogo.jpg",
    type: UploadType.Image,
    mime: "image/jpeg",
})

await whappy.messages.image("5514996123456", file.id) // o id vai no lugar da URL

// figurinha e nota de voz: suba imagem/áudio e processe com o preset; o id da variante vai no envio
const voice = await whappy.files.upload({ content, name: "oi.ogg", type: UploadType.Audio, mime: "audio/ogg", preset: "chat-voice" })
const ready = await whappy.files.get(voice.id) // status "ready" → ready.variants[0].id

await whappy.files.keep("fil_…") // mídia baixada de mensagem recebida deixa de expirar
```

`upload` devolve o arquivo com status `processing` ou `ready`. Mandar um `id` que ainda está processando funciona: o envio espera o processamento.

## Bloqueados, contatos, fotos e mídia

```ts
await whappy.blocklist.block("5511999999999@s.whatsapp.net") // devolve a lista atualizada
await whappy.blocklist.list()                                // string[]

const contacts = await whappy.contacts.list()                // Contact[]
const [check] = await whappy.contacts.check(["5511999999999"])
check?.exists

const picture = await whappy.pictures.get("120363000000000000@g.us", { preview: true })
picture.url // CDN do WhatsApp, validade curta

// Mídia de uma mensagem recebida: os campos vêm do evento do webhook
const file = await whappy.media.download({ mime, extension, sha256, sha256Enc, directPath, mediaKey })
file.url
```

## Chats: `whappy.chats`

`PUT` liga e `DELETE` desliga, por isso os métodos vêm em pares.

```ts
import { PresenceType } from "@whappy/sdk"

const chat = "5511999999999@s.whatsapp.net"

await whappy.chats.mute(chat, { duration: 8 * 3600 }) // segundos; sem duration, sem prazo
await whappy.chats.pin(chat)
await whappy.chats.archive(chat)
await whappy.chats.markUnread(chat)
await whappy.chats.presence(chat, PresenceType.Typing, { duration: 3000 })
await whappy.chats.disappearing(chat, "24h")
await whappy.chats.delete(chat, { deleteMedia: true })
```

## Grupos e comunidades

```ts
import { GroupPolicy, GroupSetting, ParticipantAction } from "@whappy/sdk"

const group = await whappy.groups.create("Equipe", ["5511999999999", "5511888888888"])
await whappy.groups.participants(group.wid, ParticipantAction.Promote, ["5511999999999"])
await whappy.groups.setting(group.wid, GroupSetting.SendMessages, GroupPolicy.Admins)
await whappy.groups.ephemeral(group.wid, "7d")
const link = await whappy.groups.invite(group.wid, { refresh: true })

const groups = await whappy.groups.list({ participants: true })
const preview = await whappy.groups.inviteInfo("AbCdEf123")
await whappy.groups.join("AbCdEf123")

const community = await whappy.communities.create("Condomínio")
await whappy.communities.link(community.wid, [group.wid]) // { linked, failed }
```

## Gerenciar webhooks: `whappy.webhooks`

Webhook é da organização, então estas rotas **não** exigem instância. Ler exige `webhooks:read`; escrever, `webhooks:write`.

```ts
import { EventTopic } from "@whappy/sdk"

const webhook = await whappy.webhooks.create({
    name: "CRM",
    url: "https://crm.exemplo.com/whappy",
    events: [EventTopic.ContactNewText, "group:*"],
})
webhook.secret // "whsec_…": guarde no servidor

await whappy.webhooks.update(webhook.id, { enabled: false }) // pausa sem apagar

const deliveries = await whappy.webhooks.deliveries(webhook.id, { limit: 50 })
const failed = deliveries.data.filter((delivery) => !delivery.success).map((delivery) => delivery.event.id)
await whappy.webhooks.resend(webhook.id, failed)

await whappy.webhooks.rotateSecret(webhook.id) // o secret antigo para de valer na hora
```

## Erros

Todo erro estende `WhappyError`. Use `instanceof` para separar os casos:

| Erro | Quando |
|---|---|
| `ValidationError` | 400/422. `error.errors` e `error.errorsFor("to")` |
| `AuthenticationError` | 401: API Key inválida ou ausente (`INVALID_TOKEN`) |
| `PermissionError` | 403: a chave não tem o scope (`MISSING_SCOPE`, veja `isMissingScope`) ou o WhatsApp recusou (`GROUP_NOT_ADMIN`, `HIDDEN_PROFILE_PICTURE`…) |
| `NotFoundError` | 404: instância ausente, inválida ou de outra conta (`INSTANCE_NOT_FOUND`), ou recurso inexistente (`GROUP_NOT_FOUND`, `PROFILE_NOT_FOUND`…) |
| `ConflictError` | 409: conexão offline (`INSTANCE_NOT_CONNECTED`) ou mídia de status processando (`STATUS_MEDIA_NOT_READY`) |
| `GoneError` | 410: convite revogado (`GROUP_INVITE_REVOKED`) ou mídia expirada (`MEDIA_EXPIRED`) |
| `RateLimitError` | 429: `retryAfter`, `limit`, `remaining` (120 req/min por chave) |
| `ApiError` | Qualquer outro status ≥ 400. Base de todos os anteriores |
| `MissingInstanceError` | A rota exige instância e nenhuma foi configurada (sem requisição) |
| `TransportError` | Falha de rede: DNS, timeout, TLS. O erro original fica em `cause` |
| `SignatureVerificationError` | Webhook com assinatura, timestamp ou corpo inválido |

Todo `ApiError` traz `status`, `errorCode`, `message` e a `response` crua.

## Webhooks

O Whappy assina cada entrega assim:

```
X-Webhook-Timestamp: 1796040000            (unix seconds do envio; muda a cada tentativa)
X-Webhook-Signature: hex(HMAC-SHA256("{X-Webhook-Timestamp}.{corpo bruto}", whsec_…))
X-Webhook-Attempt:   1
```

```ts
import { EventType, WebhookHandler } from "@whappy/sdk"

const handler = new WebhookHandler(process.env.WHAPPY_WEBHOOK_SECRET!) // tolerância padrão: ±300s

// Next.js / Hono / Workers / Bun / Deno
export async function POST(request: Request) {
    const event = await handler.constructEventFromHeaders(await request.text(), request.headers)

    switch (event.type) {
        case EventType.MessageReceived: /* event.payload */ break
        case EventType.MessageStatus: break
    }

    return new Response(null, { status: 204 })
}
```

```ts
// Express: o webhook precisa do corpo BRUTO, então use express.raw nessa rota
app.post("/webhooks/whappy", express.raw({ type: "application/json" }), async (req, res) => {
    const event = await handler.constructEventFromHeaders(req.body, req.headers) // req.body é Buffer
    res.sendStatus(204)
})
```

Campos do evento:

```ts
event.topic       // "contact:new/text" (EventTopic), ou null se o SDK não conhecer
event.topicString // sempre o valor cru
event.instance    // "ins_…" (null em eventos que não são de instância)
event.environment // "live" | "test"
event.attempt     // 1, 2, …
```

- **Nunca** verifique `JSON.stringify(req.body)`. O Whappy envia o JSON com `\/` e `\uXXXX` escapados, e re-serializar muda os bytes e quebra a assinatura.
- O timestamp é aceito dentro de ±`tolerance` segundos, tanto no passado quanto no futuro. `withTolerance(0)` desliga a checagem.
- Há também os atalhos `Webhook.constructEvent(payload, signature, timestamp, secret)`, `verifySignature`, `isValidSignature` e `signWebhook`. Para reprocessar um payload já verificado e salvo, use `Webhook.constructFrom(stored)`, que não verifica a assinatura.
- `EventType` (32) e `EventTopic` (215) espelham os enums do backend (`app/Enums/EventType.php` e `EventTopic.php`). Os topics `user:*` não existem mais; entraram, entre outros, `blocklist:changed`, `call:*`, `privacy:changed/*`, `whappy:status/*`, `whappy:file/*`, `whappy:process/*` e `media:download/*`, com os types `message.reaction`, `status.updated`, `call.updated`, `media.updated`, `file.updated`, `processing.updated`, `privacy.updated` e `blocklist.updated`. Valores novos viram `null`, e o valor cru fica em `typeString`/`topicString`. Use `isType(event, …)` e `isTopic(event, …)` para comparar.

## Arquitetura

```
Whappy ── messages / status / pairing / session / preferences / profile / blocklist / contacts /
   │      pictures / files / media / chats / groups / communities / webhooks
   │      (recursos: montam a chamada e hidratam os modelos)
   │
   └─ Client ── auth, X-Instance-ID, JSON, retry, status → erro
        │
        └─ Transport (interface) ── FetchTransport  ← único ponto que conhece o fetch
```

Para testar sem rede, implemente `Transport` (`send(request): Promise<HttpResponse>`) e passe em `new Whappy(key, { transport })`. Os testes do SDK usam um `FakeTransport` assim.

## Desenvolvimento

```bash
npm install
npm test           # vitest, sem rede
npm run typecheck
npm run lint       # biome
npm run build      # tsup → dist/ (ESM + CJS + .d.ts)
```

### Publicando uma versão

O workflow `.github/workflows/release.yml` publica no npm a cada tag `v*`, usando trusted publishing (OIDC, sem token e com provenance):

```bash
npm version patch   # ou minor/major: atualiza package.json, commita e cria a tag
git push --follow-tags
```

O workflow recusa a publicação se a tag não bater com o `package.json`.

`tests/fixtures/webhook-vectors.json` é o mesmo arquivo do SDK PHP. Se a assinatura mudar na plataforma, atualize os dois juntos.

## Diferenças em relação ao SDK PHP

As diferenças seguem o idioma de cada linguagem. O comportamento é o mesmo.

| PHP (`whappy/whappy-php`) | TypeScript (`@whappy/sdk`) |
|---|---|
| `new Whappy('key', instanceId: 'ins_…')` | `new Whappy("key", { instanceId: "ins_…" })` |
| Opcionais nomeados + `SendOptions` | Um objeto de opções no último argumento |
| `timeout` em segundos | `timeout` em milissegundos |
| Enums PHP (`MessageStatus::Queued`) | Objeto `as const` + union (`MessageStatus.Queued === "queued"`) |
| `*Exception` | `*Error` |
| Webhook síncrono | Webhook `async` (Web Crypto) |

## Licença

MIT
