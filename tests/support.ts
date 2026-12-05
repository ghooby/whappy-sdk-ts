import type { HttpRequest, HttpResponse, Transport } from "../src/index.js"
import { Whappy } from "../src/index.js"
import vectors from "./fixtures/webhook-vectors.json"

/**
 * Transport de teste: enfileira respostas e grava o que foi enviado, sem tocar
 * a rede — a prova de que o núcleo não depende do `fetch`.
 */
export class FakeTransport implements Transport {
    readonly calls: HttpRequest[] = []
    private readonly queue: Array<HttpResponse | Error> = []

    push(body: unknown, status = 200, headers: Record<string, string> = {}): this {
        this.queue.push(json(status, body, headers))

        return this
    }

    pushRaw(response: HttpResponse): this {
        this.queue.push(response)

        return this
    }

    fail(error: Error): this {
        this.queue.push(error)

        return this
    }

    async send(request: HttpRequest): Promise<HttpResponse> {
        this.calls.push(request)
        const next = this.queue.shift()

        if (next instanceof Error) {
            throw next
        }

        return next ?? json(500, { code: "INTERNAL_ERROR", message: `Sem stub para ${request.method} ${request.url}` })
    }

    last(): HttpRequest {
        const call = this.calls.at(-1)

        if (!call) {
            throw new Error("Nenhuma chamada feita")
        }

        return call
    }

    lastBody(): unknown {
        const body = this.last().body

        return body === null ? null : JSON.parse(typeof body === "string" ? body : new TextDecoder().decode(body))
    }
}

export function json(status: number, body: unknown, headers: Record<string, string> = {}): HttpResponse {
    return { status, headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) }
}

export function client(transport: FakeTransport, instanceId: string | null = "ins_test", maxRetries = 0): Whappy {
    return new Whappy("key_test", { instanceId, maxRetries, transport })
}

/** Corpos copiados dos exemplos do OpenAPI do Whappy. */
export function messageResponse(type = "text", status = "queued") {
    return {
        data: {
            id: "msg_01j9x8k2m3n4p5q6r7s8t9v0w1",
            object: "message",
            type,
            to: "5514996123456@s.whatsapp.net",
            context: null,
            status,
            code: null,
            wid: "WID_A1B2C3D4E5F6G7H8",
            metadata: null,
            expires_at: null,
            ready_at: "2026-08-12T23:35:50.000000Z",
            processed_at: null,
            queued_at: "2026-08-12T23:35:50.000000Z",
            sending_at: null,
            sent_at: null,
            delivered_at: null,
            failed_at: null,
            canceled_at: null,
            created_at: "2026-08-12T23:35:50.000000Z",
            updated_at: "2026-08-12T23:35:50.000000Z",
            instance: { id: "ins_01j9x8k2m3n4p5q6r7s8t9v0w1", object: "instance" },
        },
        code: "SUCCESS",
    }
}

export function instanceData() {
    return {
        id: "ins_01j9x8k2m3n4p5q6r7s8t9v0w1",
        object: "instance",
        name: "Atendimento",
        phone: null,
        device: null,
        jid: null,
        lid: null,
        profile_name: null,
        profile_picture: null,
        type: "personal",
        status: "created",
        paired_at: null,
        connected_at: null,
        disconnected_at: null,
        banned_at: null,
        ban_expires_at: null,
        created_at: "2026-08-12T23:35:50.000000Z",
        updated_at: "2026-08-12T23:35:50.000000Z",
    }
}

