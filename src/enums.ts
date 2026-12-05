// Valores fixos da API. `EventType` e `EventTopic` espelham os enums do backend
// (app/Enums/EventType.php e EventTopic.php); os demais seguem o OpenAPI.
// Cada um é um objeto `as const` (para usar como `MessageStatus.Queued`) e um
// tipo união dos valores (para tipar campos como `MessageStatus`).

/** Tipo da mensagem (`Message.type`). */
export const MessageType = {
    Text: "text",
    Image: "image",
    Video: "video",
    Audio: "audio",
    Voice: "voice",
    Document: "document",
    Location: "location",
    Contact: "contact",
    Sticker: "sticker",
    /** Reação enviada por `POST /messages/reaction`. */
    Reaction: "reaction",
} as const
export type MessageType = (typeof MessageType)[keyof typeof MessageType]

/** Status da mensagem enviada. `pending` quando ainda depende de processamento de mídia; `queued` quando já está na fila de envio. O resultado real chega depois por webhook. */
export const MessageStatus = {
    Pending: "pending",
    Queued: "queued",
    Sent: "sent",
    Delivered: "delivered",
    Failed: "failed",
    Canceled: "canceled",
} as const
export type MessageStatus = (typeof MessageStatus)[keyof typeof MessageStatus]

/** Contexto do chat de destino da mensagem (`Message.context`). */
export const MessageContext = {
    Contact: "contact",
    Group: "group",
    Newsletter: "newsletter",
    Status: "status",
    Self: "self",
    MetaAi: "meta-ai",
    Bot: "bot",
    Unknown: "unknown",
} as const
export type MessageContext = (typeof MessageContext)[keyof typeof MessageContext]

/** Estado consolidado da instância em `GET /health` (`Health.state`). */
export const HealthState = {
    Banned: "banned",
    Unpaired: "unpaired",
    Disconnected: "disconnected",
    Unstable: "unstable",
    Syncing: "syncing",
    Ready: "ready",
} as const
export type HealthState = (typeof HealthState)[keyof typeof HealthState]

/** Status da instância (conexão de WhatsApp). */
export const InstanceStatus = {
    Created: "created",
    Pairing: "pairing",
    Connected: "connected",
    Disconnected: "disconnected",
    Unpaired: "unpaired",
    TemporaryBanned: "temporary_banned",
    PermanentlyBanned: "permanently_banned",
} as const
export type InstanceStatus = (typeof InstanceStatus)[keyof typeof InstanceStatus]

/** Tipo da conta de WhatsApp da instância. */
export const InstanceType = {
    Personal: "personal",
    Business: "business",
} as const
export type InstanceType = (typeof InstanceType)[keyof typeof InstanceType]

/** Duração de mensagem temporária aceita na escrita (`profile.disappearing`, `chats.disappearing`, `groups.ephemeral`). */
export const DisappearingDuration = {
    Off: "off",
    Day: "24h",
    Week: "7d",
    Quarter: "90d",
} as const
export type DisappearingDuration = (typeof DisappearingDuration)[keyof typeof DisappearingDuration]

/** Por quanto tempo uma mensagem fica fixada (`messages.pin`). Padrão `7d`. */
export const PinDuration = {
    Day: "24h",
    Week: "7d",
    Month: "30d",
} as const
export type PinDuration = (typeof PinDuration)[keyof typeof PinDuration]

/** Indicador mostrado no chat por `chats.presence`. */
export const PresenceType = {
    Typing: "typing",
    Recording: "recording",
    Paused: "paused",
} as const
export type PresenceType = (typeof PresenceType)[keyof typeof PresenceType]

/** Tipo de status (story) postado. */
export const StatusType = {
    Text: "text",
    Image: "image",
    Video: "video",
    Voice: "voice",
} as const
export type StatusType = (typeof StatusType)[keyof typeof StatusType]

/** Regra de público dos seus status, configurada no celular (`status.audience`). */
export const AudienceMode = {
    Contacts: "contacts",
    Blacklist: "blacklist",
    Whitelist: "whitelist",
} as const
export type AudienceMode = (typeof AudienceMode)[keyof typeof AudienceMode]

/**
 * Valores das configurações de privacidade (`profile.privacy`). Nem todo campo
 * aceita todos: veja {@link PrivacyUpdate}. `contact_blacklist` só aparece na
 * leitura — a API não consegue escolhê-lo.
 */
export const PrivacyValue = {
    All: "all",
    Contacts: "contacts",
    ContactBlacklist: "contact_blacklist",
    None: "none",
    MatchLastSeen: "match_last_seen",
    Known: "known",
} as const
export type PrivacyValue = (typeof PrivacyValue)[keyof typeof PrivacyValue]

