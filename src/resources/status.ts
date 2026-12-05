import { type StatusAudience, type StatusPosted, toStatusAudience, toStatusPosted } from "../models.js"
import { body, Resource, segment } from "./resource.js"

export interface StatusTextOptions {
    /** Cor de fundo `#RRGGBB`. Padrão `#128C7E`. */
    background?: string
}

export interface StatusMediaOptions {
    /** Legenda, até 1024 caracteres. */
    caption?: string
}

/**
 * `/status/*` — postar e apagar status (stories) do seu número. Exige instância.
 *
 * Ao vivo, sem fila: o status não aparece em `messages.list()`. Mídia aceita
 * `file_id` (`fil_…`, já processado) ou URL http(s); base64 não é aceito.
 * Postar e apagar exigem `messages:write`.
 *
 * ```ts
 * const status = await whappy.status.text("Promoção hoje!", { background: "#FF5722" })
 * await whappy.status.delete(status.wid)
 * ```
 */
export class Status extends Resource {
    /** Status de texto (até 700 caracteres, texto branco). `POST /status/text` */
    text(text: string, options: StatusTextOptions = {}): Promise<StatusPosted> {
        return this.post("text", { text, background: options.background })
    }

    /** Status de imagem. `POST /status/image` */
    image(image: string, options: StatusMediaOptions = {}): Promise<StatusPosted> {
        return this.post("image", { image, caption: options.caption })
    }

    /** Status de vídeo. `POST /status/video` */
    video(video: string, options: StatusMediaOptions = {}): Promise<StatusPosted> {
        return this.post("video", { video, caption: options.caption })
    }

    /** Status de voz (OGG/Opus, sem legenda). `POST /status/voice` */
    voice(voice: string): Promise<StatusPosted> {
        return this.post("voice", { voice })
    }

    /** Apaga um status para todos que receberam. `DELETE /status/{wid}` */
    delete(wid: string): Promise<void> {
        return this.call({ method: "DELETE", path: `/status/${segment(wid)}`, requiresInstance: true })
    }

    /** Regra de público dos status e quem receberia um postado agora. `GET /status/audience` */
    async audience(): Promise<StatusAudience> {
        return toStatusAudience(
            await this.data({ method: "GET", path: "/status/audience", requiresInstance: true }, "audience"),
        )
    }

    private async post(type: string, fields: Record<string, unknown>): Promise<StatusPosted> {
        const data = await this.data(
            { method: "POST", path: `/status/${type}`, body: body(fields), requiresInstance: true },
            "status",
        )

        return toStatusPosted(data)
    }
}
