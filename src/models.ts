import {
    enumValue,
    HealthState,
    InstanceStatus,
    InstanceType,
    MessageContext,
    MessageStatus,
    MessageType,
} from "./enums.js"

// Respostas da API já convertidas: snake_case → camelCase, datas ISO-8601 →
// `Date` (ou `null`), enums desconhecidos → `null`. Campos desconhecidos são
// ignorados. Cada `toX()` mapeia os campos à mão, como os `fromArray()` do SDK PHP.

type Raw = Record<string, unknown>

/** Referência a outro objeto não expandido: só `{id, object}`. */
export interface Reference {
    readonly id: string
    readonly object: string
}

/**
 * Mensagem enviada (`POST /messages/*`).
 *
 * O envio é assíncrono: o que volta é o registro recém-criado (`queued`, ou
 * `pending` se a mídia ainda está processando), não a confirmação de entrega.
 */
export interface Message {
    readonly id: string
    readonly object: string
    readonly type: MessageType | null
    readonly to: string
    readonly context: MessageContext | null
    readonly status: MessageStatus | null
    /** AppCode do motivo da falha (só quando `status` é `failed`). */
    readonly code: string | null
    /** WID da mensagem no WhatsApp — use em `quoted` para responder. */
    readonly wid: string
    readonly metadata: Raw | null
    readonly expiresAt: Date | null
    readonly readyAt: Date | null
    readonly processedAt: Date | null
    readonly queuedAt: Date | null
    readonly sendingAt: Date | null
    readonly sentAt: Date | null
    readonly deliveredAt: Date | null
    readonly failedAt: Date | null
    readonly canceledAt: Date | null
    readonly createdAt: Date | null
    readonly updatedAt: Date | null
    readonly instance: Reference | null
}

/** Instância — uma conexão de WhatsApp (`ins_…`). O `id` vai no header `X-Instance-ID`. */
export interface Instance {
    readonly id: string
    readonly object: string
    readonly name: string | null
    readonly phone: string | null
    readonly device: string | null
    readonly jid: string | null
    readonly lid: string | null
    readonly profileName: string | null
    readonly profilePicture: string | null
    readonly type: InstanceType | null
    readonly status: InstanceStatus | null
    readonly pairedAt: Date | null
    readonly connectedAt: Date | null
    readonly disconnectedAt: Date | null
    readonly bannedAt: Date | null
    readonly banExpiresAt: Date | null
    readonly createdAt: Date | null
    readonly updatedAt: Date | null
}

/**
 * Pareamento iniciado (`POST /pairing/scan` ou `/pairing/code`).
 *
 * `code` só vem no pareamento por código (ex.: `1XSK-QX5X`). No `scan`, o QR
 * chega de forma assíncrona — busque com `pairing.qr()`.
 */
export interface Pairing {
    readonly instance: Instance
    readonly code: string | null
}

/** QR atual (`GET /pairing/qr`): `code` é o link `https://wa.me/settings/linked_devices#…`. */
export interface Qr {
    readonly code: string
}

/** `GET /ping` — a API devolve `IsConnected` em PascalCase; aqui vira `isConnected`. */
export interface Ping {
    readonly isConnected: boolean
}

/** Saúde da instância (`GET /health`), espelhando `data.health`. */
export interface Health {
    readonly state: HealthState | null
    readonly can: { readonly send: boolean }
    readonly connection: { readonly connected: boolean; readonly paired: boolean; readonly unstable: boolean }
    readonly sync: {
        readonly active: boolean
        readonly elapsed: number
        readonly pending: string[]
        readonly historyBlobsPending: number
    }
    /** Null fora de um episódio de conexão em curso. */
    readonly session: HealthSession | null
    readonly instance: {
        readonly status: InstanceStatus | null
        readonly pairedAt: Date | null
        readonly lastConnectedAt: Date | null
        readonly bannedAt: Date | null
        readonly banExpiresAt: Date | null
    }
}

/** `health.session` — `events`/`messages` são contadores por origem (`live`, `offline`, …). */
export interface HealthSession {
    readonly id: string
    readonly uptime: number
    readonly drops: number
    readonly events: Record<string, number>
    readonly messages: Record<string, number>
}