/** Tipo do grupo. Comunidade é um grupo com `type` = `community`. */
export const GroupType = {
    Regular: "regular",
    Community: "community",
    Announcement: "announcement",
    Subgroup: "subgroup",
} as const
export type GroupType = (typeof GroupType)[keyof typeof GroupType]

/** Papel de alguém (ou da sua conexão) no grupo. */
export const GroupParticipation = {
    None: "none",
    Member: "member",
    Admin: "admin",
    SuperAdmin: "super_admin",
    Owner: "owner",
} as const
export type GroupParticipation = (typeof GroupParticipation)[keyof typeof GroupParticipation]

/** Duração da mensagem temporária lida de um grupo (`custom` quando não bate com os tempos padrão). */
export const ExpirationDuration = {
    Off: "off",
    Day: "24h",
    Week: "7d",
    Quarter: "90d",
    Custom: "custom",
} as const
export type ExpirationDuration = (typeof ExpirationDuration)[keyof typeof ExpirationDuration]

/** Que tipo de conta é uma {@link Person}. */
export const PersonKind = {
    Self: "self",
    Contact: "contact",
    Bot: "bot",
    MetaAi: "meta-ai",
    Unknown: "unknown",
} as const
export type PersonKind = (typeof PersonKind)[keyof typeof PersonKind]

/** Configuração do grupo alterada por `groups.setting`. */
export const GroupSetting = {
    SendMessages: "send_messages",
    EditGroupInfo: "edit_group_info",
    ApproveParticipants: "approve_participants",
    AddParticipants: "add_participants",
} as const
export type GroupSetting = (typeof GroupSetting)[keyof typeof GroupSetting]

/** Quem pode, numa {@link GroupSetting}. */
export const GroupPolicy = {
    Anyone: "anyone",
    Admins: "admins",
} as const
export type GroupPolicy = (typeof GroupPolicy)[keyof typeof GroupPolicy]

/** Ação sobre participantes (`groups.participants`). */
export const ParticipantAction = {
    Add: "add",
    Remove: "remove",
    Promote: "promote",
    Demote: "demote",
} as const
export type ParticipantAction = (typeof ParticipantAction)[keyof typeof ParticipantAction]

/** Decisão sobre pedidos de entrada (`groups.resolveRequests`). */
export const RequestAction = {
    Approve: "approve",
    Reject: "reject",
} as const
export type RequestAction = (typeof RequestAction)[keyof typeof RequestAction]

/** Download automático de mídia recebida (`preferences.download.mode`). */
export const DownloadMode = {
    Off: "off",
    Sync: "sync",
    Async: "async",
} as const
export type DownloadMode = (typeof DownloadMode)[keyof typeof DownloadMode]

/** Quando marcar como lidas as mensagens recebidas (`preferences.read.messages`). */
export const ReadMessagesMode = {
    Immediately: "immediately",
    Delayed: "delayed",
    OnDemand: "on_demand",
    Off: "off",
} as const
export type ReadMessagesMode = (typeof ReadMessagesMode)[keyof typeof ReadMessagesMode]

/** Quando marcar como vistos os status recebidos (`preferences.read.status`). */
export const ReadStatusMode = {
    Immediately: "immediately",
    Delayed: "delayed",
    Off: "off",
} as const
export type ReadStatusMode = (typeof ReadStatusMode)[keyof typeof ReadStatusMode]

/** Alcance do webhook: `global` recebe de todas as conexões; `scoped`, só das listadas em `instances`. */
export const WebhookType = {
    Global: "global",
    Scoped: "scoped",
} as const
export type WebhookType = (typeof WebhookType)[keyof typeof WebhookType]

/** Origem de uma entrega de webhook: `manual` é reenvio. */
export const DeliverySource = {
    Automatic: "automatic",
    Manual: "manual",
} as const
export type DeliverySource = (typeof DeliverySource)[keyof typeof DeliverySource]

/** Ambiente do evento de webhook. */
export const Environment = {
    Live: "live",
    Test: "test",
} as const
export type Environment = (typeof Environment)[keyof typeof Environment]

