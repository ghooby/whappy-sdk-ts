import { Client, type Config, DEFAULT_BASE_URL } from "./http/client.js"
import { FetchTransport, type Transport } from "./http/transport.js"
import { Blocklist } from "./resources/blocklist.js"
import { Chats } from "./resources/chats.js"
import { Communities } from "./resources/communities.js"
import { Contacts } from "./resources/contacts.js"
import { Files } from "./resources/files.js"
import { Groups } from "./resources/groups.js"
import { Media } from "./resources/media.js"
import { Messages } from "./resources/messages.js"
import { Pairing } from "./resources/pairing.js"
import { Pictures } from "./resources/pictures.js"
import { Preferences } from "./resources/preferences.js"
import { Profile } from "./resources/profile.js"
import { Session } from "./resources/session.js"
import { Status } from "./resources/status.js"
import { Webhooks } from "./resources/webhooks.js"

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

    /** `/messages/*` — enviar, listar, reagir, editar, apagar, ler, favoritar e fixar. Exige instância. */
    readonly messages: Messages

    /** `/status/*` — postar e apagar status (stories). Exige instância. */
    readonly status: Status

    /** `/pairing/*` — criar e parear instâncias. */
    readonly pairing: Pairing

    /** `/connect`, `/disconnect`, `/unpair`, `/health`, `/ping`. Exige instância. */
    readonly session: Session

    /** `/preferences` — o que a conexão faz sozinha. Exige instância. */
    readonly preferences: Preferences

    /** `/profile/*` e perfil de contatos — perfil, foto, privacidade e mensagem temporária padrão. Exige instância. */
    readonly profile: Profile

    /** `/blocklist` — bloquear e desbloquear contatos. Exige instância. */
    readonly blocklist: Blocklist

    /** `/contacts` — contatos sincronizados e checagem de números. Exige instância. */
    readonly contacts: Contacts

    /** `/pictures/{wid}` — foto de perfil de contato, grupo ou comunidade. Exige instância. */
    readonly pictures: Pictures

    /** `/files/*` — storage da organização: suba uma vez, envie pelo `id`. NÃO exige instância. */
    readonly files: Files
    /** `/media/download` — baixar mídia de mensagem recebida. Exige instância. */
    readonly media: Media

    /** `/chats/{wid}/*` — silenciar, fixar, arquivar, ler, apagar, presença e mensagem temporária. Exige instância. */
    readonly chats: Chats

    /** `/groups/*` — criar e administrar grupos. Exige instância. */
    readonly groups: Groups

    /** `/communities/*` — criar comunidades e vincular grupos. Exige instância. */
    readonly communities: Communities

    /** `/webhooks/*` — gerenciar os webhooks da organização. NÃO exige instância. */
    readonly webhooks: Webhooks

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
        this.status = new Status(client)
        this.pairing = new Pairing(client)
        this.session = new Session(client)
        this.preferences = new Preferences(client)
        this.profile = new Profile(client)
        this.blocklist = new Blocklist(client)
        this.contacts = new Contacts(client)
        this.pictures = new Pictures(client)
        this.files = new Files(client)
        this.media = new Media(client)
        this.chats = new Chats(client)
        this.groups = new Groups(client)
        this.communities = new Communities(client)
        this.webhooks = new Webhooks(client)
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
