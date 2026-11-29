import { SignatureVerificationError } from "../errors.js"

/** Header com a assinatura (hex minúsculo, 64 caracteres). */
export const SIGNATURE_HEADER = "X-Webhook-Signature"

/** Header com o timestamp (unix seconds) usado na assinatura. */
export const TIMESTAMP_HEADER = "X-Webhook-Timestamp"

/** Header com o número da tentativa de entrega (1, 2, …). */
export const ATTEMPT_HEADER = "X-Webhook-Attempt"

/** Tolerância padrão do timestamp, em segundos (5 minutos). */
export const DEFAULT_TOLERANCE = 300

/** Corpo bruto como recebido: string (`await req.text()`) ou bytes. */
export type Payload = string | Uint8Array

export interface VerifyOptions {
    /** Janela do timestamp em segundos (passado e futuro); `0` desliga. Default 300. */
    tolerance?: number
    /** Instante de referência em unix seconds (para testes); default agora. */
    now?: number
}

const encoder = new TextEncoder()

/**
 * Calcula a assinatura esperada — o mesmo cálculo que o Whappy faz no envio:
 *
 *     hex( HMAC-SHA256( "{timestamp}.{corpo bruto}", secret ) )
 *
 * Usa Web Crypto (`crypto.subtle`), então roda em Node 20+, Bun, Deno,
 * Cloudflare Workers e Vercel Edge.
 */
export async function sign(payload: Payload, timestamp: string | number, secret: string): Promise<string> {
    const mac = await crypto.subtle.sign("HMAC", await hmacKey(secret), signedContent(payload, timestamp))

    return [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

/**
 * Verifica a assinatura de um webhook. Resolve sem valor se válida; rejeita
 * com {@link SignatureVerificationError} caso contrário.
 *
 * Use sempre o corpo BRUTO recebido — nunca `JSON.stringify(req.body)`: o
 * Whappy envia o JSON com `\/` e `\uXXXX` escapados, e re-serializar muda os bytes.
 */
export async function verify(
    payload: Payload,
    signature: string | null | undefined,
    timestamp: string | number | null | undefined,
    secret: string,
    options: VerifyOptions = {},
): Promise<void> {
    const sig = (signature ?? "").trim().toLowerCase()
    const ts = String(timestamp ?? "").trim()

    if (sig === "") {
        throw new SignatureVerificationError(`Header ${SIGNATURE_HEADER} ausente.`)
    }

    if (!/^\d+$/.test(ts)) {
        throw new SignatureVerificationError(`Header ${TIMESTAMP_HEADER} ausente ou inválido.`)
    }

    const expected = hexToBytes(sig)
    // `subtle.verify` compara em tempo constante. Usa o timestamp EXATAMENTE como recebido.
    const valid =
        expected !== null &&
        (await crypto.subtle.verify("HMAC", await hmacKey(secret), expected, signedContent(payload, ts)))

    if (!valid) {
        throw new SignatureVerificationError(
            `Assinatura inválida: o corpo não confere com ${SIGNATURE_HEADER} (payload adulterado ou segredo errado).`,
        )
    }

    const tolerance = options.tolerance ?? DEFAULT_TOLERANCE

    if (tolerance > 0) {
        const age = (options.now ?? Math.floor(Date.now() / 1000)) - Number(ts)

        if (Math.abs(age) > tolerance) {
            throw new SignatureVerificationError(
                `Timestamp fora da tolerância (${age}s, limite ±${tolerance}s): possível replay.`,
            )
        }
    }
}

/** Versão booleana de {@link verify}, sem lançar. */
export async function isValid(
    payload: Payload,
    signature: string | null | undefined,
    timestamp: string | number | null | undefined,
    secret: string,
    options: VerifyOptions = {},
): Promise<boolean> {
    try {
        await verify(payload, signature, timestamp, secret, options)

        return true
    } catch (error) {
        if (error instanceof SignatureVerificationError) {
            return false
        }

        throw error
    }
}

function hmacKey(secret: string): Promise<CryptoKey> {
    return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
        "sign",
        "verify",
    ])
}

function signedContent(payload: Payload, timestamp: string | number): Uint8Array<ArrayBuffer> {
    const prefix = encoder.encode(`${timestamp}.`)
    const body = typeof payload === "string" ? encoder.encode(payload) : payload
    const content = new Uint8Array(prefix.length + body.length)

    content.set(prefix, 0)
    content.set(body, prefix.length)

    return content
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
    if (hex.length !== 64 || !/^[0-9a-f]+$/.test(hex)) {
        return null
    }

    const bytes = new Uint8Array(hex.length / 2)

    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
    }

    return bytes
}