/** Categoria grossa do evento de webhook (campo `type`, ex.: `message.received`). Valores que o SDK ainda não conhece viram `null` em `Event.type`; o valor cru fica em `Event.typeString`. */
export const EventType = {
    InviteCreated: "invite.created",
    InviteAccepted: "invite.accepted",

    MemberJoined: "member.joined",
    MemberRemoved: "member.removed",

    OrganizationCreated: "organization.created",
    OrganizationUpdated: "organization.updated",

    RoleCreated: "role.created",
    RoleUpdated: "role.updated",
    RoleDeleted: "role.deleted",

    ApiKeyCreated: "api_key.created",
    ApiKeyDeleted: "api_key.deleted",

    WebhookCreated: "webhook.created",
    WebhookUpdated: "webhook.updated",
    WebhookDeleted: "webhook.deleted",

    WebsocketPong: "websocket.pong",

    MessageReceived: "message.received",
    MessageStatus: "message.status",
    MessageReaction: "message.reaction",
    ChatUpdated: "chat.updated",
    GroupUpdated: "group.updated",
    ContactUpdated: "contact.updated",
    CommunityUpdated: "community.updated",
    NewsletterUpdated: "newsletter.updated",
    SessionUpdated: "session.updated",
    PairingUpdated: "pairing.updated",
    FileUpdated: "file.updated",
    ProcessingUpdated: "processing.updated",
    MediaUpdated: "media.updated",
    PrivacyUpdated: "privacy.updated",
    BlocklistUpdated: "blocklist.updated",
    CallUpdated: "call.updated",
    StatusUpdated: "status.updated",
} as const
export type EventType = (typeof EventType)[keyof typeof EventType]

