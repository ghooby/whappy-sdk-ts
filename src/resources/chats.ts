import type { DisappearingDuration, PresenceType } from "../enums.js"
import { body, Resource, segment } from "./resource.js"

export interface MuteOptions {
    /** Por quantos segundos silenciar. Sem valor, silencia sem prazo. */
    duration?: number
}

export interface DeleteChatOptions {
    /** Apagar também a mídia. Padrão `false`. */
    deleteMedia?: boolean
}

export interface PresenceOptions {
    /** Em milissegundos, até 60000. */
    duration?: number
}

/**
 * `/chats/{wid}/*` — organizar a lista de conversas como no celular. Exige
 * instância. `wid` é o do chat (`…@s.whatsapp.net`, `…@g.us`). Ações ao vivo,
 * sem fila; exigem `chats:write`.
 *
 * ```ts
 * await whappy.chats.pin("5511999999999@s.whatsapp.net")
 * await whappy.chats.presence("5511999999999@s.whatsapp.net", PresenceType.Typing, { duration: 3000 })
 * ```
 */
export class Chats extends Resource {
    /** Silencia as notificações. `PUT /chats/{wid}/mute` */
    mute(wid: string, options: MuteOptions = {}): Promise<void> {
        return this.toggle("PUT", wid, "mute", body({ duration: options.duration }))
    }

    /** Volta a notificar. `DELETE /chats/{wid}/mute` */
    unmute(wid: string): Promise<void> {
        return this.toggle("DELETE", wid, "mute")
    }

    /** Fixa o chat. `PUT /chats/{wid}/pin` */
    pin(wid: string): Promise<void> {
        return this.toggle("PUT", wid, "pin")
    }

    /** Desafixa o chat. `DELETE /chats/{wid}/pin` */
    unpin(wid: string): Promise<void> {
        return this.toggle("DELETE", wid, "pin")
    }

    /** Arquiva o chat. `PUT /chats/{wid}/archive` */
    archive(wid: string): Promise<void> {
        return this.toggle("PUT", wid, "archive")
    }

    /** Desarquiva o chat. `DELETE /chats/{wid}/archive` */
    unarchive(wid: string): Promise<void> {
        return this.toggle("DELETE", wid, "archive")
    }

    /** Marca o chat como lido. `PUT /chats/{wid}/read` */
    markRead(wid: string): Promise<void> {
        return this.toggle("PUT", wid, "read")
    }

    /** Marca o chat como não lido. `DELETE /chats/{wid}/read` */
    markUnread(wid: string): Promise<void> {
        return this.toggle("DELETE", wid, "read")
    }

    /** Apaga o chat. `DELETE /chats/{wid}` */
    delete(wid: string, options: DeleteChatOptions = {}): Promise<void> {
        const fields = body({ delete_media: options.deleteMedia })

        return this.call({
            method: "DELETE",
            path: `/chats/${segment(wid)}`,
            ...(Object.keys(fields).length > 0 ? { body: fields } : {}),
            requiresInstance: true,
        })
    }

    /** Mostra "digitando…" (`typing`), "gravando áudio…" (`recording`) ou para (`paused`). `POST /chats/{wid}/presence` */
    presence(wid: string, type: PresenceType, options: PresenceOptions = {}): Promise<void> {
        return this.toggle("POST", wid, "presence", body({ type, duration: options.duration }))
    }

    /**
     * Liga (`24h`, `7d`, `90d`) ou desliga (`off`) a mensagem temporária na
     * conversa. Devolve a duração aplicada. `PUT /chats/{wid}/disappearing`
     */
    async disappearing(wid: string, duration: DisappearingDuration): Promise<string> {
        const data = await this.data({
            method: "PUT",
            path: `/chats/${segment(wid)}/disappearing`,
            body: { duration },
            requiresInstance: true,
        })

        return typeof data.duration === "string" ? data.duration : duration
    }

    private toggle(
        method: "PUT" | "POST" | "DELETE",
        wid: string,
        action: string,
        fields?: Record<string, unknown>,
    ): Promise<void> {
        return this.call({
            method,
            path: `/chats/${segment(wid)}/${action}`,
            ...(fields !== undefined && Object.keys(fields).length > 0 ? { body: fields } : {}),
            requiresInstance: true,
        })
    }
}
