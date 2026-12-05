import type { MessageContext, MessageStatus, MessageType, PinDuration } from "../enums.js"
import { type Message, type Page, type Pin, type Star, toMessage, toPin, toStar } from "../models.js"
import { body, Resource, segment } from "./resource.js"

/** Responder (quote) a uma mensagem existente. */
export interface Quote {
    /** WID da mensagem citada (`Message.wid`). */
    message: string
    /** JID/LID de quem mandou a citada — só importa em grupo. */
    participant?: string
}

/**
 * Opções comuns a todo envio. Ordem no Whappy: espera `delay` → mostra
 * "digitando…" por `composing` → envia. Ambos em milissegundos; sem `delay`, é
 * sorteado entre 0 e 5000; sem `composing` (mínimo 1000), é calculado pelo
 * tamanho da mensagem.
 */
export interface SendOptions {
    delay?: number
    composing?: number
    quoted?: Quote
    /** Sai marcada como "Encaminhada" no WhatsApp (contador fica em 1). */
    forwarded?: boolean
}

/**
 * Telefones/JIDs/LIDs citados com `@` no texto ou legenda. Em grupo, `"*"`
 * menciona todos os participantes (menos você), mesmo sem `@` no texto; fora
 * de grupo o `"*"` é ignorado.
 */
interface Mentions {
    mentioned?: string[]
}

interface Media {
    /** Reaproveita o processamento de mídia já feito para a mesma origem. */
    cache?: boolean
}

export type TextOptions = SendOptions & Mentions
export type ImageOptions = SendOptions & Mentions & Media & { caption?: string; viewOnce?: boolean }
export type VideoOptions = ImageOptions
export type AudioOptions = SendOptions & Media
export type VoiceOptions = SendOptions & Media & { viewOnce?: boolean }
export type DocumentOptions = SendOptions & Mentions & Media & { caption?: string }
export type StickerOptions = SendOptions & Media
export type LocationOptions = SendOptions & { name?: string; address?: string }
export type ContactOptions = SendOptions

/** Autor da mensagem alvo: obrigatório em grupo; `"self"` para uma mensagem da sua conexão. */
export interface SenderOptions {
    sender?: string
}

export type ReactionOptions = SenderOptions
export type ReadOptions = SenderOptions
export type StarOptions = SenderOptions
export interface PinOptions extends SenderOptions {
    /** Só vale ao fixar. Padrão `7d`. */
    duration?: PinDuration
}

/** Filtros de `messages.list()`. Listas viram valores separados por vírgula. */
export interface ListMessagesParams {
    status?: MessageStatus | MessageStatus[]
    type?: MessageType | MessageType[]
    context?: MessageContext | MessageContext[]
    /** Enviadas a partir desta data (`Y-m-d`, UTC). */
    start?: string
    /** Enviadas até esta data, inclusive (`Y-m-d`, UTC). */
    end?: string
    /** Busca pelo destino (`to`). */
    search?: string
    /** `date`, `status` ou `id`; `-` na frente inverte (ex.: `-date`). */
    sort?: string
    page?: number
    /** Itens por página (padrão 24, máximo 100). */
    limit?: number
}

/**
 * `/messages/*` — enviar, consultar e agir sobre mensagens. Exige instância (`X-Instance-ID`).
 *
 * Os envios (e `reaction`) são assíncronos: devolvem o registro na fila. Já
 * `edit`, `delete`, `read`, `star` e `pin` falam com o WhatsApp na hora e
 * identificam a mensagem por `chat` + `wid`.
 *
 * `to` aceita telefone (`5511999999999`), JID (`…@s.whatsapp.net`, `…@g.us`)
 * ou LID. Mídia aceita `file_id` (`fil_…`), URL http(s) ou base64.
 *
 * ```ts
 * await whappy.messages.text("5511999999999", "Olá!")
 * await whappy.messages.image("5511999999999", "https://exemplo.com/foto.jpg", { caption: "Olha só" })
 * ```
 */
export class Messages extends Resource {
    /** Texto. `POST /messages/text` */
    text(to: string, text: string, options: TextOptions = {}): Promise<Message> {
        return this.send("text", options, { to, text, mentioned: options.mentioned })
    }

    /** Imagem. `POST /messages/image` */
    image(to: string, image: string, options: ImageOptions = {}): Promise<Message> {
        return this.send("image", options, {
            to,
            image,
            caption: options.caption,
            view_once: options.viewOnce,
            cache: options.cache,
            mentioned: options.mentioned,
        })
    }

    /** Vídeo. `POST /messages/video` */
    video(to: string, video: string, options: VideoOptions = {}): Promise<Message> {
        return this.send("video", options, {
            to,
            video,
            caption: options.caption,
            view_once: options.viewOnce,
            cache: options.cache,
            mentioned: options.mentioned,
        })
    }

    /** Áudio comum (arquivo de música, não nota de voz). `POST /messages/audio` */
    audio(to: string, audio: string, options: AudioOptions = {}): Promise<Message> {
        return this.send("audio", options, { to, audio, cache: options.cache })
    }