/** Topic granular do evento de webhook (campo `topic`, ex.: `contact:new/text`) — é o que o webhook assina no cadastro. Valores desconhecidos viram `null` em `Event.topic`; o valor cru fica em `Event.topicString`. */
export const EventTopic = {
    InviteCreated: "invite:created",
    InviteAccepted: "invite:accepted",

    MemberJoined: "member:joined",
    MemberRemoved: "member:removed",

    OrganizationCreated: "organization:created",
    OrganizationUpdated: "organization:updated",

    RoleCreated: "role:created",
    RoleUpdated: "role:updated",
    RoleDeleted: "role:deleted",

    ApiKeyCreated: "api_key:created",
    ApiKeyDeleted: "api_key:deleted",

    WebhookCreated: "webhook:created",
    WebhookUpdated: "webhook:updated",
    WebhookDeleted: "webhook:deleted",

    WebsocketPong: "websocket:pong",

    BlocklistChanged: "blocklist:changed",

    ChatStateRead: "chat:state/read",
    ChatStateCleared: "chat:state/cleared",
    ChatStateDeleted: "chat:state/deleted",

    ChatChangedPresence: "chat:changed/presence",
    ChatChangedMute: "chat:changed/mute",
    ChatChangedPin: "chat:changed/pin",
    ChatChangedArchive: "chat:changed/archive",

    ChatMessageStarred: "chat:message/starred",
    ChatMessageDeleted: "chat:message/deleted",

    CommunityChangedPhoto: "community:changed/photo",
    CommunityChangedName: "community:changed/name",
    CommunityChangedDescription: "community:changed/description",
    CommunityChangedLocked: "community:changed/locked",
    CommunityChangedAnnounce: "community:changed/announce",
    CommunityChangedApproval: "community:changed/approval",
    CommunityChangedExpiration: "community:changed/expiration",
    CommunityChangedInviteLink: "community:changed/invite_link",
    CommunityChangedSuspended: "community:changed/suspended",

    CommunityJoined: "community:joined",
    CommunityLeft: "community:left",
    CommunityDeleted: "community:deleted",

    CommunityGroupLinked: "community:group/linked",
    CommunityGroupUnlinked: "community:group/unlinked",

    CommunityParticipantsPromoted: "community:participants/promoted",
    CommunityParticipantsDemoted: "community:participants/demoted",
    CommunityParticipantsJoined: "community:participants/joined",
    CommunityParticipantsLeft: "community:participants/left",

    CommunityNewText: "community:new/text",
    CommunityNewImage: "community:new/image",
    CommunityNewVideo: "community:new/video",
    CommunityNewAudio: "community:new/audio",
    CommunityNewVoice: "community:new/voice",
    CommunityNewDocument: "community:new/document",
    CommunityNewSticker: "community:new/sticker",
    CommunityNewLocation: "community:new/location",
    CommunityNewContact: "community:new/contact",
    CommunityNewReaction: "community:new/reaction",
    CommunityNewPoll: "community:new/poll",
    CommunityNewQuiz: "community:new/quiz",
    CommunityNewEvent: "community:new/event",
    CommunityNewInvite: "community:new/invite",
    CommunityNewUnknown: "community:new/unknown",
    CommunityNewPix: "community:new/pix",
    CommunityNewProduct: "community:new/product",
    CommunityNewFailed: "community:new/failed",

    GroupChangedPhoto: "group:changed/photo",
    GroupChangedName: "group:changed/name",
    GroupChangedDescription: "group:changed/description",
    GroupChangedLocked: "group:changed/locked",
    GroupChangedAnnounce: "group:changed/announce",
    GroupChangedRestricted: "group:changed/restricted",
    GroupChangedApproval: "group:changed/approval",
    GroupChangedExpiration: "group:changed/expiration",
    GroupChangedInviteLink: "group:changed/invite_link",
    GroupChangedSuspended: "group:changed/suspended",

    GroupJoined: "group:joined",
    GroupLeft: "group:left",
    GroupDeleted: "group:deleted",

    GroupParticipantsPromoted: "group:participants/promoted",
    GroupParticipantsDemoted: "group:participants/demoted",
    GroupParticipantsJoined: "group:participants/joined",
    GroupParticipantsLeft: "group:participants/left",

    GroupNewText: "group:new/text",
    GroupNewImage: "group:new/image",
    GroupNewVideo: "group:new/video",
    GroupNewAudio: "group:new/audio",
    GroupNewVoice: "group:new/voice",
    GroupNewDocument: "group:new/document",
    GroupNewSticker: "group:new/sticker",
    GroupNewLocation: "group:new/location",
    GroupNewContact: "group:new/contact",
    GroupNewReaction: "group:new/reaction",
    GroupNewPoll: "group:new/poll",
    GroupNewQuiz: "group:new/quiz",
    GroupNewEvent: "group:new/event",
    GroupNewInvite: "group:new/invite",
    GroupNewUnknown: "group:new/unknown",
    GroupNewPix: "group:new/pix",
    GroupNewProduct: "group:new/product",
    GroupNewUnavailable: "group:new/unavailable",
    GroupNewFailed: "group:new/failed",

    GroupMessageDelivered: "group:message/delivered",
    GroupMessageRead: "group:message/read",
    GroupMessagePlayed: "group:message/played",
    GroupMessageEdited: "group:message/edited",
    GroupMessageDeleted: "group:message/deleted",

    SessionUnpaired: "session:unpaired",
    SessionConnected: "session:connected",
    SessionDisconnected: "session:disconnected",
    SessionError: "session:error",
    SessionBanned: "session:banned",
    SessionUnstable: "session:unstable",
    SessionStable: "session:stable",

    SessionSyncStarted: "session:sync/started",
    SessionSyncReady: "session:sync/ready",
    SessionSyncFinished: "session:sync/finished",
    SessionSyncFailed: "session:sync/failed",

    PairingStarted: "pairing:started",
    PairingQr: "pairing:qr",
    PairingSuccess: "pairing:success",
    PairingFailed: "pairing:failed",

    WhappyMessageReady: "whappy:message/ready",
    WhappyMessageQueued: "whappy:message/queued",
    WhappyMessageSending: "whappy:message/sending",
    WhappyMessageSent: "whappy:message/sent",
    WhappyMessageDelivered: "whappy:message/delivered",
    WhappyMessageRead: "whappy:message/read",
    WhappyMessagePlayed: "whappy:message/played",
    WhappyMessageFailed: "whappy:message/failed",
    WhappyMessageEdited: "whappy:message/edited",
    WhappyMessageDeleted: "whappy:message/deleted",

    WhappyStatusPosted: "whappy:status/posted",
    WhappyStatusDeleted: "whappy:status/deleted",
    WhappyStatusDelivered: "whappy:status/delivered",
    WhappyStatusRead: "whappy:status/read",
    WhappyStatusPlayed: "whappy:status/played",

    WhappyFileCreated: "whappy:file/created",
    WhappyFileCompleted: "whappy:file/completed",
    WhappyFileDeleted: "whappy:file/deleted",

    WhappyProcessCreated: "whappy:process/created",
    WhappyProcessQueued: "whappy:process/queued",
    WhappyProcessStarted: "whappy:process/started",
    WhappyProcessFinished: "whappy:process/finished",
    WhappyProcessFailed: "whappy:process/failed",

    MediaDownloadCompleted: "media:download/completed",
    MediaDownloadFailed: "media:download/failed",

    NewsletterChangedPhoto: "newsletter:changed/photo",
    NewsletterChangedMute: "newsletter:changed/mute",

    NewsletterJoined: "newsletter:joined",
    NewsletterLeft: "newsletter:left",

    NewsletterNewText: "newsletter:new/text",
    NewsletterNewImage: "newsletter:new/image",
    NewsletterNewVideo: "newsletter:new/video",
    NewsletterNewAudio: "newsletter:new/audio",
    NewsletterNewSticker: "newsletter:new/sticker",
    NewsletterNewReaction: "newsletter:new/reaction",
    NewsletterNewPoll: "newsletter:new/poll",
    NewsletterNewQuiz: "newsletter:new/quiz",
    NewsletterNewQuestion: "newsletter:new/question",
    NewsletterNewUnknown: "newsletter:new/unknown",
    NewsletterNewUnavailable: "newsletter:new/unavailable",
    NewsletterNewFailed: "newsletter:new/failed",

    NewsletterMessageDelivered: "newsletter:message/delivered",
    NewsletterMessageRead: "newsletter:message/read",
    NewsletterMessagePlayed: "newsletter:message/played",
    NewsletterMessageEdited: "newsletter:message/edited",
    NewsletterMessageDeleted: "newsletter:message/deleted",

    PrivacyChangedLastSeen: "privacy:changed/last_seen",
    PrivacyChangedStatus: "privacy:changed/status",
    PrivacyChangedProfile: "privacy:changed/profile",
    PrivacyChangedGroupAdd: "privacy:changed/group_add",
    PrivacyChangedReadReceipts: "privacy:changed/read_receipts",
    PrivacyChangedCallAdd: "privacy:changed/call_add",
    PrivacyChangedOnline: "privacy:changed/online",

    CallReceived: "call:received",
    CallRejected: "call:rejected",

    StatusNewText: "status:new/text",
    StatusNewImage: "status:new/image",
    StatusNewVideo: "status:new/video",
    StatusNewVoice: "status:new/voice",
    StatusNewUnknown: "status:new/unknown",
    StatusNewUnavailable: "status:new/unavailable",
    StatusNewFailed: "status:new/failed",

    StatusMessageDelivered: "status:message/delivered",
    StatusMessageRead: "status:message/read",
    StatusMessagePlayed: "status:message/played",
    StatusMessageEdited: "status:message/edited",
    StatusMessageDeleted: "status:message/deleted",

    ContactNewText: "contact:new/text",
    ContactNewImage: "contact:new/image",
    ContactNewVideo: "contact:new/video",
    ContactNewAudio: "contact:new/audio",
    ContactNewVoice: "contact:new/voice",
    ContactNewDocument: "contact:new/document",
    ContactNewSticker: "contact:new/sticker",
    ContactNewLocation: "contact:new/location",
    ContactNewContact: "contact:new/contact",
    ContactNewReaction: "contact:new/reaction",
    ContactNewPoll: "contact:new/poll",
    ContactNewQuiz: "contact:new/quiz",
    ContactNewEvent: "contact:new/event",
    ContactNewInvite: "contact:new/invite",
    ContactNewUnknown: "contact:new/unknown",
    ContactNewPix: "contact:new/pix",
    ContactNewOrder: "contact:new/order",
    ContactNewCharge: "contact:new/charge",
    ContactNewProduct: "contact:new/product",
    ContactNewUnavailable: "contact:new/unavailable",
    ContactNewFailed: "contact:new/failed",

    ContactMessageDelivered: "contact:message/delivered",
    ContactMessageRead: "contact:message/read",
    ContactMessagePlayed: "contact:message/played",
    ContactMessageEdited: "contact:message/edited",
    ContactMessageDeleted: "contact:message/deleted",

    ContactChangedName: "contact:changed/name",
    ContactChangedPhoto: "contact:changed/photo",
    ContactChangedAbout: "contact:changed/about",
    ContactChangedPresence: "contact:changed/presence",
    ContactChangedIdentity: "contact:changed/identity",
} as const
export type EventTopic = (typeof EventTopic)[keyof typeof EventTopic]

/**
 * Converte um valor cru da API no enum, ou `null` se o SDK não conhecer o valor
 * (a API pode ganhar valores novos antes de você atualizar o SDK).
 */
export function enumValue<T extends Record<string, string>>(values: T, raw: unknown): T[keyof T] | null {
    if (typeof raw !== "string") {
        return null
    }

    return (Object.values(values) as string[]).includes(raw) ? (raw as T[keyof T]) : null
}

/** Status de um arquivo do storage (`/files`). */
export const FileStatus = {
    /** Reservado: esperando os bytes e o `/process`. */
    Pending: "pending",
    Processing: "processing",
    /** Pronto: o `id` já serve de `file_id`. */
    Ready: "ready",
    Failed: "failed",
} as const
export type FileStatus = (typeof FileStatus)[keyof typeof FileStatus]

/** Tipos que sobem por `POST /files`. Figurinha e voz saem de imagem e áudio com o preset certo. */
export const UploadType = {
    Image: "image",
    Video: "video",
    Audio: "audio",
    Document: "document",
} as const
export type UploadType = (typeof UploadType)[keyof typeof UploadType]
