// Valores fixos da API, espelhando os enums do SDK PHP (whappy-php).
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

    CommunityChangedPhoto: "community:changed/photo",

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
    CommunityNewEvent: "community:new/event",
    CommunityNewInvite: "community:new/invite",
    CommunityNewUnknown: "community:new/unknown",
    CommunityNewPix: "community:new/pix",
    CommunityNewOrder: "community:new/order",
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
    GroupNewEvent: "group:new/event",
    GroupNewInvite: "group:new/invite",
    GroupNewUnknown: "group:new/unknown",
    GroupNewPix: "group:new/pix",
    GroupNewOrder: "group:new/order",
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

    NewsletterNewText: "newsletter:new/text",
    NewsletterNewImage: "newsletter:new/image",
    NewsletterNewVideo: "newsletter:new/video",
    NewsletterNewAudio: "newsletter:new/audio",
    NewsletterNewVoice: "newsletter:new/voice",
    NewsletterNewDocument: "newsletter:new/document",
    NewsletterNewSticker: "newsletter:new/sticker",
    NewsletterNewLocation: "newsletter:new/location",
    NewsletterNewContact: "newsletter:new/contact",
    NewsletterNewReaction: "newsletter:new/reaction",
    NewsletterNewPoll: "newsletter:new/poll",
    NewsletterNewEvent: "newsletter:new/event",
    NewsletterNewInvite: "newsletter:new/invite",
    NewsletterNewUnknown: "newsletter:new/unknown",
    NewsletterNewPix: "newsletter:new/pix",
    NewsletterNewOrder: "newsletter:new/order",
    NewsletterNewProduct: "newsletter:new/product",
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

    StatusNewText: "status:new/text",
    StatusNewImage: "status:new/image",
    StatusNewVideo: "status:new/video",
    StatusNewVoice: "status:new/voice",

    StatusMessageDelivered: "status:message/delivered",
    StatusMessageRead: "status:message/read",
    StatusMessagePlayed: "status:message/played",
    StatusMessageDeleted: "status:message/deleted",

    UserChangedStatus: "user:changed/status",
    UserChangedPhoto: "user:changed/photo",
    UserChangedPresence: "user:changed/presence",

    UserNewText: "user:new/text",
    UserNewImage: "user:new/image",
    UserNewVideo: "user:new/video",
    UserNewAudio: "user:new/audio",
    UserNewVoice: "user:new/voice",
    UserNewDocument: "user:new/document",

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
    ContactNewEvent: "contact:new/event",
    ContactNewInvite: "contact:new/invite",
    ContactNewUnknown: "contact:new/unknown",
    ContactNewPix: "contact:new/pix",
    ContactNewOrder: "contact:new/order",
    ContactNewProduct: "contact:new/product",
    ContactNewUnavailable: "contact:new/unavailable",
    ContactNewFailed: "contact:new/failed",

    ContactMessageDelivered: "contact:message/delivered",
    ContactMessageRead: "contact:message/read",
    ContactMessagePlayed: "contact:message/played",
    ContactMessageEdited: "contact:message/edited",
    ContactMessageDeleted: "contact:message/deleted",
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
