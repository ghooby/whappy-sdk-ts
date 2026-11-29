import { type Message, toMessage } from "../models.js"
import { body, Resource } from "./resource.js"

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
}

/** Telefones/JIDs/LIDs citados com `@` no texto ou legenda. */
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

/**
 * `/messages/*` — envio de mensagens. Exige instância (`X-Instance-ID`).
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

    private async send(type: string, options: SendOptions, fields: Record<string, unknown>): Promise<Message> {
        const quoted = options.quoted
            ? body({ message: options.quoted.message, participant: options.quoted.participant })
            : undefined

        const data = await this.data({
            method: "POST",
            path: `/messages/${type}`,
            body: body({ ...fields, delay: options.delay, composing: options.composing, quoted }),
            requiresInstance: true,
        })

        return toMessage(data)
    }
}
