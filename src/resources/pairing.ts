import { type Pairing as PairingResult, type Qr, toPairing, toQr } from "../models.js"
import { body, Resource } from "./resource.js"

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
    async scan(name?: string): Promise<PairingResult> {
        return toPairing(await this.data({ method: "POST", path: "/pairing/scan", body: body({ name }) }))
    }

    /**
     * Inicia pareamento por código: `.code` é o código a digitar no celular.
     * `phone` em formato internacional (E.164). `POST /pairing/code`
     */
    async code(phone: string, name?: string): Promise<PairingResult> {
        return toPairing(await this.data({ method: "POST", path: "/pairing/code", body: body({ phone, name }) }))
    }

    /** QR atual da instância. Exige instância. `GET /pairing/qr` */
    async qr(): Promise<Qr> {
        return toQr(await this.data({ method: "GET", path: "/pairing/qr", requiresInstance: true }, "qr"))
    }
}