export function toMessage(data: Raw): Message {
    const instance = nullableMap(data.instance)

    return {
        id: string(data.id),
        object: string(data.object, "message"),
        type: enumValue(MessageType, data.type),
        to: string(data.to),
        context: enumValue(MessageContext, data.context),
        status: enumValue(MessageStatus, data.status),
        code: nullableString(data.code),
        wid: string(data.wid),
        metadata: nullableMap(data.metadata),
        expiresAt: date(data.expires_at),
        readyAt: date(data.ready_at),
        processedAt: date(data.processed_at),
        queuedAt: date(data.queued_at),
        sendingAt: date(data.sending_at),
        sentAt: date(data.sent_at),
        deliveredAt: date(data.delivered_at),
        failedAt: date(data.failed_at),
        canceledAt: date(data.canceled_at),
        createdAt: date(data.created_at),
        updatedAt: date(data.updated_at),
        instance: instance ? { id: string(instance.id), object: string(instance.object) } : null,
    }
}

export function toInstance(data: Raw): Instance {
    return {
        id: string(data.id),
        object: string(data.object, "instance"),
        name: nullableString(data.name),
        phone: nullableString(data.phone),
        device: nullableString(data.device),
        jid: nullableString(data.jid),
        lid: nullableString(data.lid),
        profileName: nullableString(data.profile_name),
        profilePicture: nullableString(data.profile_picture),
        type: enumValue(InstanceType, data.type),
        status: enumValue(InstanceStatus, data.status),
        pairedAt: date(data.paired_at),
        connectedAt: date(data.connected_at),
        disconnectedAt: date(data.disconnected_at),
        bannedAt: date(data.banned_at),
        banExpiresAt: date(data.ban_expires_at),
        createdAt: date(data.created_at),
        updatedAt: date(data.updated_at),
    }
}

export function toPairing(data: Raw): Pairing {
    return { instance: toInstance(map(data.instance)), code: nullableString(data.code) }
}

export function toQr(data: Raw): Qr {
    return { code: string(data.code) }
}

export function toPing(data: Raw): Ping {
    return { isConnected: Boolean(data.IsConnected) }
}

export function toHealth(data: Raw): Health {
    const can = map(data.can)
    const connection = map(data.connection)
    const sync = map(data.sync)
    const session = nullableMap(data.session)
    const instance = map(data.instance)

    return {
        state: enumValue(HealthState, data.state),
        can: { send: Boolean(can.send) },
        connection: {
            connected: Boolean(connection.connected),
            paired: Boolean(connection.paired),
            unstable: Boolean(connection.unstable),
        },
        sync: {
            active: Boolean(sync.active),
            elapsed: int(sync.elapsed),
            pending: Array.isArray(sync.pending) ? sync.pending.map(String) : [],
            historyBlobsPending: int(sync.history_blobs_pending),
        },
        session: session
            ? {
                  id: string(session.id),
                  uptime: int(session.uptime),
                  drops: int(session.drops),
                  events: counters(session.events),
                  messages: counters(session.messages),
              }
            : null,
        instance: {
            status: enumValue(InstanceStatus, instance.status),
            pairedAt: date(instance.paired_at),
            lastConnectedAt: date(instance.last_connected_at),
            bannedAt: date(instance.banned_at),
            banExpiresAt: date(instance.ban_expires_at),
        },
    }
}

// Helpers de hidratação — os mesmos do `Model` do SDK PHP.

export function map(value: unknown): Raw {
    return nullableMap(value) ?? {}
}

export function nullableMap(value: unknown): Raw | null {
    return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null
}

export function nullableString(value: unknown): string | null {
    return typeof value === "string" ? value : null
}

export function date(value: unknown): Date | null {
    if (typeof value !== "string" || value === "") {
        return null
    }

    const parsed = new Date(value)

    return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function nullableInt(value: unknown): number | null {
    if (typeof value === "number" && Number.isFinite(value)) {
        return Math.trunc(value)
    }

    if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
        return Math.trunc(Number(value))
    }

    return null
}

function string(value: unknown, fallback = ""): string {
    return typeof value === "string" ? value : fallback
}

function int(value: unknown): number {
    return nullableInt(value) ?? 0
}

function counters(value: unknown): Record<string, number> {
    return Object.fromEntries(Object.entries(map(value)).map(([key, count]) => [key, int(count)]))
}
