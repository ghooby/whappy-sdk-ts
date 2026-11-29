import { SignatureVerificationError } from "../errors.js"
import { constructFrom, type Event, parseObject, toEvent } from "./event.js"
import {
    ATTEMPT_HEADER,
    DEFAULT_TOLERANCE,
    type Payload,
    SIGNATURE_HEADER,
    TIMESTAMP_HEADER,
    verify,
} from "./signature.js"

/** Headers como vêm do framework: `Headers` do fetch ou objeto (Express, Node `IncomingMessage`). */
export type HeaderBag = Headers | Record<string, string | string[] | undefined>

export interface ConstructOptions {
    /** Header `X-Webhook-Attempt`, se você o leu à parte. */
    attempt?: number | null
    /** Instante de referência em unix seconds (para testes). */
    now?: number
}

/**
 * Recebe e valida webhooks do Whappy, devolvendo um {@link Event} confiável.
 *
 * Um handler por webhook cadastrado (cada um tem seu segredo `whsec_…`).
 *
 * ```ts
 * const handler = new WebhookHandler(process.env.WHAPPY_WEBHOOK_SECRET!)
 *
 * // fetch / Next.js / Hono / Workers
 * const event = await handler.constructEventFromHeaders(await request.text(), request.headers)
 *
 * // Express: use express.raw({ type: "application/json" }) na rota
 * const event = await handler.constructEventFromHeaders(req.body, req.headers)
 * ```
 */
export class WebhookHandler {
    constructor(
        private readonly secret: string,
        private readonly tolerance: number = DEFAULT_TOLERANCE,
    ) {}

    /** Cópia com outra tolerância (segundos; `0` desliga). */
    withTolerance(seconds: number): WebhookHandler {
        return new WebhookHandler(this.secret, seconds)
    }

    /** Valida a assinatura e constrói o evento. */
    async constructEvent(
        payload: Payload,
        signature: string | null | undefined,
        timestamp: string | number | null | undefined,
        options: ConstructOptions = {},
    ): Promise<Event> {
        await verify(payload, signature, timestamp, this.secret, {
            tolerance: this.tolerance,
            ...(options.now !== undefined ? { now: options.now } : {}),
        })

        const data = parseObject(typeof payload === "string" ? payload : new TextDecoder().decode(payload))

        if (data === null) {
            throw new SignatureVerificationError("Corpo do webhook não é um JSON válido.")
        }

        return toEvent(data, options.attempt ?? null)
    }

    /** Constrói o evento lendo assinatura, timestamp e tentativa do mapa de headers. */
    constructEventFromHeaders(payload: Payload, headers: HeaderBag, options: { now?: number } = {}): Promise<Event> {
        const attempt = Number(header(headers, ATTEMPT_HEADER))

        return this.constructEvent(payload, header(headers, SIGNATURE_HEADER), header(headers, TIMESTAMP_HEADER), {
            attempt: header(headers, ATTEMPT_HEADER) !== undefined && Number.isInteger(attempt) ? attempt : null,
            ...options,
        })
    }
}

/**
 * Atalhos sem estado, no estilo `Webhook.constructEvent()`.
 * Para várias chamadas com o mesmo segredo, prefira um {@link WebhookHandler}.
 */
export const Webhook = {
    DEFAULT_TOLERANCE,

    /** Valida a assinatura e devolve o evento. */
    constructEvent(
        payload: Payload,
        signature: string | null | undefined,
        timestamp: string | number | null | undefined,
        secret: string,
        options: ConstructOptions & { tolerance?: number } = {},
    ): Promise<Event> {
        const { tolerance, ...rest } = options

        return new WebhookHandler(secret, tolerance ?? DEFAULT_TOLERANCE).constructEvent(
            payload,
            signature,
            timestamp,
            rest,
        )
    },

    /** Reconstrói o evento de um payload já verificado e salvo, **sem** verificar a assinatura. */
    constructFrom,
}

function header(headers: HeaderBag, name: string): string | undefined {
    if (typeof Headers !== "undefined" && headers instanceof Headers) {
        return headers.get(name) ?? undefined
    }

    const wanted = name.toLowerCase()

    for (const [key, value] of Object.entries(headers)) {
        if (key.toLowerCase() === wanted) {
            return Array.isArray(value) ? value[0] : value
        }
    }

    return undefined
}
