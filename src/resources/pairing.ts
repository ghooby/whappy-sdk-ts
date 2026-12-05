import { type Pairing as PairingResult, type Qr, toPairing, toQr } from "../models.js"
import { type PreferencesUpdate, preferencesBody } from "./preferences.js"
import { body, Resource } from "./resource.js"

export interface PairingOptions {
    /** Preferências da nova conexão (as mesmas de `preferences.update()`). */
    preferences?: PreferencesUpdate
}

/**
 * `/pairing/*` — criar uma instância e pareá-la com um WhatsApp.
 *
 * `scan` e `code` criam a instância, então NÃO exigem `X-Instance-ID`; `qr` exige.
 *
 * ```ts
 * const pairing = await whappy.pairing.scan("Atendimento")
 * const qr = await whappy.withInstance(pairing.instance.id).pairing.qr()
 * ```
 */
export class Pairing extends Resource {
    /** Inicia pareamento por QR; o QR chega assíncrono — busque com `qr()`. `POST /pairing/scan` */
    async scan(name?: string, options: PairingOptions = {}): Promise<PairingResult> {
        return toPairing(
            await this.data({
                method: "POST",
                path: "/pairing/scan",
                body: body({ name, preferences: prefs(options) }),
            }),
        )
    }

    /**
     * Inicia pareamento por código: `.code` é o código a digitar no celular.
     * `phone` em formato internacional (E.164). `POST /pairing/code`
     */
    async code(phone: string, name?: string, options: PairingOptions = {}): Promise<PairingResult> {
        return toPairing(
            await this.data({
                method: "POST",
                path: "/pairing/code",
                body: body({ phone, name, preferences: prefs(options) }),
            }),
        )
    }

    /** QR atual da instância. Exige instância. `GET /pairing/qr` */
    async qr(): Promise<Qr> {
        return toQr(await this.data({ method: "GET", path: "/pairing/qr", requiresInstance: true }, "qr"))
    }
}

function prefs(options: PairingOptions): Record<string, unknown> | undefined {
    return options.preferences ? preferencesBody(options.preferences) : undefined
}