    /** Nota de voz (PTT, com "gravando áudio…"). `POST /messages/voice` */
    voice(to: string, voice: string, options: VoiceOptions = {}): Promise<Message> {
        return this.send("voice", options, { to, voice, view_once: options.viewOnce, cache: options.cache })
    }

    /** Documento. `POST /messages/document` */
    document(to: string, document: string, options: DocumentOptions = {}): Promise<Message> {
        return this.send("document", options, {
            to,
            document,
            caption: options.caption,
            cache: options.cache,
            mentioned: options.mentioned,
        })
    }

    /** Figurinha. `POST /messages/sticker` */
    sticker(to: string, sticker: string, options: StickerOptions = {}): Promise<Message> {
        return this.send("sticker", options, { to, sticker, cache: options.cache })
    }

    /** Localização (latitude -90..90, longitude -180..180). `POST /messages/location` */
    location(to: string, latitude: number, longitude: number, options: LocationOptions = {}): Promise<Message> {
        return this.send("location", options, {
            to,
            latitude,
            longitude,
            name: options.name,
            address: options.address,
        })
    }

    /** Cartão de contato (vCard). `POST /messages/contact` */
    contact(to: string, name: string, phone: string, options: ContactOptions = {}): Promise<Message> {
        return this.send("contact", options, { to, name, phone })
    }

    /**
     * Reage com um emoji a uma mensagem (recebida ou enviada). `emoji` vazio
     * remove a reação. Entra na fila como um envio. `POST /messages/reaction`
     */
    async reaction(to: string, message: string, emoji: string, options: ReactionOptions = {}): Promise<Message> {
        const data = await this.data({
            method: "POST",
            path: "/messages/reaction",
            body: body({ to, message, emoji, sender: options.sender }),
            requiresInstance: true,
        })

        return toMessage(data)
    }

    /** Lista as mensagens enviadas pela conexão, paginadas. Exige `messages:read`. `GET /messages` */
    list(params: ListMessagesParams = {}): Promise<Page<Message>> {
        return this.paginate(
            {
                method: "GET",
                path: "/messages",
                query: {
                    status: csv(params.status),
                    type: csv(params.type),
                    context: csv(params.context),
                    start: params.start,
                    end: params.end,
                    search: params.search,
                    sort: params.sort,
                    page: params.page,
                    limit: params.limit,
                },
                requiresInstance: true,
            },
            toMessage,
        )
    }

    /** Uma mensagem enviada, com o status atual. Exige `messages:read`. `GET /messages/{id}` */
    async get(id: string): Promise<Message> {
        return toMessage(await this.data({ method: "GET", path: `/messages/${segment(id)}`, requiresInstance: true }))
    }

    /** Edita o texto de uma mensagem já enviada. `PATCH /messages` */
    edit(chat: string, wid: string, text: string): Promise<void> {
        return this.call({ method: "PATCH", path: "/messages", body: { chat, wid, text }, requiresInstance: true })
    }

    /** Apaga uma mensagem para todos. `DELETE /messages` */
    delete(chat: string, wid: string): Promise<void> {
        return this.call({ method: "DELETE", path: "/messages", body: { chat, wid }, requiresInstance: true })
    }

    /** Marca mensagens recebidas como lidas (1 a 50 `wids`). Em grupo, informe `sender`. `POST /messages/read` */
    read(chat: string, wids: string[], options: ReadOptions = {}): Promise<void> {
        return this.call({
            method: "POST",
            path: "/messages/read",
            body: body({ chat, wids, sender: options.sender }),
            requiresInstance: true,
        })
    }

    /** Favorita (`true`) ou desfavorita (`false`) uma mensagem, só na sua conta. `POST /messages/star` */
    async star(chat: string, wid: string, starred: boolean, options: StarOptions = {}): Promise<Star> {
        const data = await this.data({
            method: "POST",
            path: "/messages/star",
            body: body({ chat, wid, sender: options.sender, starred }),
            requiresInstance: true,
        })

        return toStar(data)
    }

    /** Fixa (`true`) ou desafixa (`false`) uma mensagem para todos da conversa. `POST /messages/pin` */
    async pin(chat: string, wid: string, pinned: boolean, options: PinOptions = {}): Promise<Pin> {
        const data = await this.data({
            method: "POST",
            path: "/messages/pin",
            body: body({ chat, wid, sender: options.sender, pinned, duration: options.duration }),
            requiresInstance: true,
        })

        return toPin(data)
    }

    private async send(type: string, options: SendOptions, fields: Record<string, unknown>): Promise<Message> {
        const quoted = options.quoted
            ? body({ message: options.quoted.message, participant: options.quoted.participant })
            : undefined

        const data = await this.data({
            method: "POST",
            path: `/messages/${type}`,
            body: body({
                ...fields,
                delay: options.delay,
                composing: options.composing,
                quoted,
                forwarded: options.forwarded,
            }),
            requiresInstance: true,
        })

        return toMessage(data)
    }
}

function csv(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? (value.length > 0 ? value.join(",") : undefined) : value
}
