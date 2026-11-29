# @whappy/sdk

SDK TypeScript oficial da API pública do [Whappy](https://whappy.dev), a API de WhatsApp.

- Cobre as 17 rotas autenticadas por API Key ([docs.whappy.dev](https://docs.whappy.dev)): envio de mensagens, pareamento e sessão.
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

Cada número de WhatsApp conectado é uma **instância** (`ins_…`). As rotas de mensagens e de sessão, e também `pairing.qr()`, exigem a instância no header `X-Instance-ID`. Se ela não estiver configurada, o SDK lança `MissingInstanceError` antes de qualquer requisição.

O cliente é imutável. `withInstance()` devolve outro cliente, reaproveitando a chave e o transporte:

```ts
const vendas = whappy.withInstance("ins_vendas")
const suporte = whappy.withInstance("ins_suporte")
```

### Retry automático

O SDK tenta de novo até `maxRetries` vezes, respeitando o `Retry-After`:

- **429:** em qualquer método. O throttle rejeita antes de processar, então reenviar não duplica nada.
- **5xx:** só em `GET`. Um `POST /messages/*` que deu 5xx pode já ter registrado a mensagem, e reenviar arriscaria mandar duas vezes. Nesses casos o erro chega até você.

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

Todas as opções aceitam também as comuns: `delay`, `composing` e `quoted`. Todos os métodos devolvem `Promise<Message>`.

```ts
await whappy.messages.image("5511999999999", "https://exemplo.com/foto.jpg", { caption: "Olha só", viewOnce: true })

// Menção em grupo + resposta (quote) + tempo de "digitando…"
await whappy.messages.text("120363000000000000@g.us", "Combinado, @5511888888888!", {
    mentioned: ["5511888888888"],
    delay: 0,        // ms antes de começar a digitar (sem valor: sorteado entre 0 e 5000)
    composing: 2000, // ms mostrando "digitando…" (mínimo 1000; sem valor: calculado pelo tamanho)
    quoted: { message: anterior.wid, participant: "5511777777777@s.whatsapp.net" },
})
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

## Erros

Todo erro estende `WhappyError`. Use `instanceof` para separar os casos:

| Erro | Quando |
|---|---|
| `ValidationError` | 400/422. `error.errors` e `error.errorsFor("to")` |
| `AuthenticationError` | 401: API Key inválida ou ausente (`INVALID_TOKEN`) |
| `PermissionError` | 403: a chave não tem o scope (`MISSING_SCOPE`) |
| `NotFoundError` | 404: instância ausente, inválida ou de outra conta (`INSTANCE_NOT_FOUND`) |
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
- `EventType` (28) e `EventTopic` (180) espelham o catálogo da plataforma. Valores novos viram `null`, e o valor cru fica em `typeString`/`topicString`. Use `isType(event, …)` e `isTopic(event, …)` para comparar.

## Arquitetura

```
Whappy ── messages / pairing / session  (recursos: montam a chamada e hidratam os modelos)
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
