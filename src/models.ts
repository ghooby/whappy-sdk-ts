import {
    AudienceMode,
    DeliverySource,
    DownloadMode,
    ExpirationDuration,
    enumValue,
    FileStatus,
    GroupParticipation,
    GroupType,
    HealthState,
    InstanceStatus,
    InstanceType,
    MessageContext,
    MessageStatus,
    MessageType,
    PersonKind,
    PinDuration,
    PrivacyValue,
    ReadMessagesMode,
    ReadStatusMode,
    StatusType,
    WebhookType,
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

/** Página de uma listagem paginada (`GET /messages`, `GET /webhooks`, entregas). */
export interface Page<T> {
    readonly data: T[]
    readonly meta: PageMeta
    readonly links: PageLinks
}

export interface PageMeta {
    readonly currentPage: number
    readonly lastPage: number
    readonly perPage: number
    readonly total: number
    readonly from: number | null
    readonly to: number | null
    readonly path: string
}

export interface PageLinks {
    readonly first: string
    readonly last: string
    readonly prev: string | null
    readonly next: string | null
}

/** Resultado de `messages.star()`. */
export interface Star {
    readonly starred: boolean
}

/** Resultado de `messages.pin()`. `duration` é `null` ao desafixar. */
export interface Pin {
    readonly pinned: boolean
    readonly duration: PinDuration | null
}

/** Status (story) postado. Guarde o `wid` para apagar depois. */
export interface StatusPosted {
    readonly wid: string
    readonly type: StatusType | null
    readonly postedAt: Date | null
}

/** Quem recebe seus status: a regra (`mode` + `list`) e quem receberia agora (`recipients`). */
export interface StatusAudience {
    readonly mode: AudienceMode | null
    readonly list: string[]
    readonly recipients: string[]
}

/** Perfil do seu número (`GET /profile`) ou de um contato (`GET /contacts/{wid}/profile`). */
export interface Profile {
    readonly wid: string
    readonly jid: string | null
    readonly lid: string | null
    readonly phone: string | null
    readonly about: string | null
    readonly picture: string | null
    readonly business: boolean
}

/** Perfil comercial de um contato (`GET /contacts/{wid}/business`). */
export interface BusinessProfile {
    readonly wid: string
    readonly address: string | null
    readonly email: string | null
    readonly categories: Array<{ readonly id: string; readonly name: string }>
    readonly options: Record<string, string>
    readonly hoursTimeZone: string | null
    readonly hours: BusinessHours[]
}

export interface BusinessHours {
    readonly dayOfWeek: string
    readonly mode: string
    readonly openTime: string | null
    readonly closeTime: string | null
}

/** Privacidade do seu número (`GET`/`PATCH /profile/privacy`). */
export interface PrivacySettings {
    readonly lastSeen: PrivacyValue | null
    readonly online: PrivacyValue | null
    readonly profile: PrivacyValue | null
    readonly status: PrivacyValue | null
    readonly groupAdd: PrivacyValue | null
    readonly readReceipts: PrivacyValue | null
    readonly callAdd: PrivacyValue | null
}

/** Preferências da conexão: o que ela faz sozinha (`GET`/`PATCH /preferences`). */
export interface Preferences {
    /** Importa o histórico de conversas. Vale no próximo pareamento. */
    readonly history: boolean
    /** Histórico completo em vez do recente; só junto com `history`. Vale no próximo pareamento. */
    readonly historyFull: boolean
    readonly download: { readonly mode: DownloadMode | null }
    readonly online: { readonly enabled: boolean }
    readonly read: { readonly messages: ReadMessagesMode | null; readonly status: ReadStatusMode | null }
    readonly calls: { readonly reject: boolean; readonly message: string | null }
}

/** Contato sincronizado pela conexão (`GET /contacts`). */
export interface Contact {
    readonly wid: string
    readonly jid: string | null
    readonly lid: string | null
    readonly phone: string | null
    readonly name: string | null
    readonly short: string | null
    readonly notify: string | null
    readonly organization: string | null
    readonly self: boolean
    readonly hidden: boolean
}

/** Resultado de `contacts.check()` para um telefone. */
export interface PhoneStatus {
    readonly original: string
    readonly jid: string | null
    readonly phone: string | null
    readonly exists: boolean
    readonly isBusiness: boolean
    readonly verifiedName: string | null
}

/** Foto de perfil (`GET /pictures/{wid}`). A URL é do CDN do WhatsApp e expira rápido. */
export interface Picture {
    readonly url: string
}

/** Foto recém-trocada (`PUT /profile/photo`, `PUT /groups/{wid}/photo`). */
export interface UpdatedPicture {
    readonly id: string
}

/** Arquivo salvo no storage da Whappy (`POST /media/download`). */
export interface MediaFile {
    readonly id: string
    readonly name: string | null
    readonly mime: string | null
    readonly extension: string | null
    readonly size: number | null
    readonly sha256: string | null
    readonly url: string | null
    readonly width: number | null
    readonly height: number | null
    readonly duration: number | null
    readonly pages: number | null
}

/** Versão gerada por `/files/{id}/process` com preset. O `id` também é `file_id`. */
export interface FileVariant {
    readonly id: string
    readonly preset: string
    readonly url: string | null
}

/** Arquivo do storage da organização (`/files`). O `id` é o `file_id` dos envios. */
export interface StoredFile {
    readonly id: string
    readonly object: string
    readonly name: string
    /** `image`, `video`, `audio`, `document`, `sticker` ou `voice`. */
    readonly type: string
    /** `original` no que você subiu; o preset nas variantes. */
    readonly preset: string
    readonly mime: string
    readonly extension: string
    readonly size: number
    /** SHA-256 do conteúdo, em hexadecimal. */
    readonly hash: string
    readonly source: string
    readonly status: FileStatus | null
    readonly url: string | null
    /** Medidas lidas no processamento (`width`, `height`, `duration`, `pages`…). */
    readonly properties: Record<string, unknown> | null
    readonly thumbnail: { readonly id: string; readonly url: string | null } | null
    readonly variants: FileVariant[]
    /** `null` = não expira. */
    readonly expiresAt: Date | null
    readonly processedAt: Date | null
    readonly createdAt: Date | null
}

/** Uma pessoa no WhatsApp. `wid` é o JID de telefone quando existe, senão o LID. */
export interface Person {
    readonly wid: string
    readonly jid: string | null
    readonly lid: string | null
    readonly phone: string | null
    readonly name: string | null
    readonly kind: PersonKind | null
    readonly self: boolean
}

/** Participante de um grupo, com o papel dele. */
export interface GroupParticipant {
    readonly jid: string | null
    readonly lid: string | null
    readonly phone: string | null
    readonly name: string | null
    readonly self: boolean
    readonly participation: GroupParticipation | null
}

/** Grupo ou comunidade (comunidade é um grupo com `type` = `community`). */
export interface Group {
    readonly wid: string
    readonly owner: Person | null
    readonly type: GroupType | null
    /** Papel da sua conexão no grupo. */
    readonly participation: GroupParticipation | null
    readonly name: string | null
    readonly description: string | null
    /** Só admins mandam mensagem. */
    readonly announce: boolean
    readonly hidden: boolean
    /** Só admins editam as informações. */
    readonly locked: boolean
    /** Só admins adicionam participantes. */
    readonly restricted: boolean
    /** Entrada precisa de aprovação. */
    readonly approval: boolean
    readonly messageExpiration: {
        readonly enabled: boolean
        readonly expiration: number
        readonly duration: ExpirationDuration | null
    } | null
    /** Comunidade dona, quando há. */
    readonly parentWid: string | null
    readonly createdAt: Date | null
    /** Só vem preenchido com `participants: true`. */
    readonly participants: GroupParticipant[]
}

/** Pedido de entrada pendente num grupo. */
export interface GroupRequest {
    readonly requester: Person
    readonly requestedAt: Date | null
}

/** Resultado de `communities.link()`. */
export interface CommunityLink {
    readonly linked: string[]
    readonly failed: string[]
}

/** Resultado de `communities.unlink()`. */
export interface CommunityUnlink {
    readonly unlinked: string[]
    readonly failed: string[]
}

/** Webhook da organização (`/webhooks`). `secret` (`whsec_…`) assina as entregas: trate como senha. */
export interface Webhook {
    readonly id: string
    readonly object: string
    readonly name: string
    readonly url: string
    /** Topics assinados. `*` no fim vale como curinga; `*` sozinho assina tudo. */
    readonly events: string[]
    readonly secret: string
    readonly enabled: boolean
    readonly type: WebhookType | null
    /** IDs das conexões, só em webhook `scoped`. */
    readonly instances: string[]
    readonly createdAt: Date | null
    readonly updatedAt: Date | null
}

/** Uma tentativa de entrega de webhook. */
export interface Delivery {
    readonly id: string
    readonly object: string
    readonly source: DeliverySource | null
    /** Status HTTP que seu servidor respondeu. */
    readonly code: number | null
    readonly success: boolean
    /** Duração em milissegundos. */
    readonly duration: number | null
    readonly attempt: number
    readonly error: string | null
    readonly responseBody: string | null
    readonly event: DeliveryEvent
    readonly createdAt: Date | null
    readonly updatedAt: Date | null
}

/** Evento de uma entrega (use `id` em `webhooks.resend()`). */
export interface DeliveryEvent {
    readonly id: string
    readonly type: string
    readonly topic: string | null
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

export function toPage<T>(body: Raw, item: (data: Raw) => T): Page<T> {
    const meta = map(body.meta)
    const links = map(body.links)

    return {
        data: list(body.data).map((entry) => item(map(entry))),
        meta: {
            currentPage: int(meta.current_page),
            lastPage: int(meta.last_page),
            perPage: int(meta.per_page),
            total: int(meta.total),
            from: nullableInt(meta.from),
            to: nullableInt(meta.to),
            path: string(meta.path),
        },
        links: {
            first: string(links.first),
            last: string(links.last),
            prev: nullableString(links.prev),
            next: nullableString(links.next),
        },
    }
}

export function toStar(data: Raw): Star {
    return { starred: Boolean(data.starred) }
}

export function toPin(data: Raw): Pin {
    return { pinned: Boolean(data.pinned), duration: enumValue(PinDuration, data.duration) }
}

export function toStatusPosted(data: Raw): StatusPosted {
    return { wid: string(data.wid), type: enumValue(StatusType, data.type), postedAt: date(data.posted_at) }
}

export function toStatusAudience(data: Raw): StatusAudience {
    return { mode: enumValue(AudienceMode, data.mode), list: strings(data.list), recipients: strings(data.recipients) }
}

export function toProfile(data: Raw): Profile {
    return {
        wid: string(data.wid),
        jid: nullableString(data.jid),
        lid: nullableString(data.lid),
        phone: nullableString(data.phone),
        about: nullableString(data.about),
        picture: nullableString(data.picture),
        business: Boolean(data.business),
    }
}

export function toBusinessProfile(data: Raw): BusinessProfile {
    return {
        wid: string(data.wid),
        address: nullableString(data.address),
        email: nullableString(data.email),
        categories: list(data.categories).map((entry) => {
            const category = map(entry)

            return { id: string(category.id), name: string(category.name) }
        }),
        options: Object.fromEntries(Object.entries(map(data.options)).map(([key, value]) => [key, String(value)])),
        hoursTimeZone: nullableString(data.hours_time_zone),
        hours: list(data.hours).map((entry) => {
            const hours = map(entry)

            return {
                dayOfWeek: string(hours.day_of_week),
                mode: string(hours.mode),
                openTime: nullableString(hours.open_time),
                closeTime: nullableString(hours.close_time),
            }
        }),
    }
}

export function toPrivacySettings(data: Raw): PrivacySettings {
    return {
        lastSeen: enumValue(PrivacyValue, data.last_seen),
        online: enumValue(PrivacyValue, data.online),
        profile: enumValue(PrivacyValue, data.profile),
        status: enumValue(PrivacyValue, data.status),
        groupAdd: enumValue(PrivacyValue, data.group_add),
        readReceipts: enumValue(PrivacyValue, data.read_receipts),
        callAdd: enumValue(PrivacyValue, data.call_add),
    }
}

export function toPreferences(data: Raw): Preferences {
    const download = map(data.download)
    const online = map(data.online)
    const read = map(data.read)
    const calls = map(data.calls)

    return {
        history: Boolean(data.history),
        historyFull: Boolean(data.history_full),
        download: { mode: enumValue(DownloadMode, download.mode) },
        online: { enabled: Boolean(online.enabled) },
        read: { messages: enumValue(ReadMessagesMode, read.messages), status: enumValue(ReadStatusMode, read.status) },
        calls: { reject: Boolean(calls.reject), message: nullableString(calls.message) },
    }
}

export function toContact(data: Raw): Contact {
    return {
        wid: string(data.wid),
        jid: nullableString(data.jid),
        lid: nullableString(data.lid),
        phone: nullableString(data.phone),
        name: nullableString(data.name),
        short: nullableString(data.short),
        notify: nullableString(data.notify),
        organization: nullableString(data.organization),
        self: Boolean(data.self),
        hidden: Boolean(data.hidden),
    }
}

export function toPhoneStatus(data: Raw): PhoneStatus {
    return {
        original: string(data.original),
        jid: nullableString(data.jid),
        phone: nullableString(data.phone),
        exists: Boolean(data.exists),
        isBusiness: Boolean(data.is_business),
        verifiedName: nullableString(data.verified_name),
    }
}

export function toPicture(data: Raw): Picture {
    return { url: string(data.url) }
}

export function toUpdatedPicture(data: Raw): UpdatedPicture {
    return { id: string(data.id) }
}

export function toMediaFile(data: Raw): MediaFile {
    return {
        id: string(data.id),
        name: nullableString(data.name),
        mime: nullableString(data.mime),
        extension: nullableString(data.extension),
        size: nullableInt(data.size),
        sha256: nullableString(data.sha256),
        url: nullableString(data.url),
        width: nullableInt(data.width),
        height: nullableInt(data.height),
        duration: nullableInt(data.duration),
        pages: nullableInt(data.pages),
    }
}

export function toPerson(data: Raw): Person {
    return {
        wid: string(data.wid),
        jid: nullableString(data.jid),
        lid: nullableString(data.lid),
        phone: nullableString(data.phone),
        name: nullableString(data.name),
        kind: enumValue(PersonKind, data.kind),
        self: Boolean(data.self),
    }
}

export function toGroupParticipant(data: Raw): GroupParticipant {
    return {
        jid: nullableString(data.jid),
        lid: nullableString(data.lid),
        phone: nullableString(data.phone),
        name: nullableString(data.name),
        self: Boolean(data.self),
        participation: enumValue(GroupParticipation, data.participation),
    }
}

export function toGroup(data: Raw): Group {
    const owner = nullableMap(data.owner)
    const expiration = nullableMap(data.message_expiration)

    return {
        wid: string(data.wid),
        owner: owner ? toPerson(owner) : null,
        type: enumValue(GroupType, data.type),
        participation: enumValue(GroupParticipation, data.participation),
        name: nullableString(data.name),
        description: nullableString(data.description),
        announce: Boolean(data.announce),
        hidden: Boolean(data.hidden),
        locked: Boolean(data.locked),
        restricted: Boolean(data.restricted),
        approval: Boolean(data.approval),
        messageExpiration: expiration
            ? {
                  enabled: Boolean(expiration.enabled),
                  expiration: int(expiration.expiration),
                  duration: enumValue(ExpirationDuration, expiration.duration),
              }
            : null,
        parentWid: nullableString(data.parent_wid),
        createdAt: date(data.created_at),
        participants: list(data.participants).map((entry) => toGroupParticipant(map(entry))),
    }
}

export function toGroupRequest(data: Raw): GroupRequest {
    return { requester: toPerson(map(data.requester)), requestedAt: date(data.requested_at) }
}

export function toWebhook(data: Raw): Webhook {
    return {
        id: string(data.id),
        object: string(data.object, "webhook"),
        name: string(data.name),
        url: string(data.url),
        events: strings(data.events),
        secret: string(data.secret),
        enabled: Boolean(data.enabled),
        type: enumValue(WebhookType, data.type),
        instances: strings(data.instances),
        createdAt: date(data.created_at),
        updatedAt: date(data.updated_at),
    }
}

export function toDelivery(data: Raw): Delivery {
    return {
        id: string(data.id),
        object: string(data.object, "delivery"),
        source: enumValue(DeliverySource, data.source),
        code: nullableInt(data.code),
        success: Boolean(data.success),
        duration: nullableInt(data.duration),
        attempt: int(data.attempt),
        error: nullableString(data.error),
        responseBody: nullableString(data.response_body),
        event: toDeliveryEvent(map(data.event)),
        createdAt: date(data.created_at),
        updatedAt: date(data.updated_at),
    }
}

export function toDeliveryEvent(data: Raw): DeliveryEvent {
    return { id: string(data.id), type: string(data.type), topic: nullableString(data.topic) }
}

export function toStoredFile(data: Raw): StoredFile {
    const thumbnail = nullableMap(data.thumbnail)

    return {
        id: string(data.id),
        object: string(data.object, "file"),
        name: string(data.name),
        type: string(data.type),
        preset: string(data.preset),
        mime: string(data.mime),
        extension: string(data.extension),
        size: int(data.size),
        hash: string(data.hash),
        source: string(data.source),
        status: enumValue(FileStatus, data.status),
        url: nullableString(data.url),
        properties: nullableMap(data.properties),
        thumbnail: thumbnail ? { id: string(thumbnail.id), url: nullableString(thumbnail.url) } : null,
        variants: list(data.variants).map((entry) => {
            const variant = map(entry)

            return { id: string(variant.id), preset: string(variant.preset), url: nullableString(variant.url) }
        }),
        expiresAt: date(data.expires_at),
        processedAt: date(data.processed_at),
        createdAt: date(data.created_at),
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

/** Lista crua (ou vazia). */
export function list(value: unknown): unknown[] {
    return Array.isArray(value) ? value : []
}

/** Lista de strings (ou vazia). */
export function strings(value: unknown): string[] {
    return list(value).map(String)
}

function int(value: unknown): number {
    return nullableInt(value) ?? 0
}

function counters(value: unknown): Record<string, number> {
    return Object.fromEntries(Object.entries(map(value)).map(([key, count]) => [key, int(count)]))
}
