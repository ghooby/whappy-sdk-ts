import type { DownloadMode, ReadMessagesMode, ReadStatusMode } from "../enums.js"
import { type Preferences as PreferencesResult, toPreferences } from "../models.js"
import { defined, Resource } from "./resource.js"

/**
 * Preferências a mudar. Só os campos enviados mudam (também nos objetos
 * aninhados). Aceito em `preferences.update()` e no pareamento.
 */
export interface PreferencesUpdate {
    /** Importa o histórico de conversas. Vale no próximo pareamento. */
    history?: boolean
    /** Histórico completo em vez do recente; só junto com `history`. Vale no próximo pareamento. */
    historyFull?: boolean
    download?: { mode?: DownloadMode }
    /** Vale na próxima conexão. */
    online?: { enabled?: boolean }
    read?: { messages?: ReadMessagesMode; status?: ReadStatusMode }
    /** `message` (até 1024 caracteres) é enviada a quem ligar; `null` limpa. */
    calls?: { reject?: boolean; message?: string | null }
}

/**
 * `/preferences` — o que a conexão faz sozinha (histórico, download de mídia,
 * online, leitura, chamadas). Exige instância. Funciona com a conexão desligada.
 */
export class Preferences extends Resource {
    /** Preferências atuais. `GET /preferences` */
    async get(): Promise<PreferencesResult> {
        return toPreferences(
            await this.data({ method: "GET", path: "/preferences", requiresInstance: true }, "preferences"),
        )
    }

    /** Muda só os campos enviados e devolve todas depois da mudança. Exige `session:write`. `PATCH /preferences` */
    async update(preferences: PreferencesUpdate): Promise<PreferencesResult> {
        const data = await this.data(
            { method: "PATCH", path: "/preferences", body: preferencesBody(preferences), requiresInstance: true },
            "preferences",
        )

        return toPreferences(data)
    }
}

/** Converte {@link PreferencesUpdate} no corpo snake_case da API. */
export function preferencesBody(preferences: PreferencesUpdate): Record<string, unknown> {
    return defined({
        history: preferences.history,
        history_full: preferences.historyFull,
        download: preferences.download && defined({ mode: preferences.download.mode }),
        online: preferences.online && defined({ enabled: preferences.online.enabled }),
        read: preferences.read && defined({ messages: preferences.read.messages, status: preferences.read.status }),
        calls: preferences.calls && defined({ reject: preferences.calls.reject, message: preferences.calls.message }),
    })
}