export function healthResponse() {
    return {
        code: "SUCCESS",
        data: {
            health: {
                state: "ready" as string,
                can: { send: true },
                connection: { connected: true, paired: true, unstable: false },
                sync: { active: false, elapsed: 0, pending: [], history_blobs_pending: 0 },
                session: {
                    id: "sess_01j9x8k2m3n4p5q6r7s8t9v0w1",
                    uptime: 734521,
                    drops: 0,
                    events: { live: 42, offline: 3, history: 0, resync: 0 },
                    messages: { live: 18, offline: 1, history: 0, outgoing: 9 },
                } as Record<string, unknown> | null,
                instance: {
                    status: "connected",
                    paired_at: "2026-07-01T14:22:10.000000Z",
                    last_connected_at: "2026-08-12T22:10:03.000000Z",
                    banned_at: null,
                    ban_expires_at: null,
                },
            },
        },
    }
}

export interface Vector {
    name: string
    secret: string
    timestamp: string
    attempt: string
    payload: string
    signature: string
}

/** Vetores compartilhados com o SDK PHP — gerados pelo mesmo código que assina os webhooks no Whappy. */
export const webhookVectors: Vector[] = vectors.vectors

/** Envelope de sucesso `{code, data}`. */
export function ok(data: unknown = undefined) {
    return data === undefined ? { code: "SUCCESS" } : { code: "SUCCESS", data }
}

export function personData() {
    return {
        wid: "5514996123456@s.whatsapp.net",
        jid: "5514996123456@s.whatsapp.net",
        lid: "123456789012345@lid",
        phone: "5514996123456",
        name: "Maria",
        kind: "contact",
        self: false,
    }
}

export function groupData() {
    return {
        wid: "120363000000000000@g.us",
        owner: { ...personData(), kind: "self", self: true },
        type: "regular",
        participation: "owner",
        name: "Equipe",
        description: "Grupo da equipe",
        announce: false,
        hidden: false,
        locked: true,
        restricted: false,
        approval: true,
        message_expiration: { enabled: true, expiration: 604800, duration: "7d" },
        parent_wid: null,
        created_at: "2026-08-12T23:35:50.000000Z",
        participants: [
            {
                jid: "5514996123456@s.whatsapp.net",
                lid: "123456789012345@lid",
                phone: "5514996123456",
                name: "Maria",
                self: false,
                participation: "admin",
            },
        ],
    }
}

export function webhookData() {
    return {
        id: "whk_01j9x8k2m3n4p5q6r7s8t9v0w1",
        object: "webhook",
        name: "CRM",
        url: "https://crm.exemplo.com/whappy",
        events: ["contact:new/*"],
        secret: "whsec_abc",
        enabled: true,
        type: "scoped",
        instances: ["ins_01j9x8k2m3n4p5q6r7s8t9v0w1"],
        created_at: "2026-08-12T23:35:50.000000Z",
        updated_at: "2026-08-12T23:35:50.000000Z",
    }
}

export function pageOf(data: unknown[], page = 1) {
    return {
        code: "SUCCESS",
        data,
        meta: { current_page: page, last_page: 3, per_page: 24, total: 60, from: 1, to: 24, path: "https://x" },
        links: { first: "https://x?page=1", last: "https://x?page=3", prev: null, next: "https://x?page=2" },
    }
}

export function preferencesData() {
    return {
        history: true,
        history_full: false,
        download: { mode: "async" },
        online: { enabled: false },
        read: { messages: "on_demand", status: "off" },
        calls: { reject: true, message: "Não atendo ligações." },
    }
}

export function fileData(overrides: Record<string, unknown> = {}) {
    return {
        id: "fil_01k9x2q8m4n6p7r3s5t2v8w0yz",
        object: "file",
        name: "catalogo.jpg",
        type: "image",
        preset: "original",
        mime: "image/jpeg",
        extension: "jpg",
        size: 3,
        hash: "039058c6f2c0cb492c533b0a4d14ef77cc0f78abccced5287d84a1a2011cfb81",
        source: "upload",
        status: "pending",
        url: null,
        properties: null,
        thumbnail: null,
        variants: [],
        expires_at: null,
        processed_at: null,
        created_at: "2026-12-05T14:01:58.000000Z",
        ...overrides,
    }
}
