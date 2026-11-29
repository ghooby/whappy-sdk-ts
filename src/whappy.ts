import { Client, type Config, DEFAULT_BASE_URL } from "./http/client.js"
import { FetchTransport, type Transport } from "./http/transport.js"
import { Messages } from "./resources/messages.js"
import { Pairing } from "./resources/pairing.js"
import { Session } from "./resources/session.js"

export interface WhappyOptions {
    /** Instância (`ins_…`) usada nas rotas que exigem `X-Instance-ID`. */
    instanceId?: string | null
    /** URL base da API. Default `https://api.whappy.dev/v1`. */
    baseUrl?: string
    /** Timeout total da requisição, em milissegundos. Default 30000. */
    timeout?: number
    /** Tentativas automáticas extras em 429 (e 5xx de GET). Default 2; `0` desliga. */
    maxRetries?: number
    /** Headers extras enviados em toda requisição. */
    headers?: Record<string, string>
    /** Transporte HTTP. Default {@link FetchTransport} sobre o `fetch` global. */
    transport?: Transport
    /** Atalho para usar outro `fetch` (ex.: com proxy) sem escrever um Transport. */
    fetch?: typeof globalThis.fetch
}

/**
 * Ponto de entrada do SDK.
 *
 * ```ts
 * const whappy = new Whappy("sua-api-key", { instanceId: "ins_…" })
 *
 * const message = await whappy.messages.text("5511999999999", "Olá!")
 * const health = await whappy.session.health()
 * ```
 *
 * Imutável: {@link withInstance} devolve outro cliente apontando para outra
 * instância, reaproveitando o mesmo transporte.
 */
export class Whappy {
    readonly config: Config

    /** `/messages/*` — envio. Exige instância. */
    readonly messages: Messages

    /** `/pairing/*` — criar e parear instâncias. */
    readonly pairing: Pairing

    /** `/connect`, `/disconnect`, `/unpair`, `/health`, `/ping`. Exige instância. */
    readonly session: Session

    private readonly transport: Transport

    constructor(apiKey: string, options: WhappyOptions = {}) {
        this.config = Object.freeze({
            apiKey,
            instanceId: options.instanceId ?? null,
            baseUrl: (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, ""),
            timeout: options.timeout ?? 30_000,
            maxRetries: options.maxRetries ?? 2,
            headers: Object.freeze({ ...options.headers }),
        })
        this.transport = options.transport ?? new FetchTransport(options.fetch)

        const client = new Client(this.config, this.transport)

        this.messages = new Messages(client)
        this.pairing = new Pairing(client)
        this.session = new Session(client)
    }

    /** Novo cliente apontando para a instância `instanceId` (`ins_…`). */
    withInstance(instanceId: string): Whappy {
        return new Whappy(this.config.apiKey, {
            ...this.config,
            headers: { ...this.config.headers },
            instanceId,
            transport: this.transport,
        })
    }
}
