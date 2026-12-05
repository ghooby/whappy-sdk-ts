import { describe, expect, it } from "vitest"
import {
    DisappearingDuration,
    GroupPolicy,
    GroupSetting,
    MissingInstanceError,
    ParticipantAction,
    PinDuration,
    PresenceType,
    RequestAction,
    type Whappy,
} from "../src/index.js"
import {
    client,
    FakeTransport,
    fileData,
    groupData,
    healthResponse,
    instanceData,
    messageResponse,
    ok,
    pageOf,
    preferencesData,
    webhookData,
} from "./support.js"

const BASE = "https://api.whappy.dev/v1"
const G = "120363000000000000@g.us"
const GE = "120363000000000000%40g.us"
const C = "5511999999999@s.whatsapp.net"
const CE = "5511999999999%40s.whatsapp.net"

interface Route {
    /** Operação do OpenAPI: `METHOD /path/{param}`. */
    operation: string
    call: (w: Whappy) => Promise<unknown>
    /** Caminho concreto + query, como chega no transporte. */
    url: string
    body: unknown
    response: unknown
    instance: boolean
}

const profileData = { wid: C, jid: C, lid: "1@lid", phone: "5511999999999", about: "Oi", picture: "", business: false }

/** As 93 operações do openapi.json, uma linha cada. */
const routes: Route[] = [
    // Messages: envio
    ...["text", "image", "video", "audio", "voice", "document", "sticker"].map(
        (type): Route => ({
            operation: `POST /messages/${type}`,
            call: (w) =>
                type === "text"
                    ? w.messages.text("5511", "oi", { forwarded: true })
                    : (w.messages[type as "image"] as (to: string, media: string) => Promise<unknown>)("5511", "fil_1"),
            url: `/messages/${type}`,
            body: type === "text" ? { to: "5511", text: "oi", forwarded: true } : { to: "5511", [type]: "fil_1" },
            response: messageResponse(type),
            instance: true,
        }),
    ),
    {
        operation: "POST /messages/location",
        call: (w) => w.messages.location("5511", 1, 2),
        url: "/messages/location",
        body: { to: "5511", latitude: 1, longitude: 2 },
        response: messageResponse("location"),
        instance: true,
    },
    {
        operation: "POST /messages/contact",
        call: (w) => w.messages.contact("5511", "Suporte", "+5514"),
        url: "/messages/contact",
        body: { to: "5511", name: "Suporte", phone: "+5514" },
        response: messageResponse("contact"),
        instance: true,
    },
    // Messages: ações
    {
        operation: "POST /messages/reaction",
        call: (w) => w.messages.reaction(G, "WID_1", "👍", { sender: C }),
        url: "/messages/reaction",
        body: { to: G, message: "WID_1", emoji: "👍", sender: C },
        response: messageResponse("reaction"),
        instance: true,
    },
    {
        operation: "GET /messages",
        call: (w) =>
            w.messages.list({ status: ["failed", "canceled"], type: "text", page: 2, limit: 50, sort: "-date" }),
        url: "/messages?status=failed%2Ccanceled&type=text&sort=-date&page=2&limit=50",
        body: null,
        response: pageOf([messageResponse().data]),
        instance: true,
    },
    {
        operation: "GET /messages/{id}",
        call: (w) => w.messages.get("msg_1"),
        url: "/messages/msg_1",
        body: null,
        response: messageResponse(),
        instance: true,
    },
    {
        operation: "PATCH /messages",
        call: (w) => w.messages.edit(C, "WID_1", "novo"),
        url: "/messages",
        body: { chat: C, wid: "WID_1", text: "novo" },
        response: ok(),
        instance: true,
    },
    {
        operation: "DELETE /messages",
        call: (w) => w.messages.delete(C, "WID_1"),
        url: "/messages",
        body: { chat: C, wid: "WID_1" },
        response: ok(),
        instance: true,
    },
    {
        operation: "POST /messages/read",
        call: (w) => w.messages.read(G, ["WID_1", "WID_2"], { sender: C }),
        url: "/messages/read",
        body: { chat: G, wids: ["WID_1", "WID_2"], sender: C },
        response: ok(),
        instance: true,
    },
    {
        operation: "POST /messages/star",
        call: (w) => w.messages.star(C, "WID_1", false, { sender: "self" }),
        url: "/messages/star",
        body: { chat: C, wid: "WID_1", sender: "self", starred: false },
        response: ok({ starred: false }),
        instance: true,
    },
    {
        operation: "POST /messages/pin",
        call: (w) => w.messages.pin(C, "WID_1", true, { duration: PinDuration.Day }),
        url: "/messages/pin",
        body: { chat: C, wid: "WID_1", pinned: true, duration: "24h" },
        response: ok({ pinned: true, duration: "24h" }),
        instance: true,
    },
    // Status
    {
        operation: "POST /status/text",
        call: (w) => w.status.text("Promoção", { background: "#FF5722" }),
        url: "/status/text",
        body: { text: "Promoção", background: "#FF5722" },
        response: ok({ status: { wid: "S1", type: "text", posted_at: "2026-08-12T23:35:50.000000Z" } }),
        instance: true,
    },
    {
        operation: "POST /status/image",
        call: (w) => w.status.image("fil_1", { caption: "Legenda" }),
        url: "/status/image",
        body: { image: "fil_1", caption: "Legenda" },
        response: ok({ status: { wid: "S1", type: "image", posted_at: null } }),
        instance: true,
    },
    {
        operation: "POST /status/video",
        call: (w) => w.status.video("https://x.dev/v.mp4"),
        url: "/status/video",
        body: { video: "https://x.dev/v.mp4" },
        response: ok({ status: { wid: "S1", type: "video" } }),
        instance: true,
    },
    {
        operation: "POST /status/voice",
        call: (w) => w.status.voice("fil_2"),
        url: "/status/voice",
        body: { voice: "fil_2" },
        response: ok({ status: { wid: "S1", type: "voice" } }),
        instance: true,
    },
    {
        operation: "DELETE /status/{wid}",
        call: (w) => w.status.delete("3EB0ABC"),
        url: "/status/3EB0ABC",
        body: null,
        response: ok(),
        instance: true,
    },
    {
        operation: "GET /status/audience",
        call: (w) => w.status.audience(),
        url: "/status/audience",
        body: null,
        response: ok({ audience: { mode: "contacts", list: [], recipients: [C] } }),
        instance: true,
    },
    // Pairing
    {
        operation: "POST /pairing/scan",
        call: (w) => w.pairing.scan("Atendimento"),
        url: "/pairing/scan",
        body: { name: "Atendimento" },
        response: ok({ instance: instanceData() }),
        instance: false,
    },
    {
        operation: "POST /pairing/code",
        call: (w) => w.pairing.code("5514996123456"),
        url: "/pairing/code",
        body: { phone: "5514996123456" },
        response: ok({ code: "1XSK-QX5X", instance: instanceData() }),
        instance: false,
    },
    {
        operation: "GET /pairing/qr",
        call: (w) => w.pairing.qr(),
        url: "/pairing/qr",
        body: null,
        response: ok({ qr: { code: "https://wa.me/settings/linked_devices#x" } }),
        instance: true,
    },
    // Session + preferences
    {
        operation: "POST /connect",
        call: (w) => w.session.connect(),
        url: "/connect",
        body: null,
        response: ok(),
        instance: true,
    },
    {
        operation: "DELETE /disconnect",
        call: (w) => w.session.disconnect(),
        url: "/disconnect",
        body: null,
        response: ok(),
        instance: true,
    },
    {
        operation: "DELETE /unpair",
        call: (w) => w.session.unpair(),
        url: "/unpair",
        body: null,
        response: ok(),
        instance: true,
    },
    {
        operation: "GET /health",
        call: (w) => w.session.health(),
        url: "/health",
        body: null,
        response: healthResponse(),
        instance: true,
    },
    {
        operation: "GET /ping",
        call: (w) => w.session.ping(),
        url: "/ping",
        body: null,
        response: ok({ ping: { IsConnected: true } }),
        instance: true,
    },
    {
        operation: "GET /preferences",
        call: (w) => w.preferences.get(),
        url: "/preferences",
        body: null,
        response: ok({ preferences: preferencesData() }),
        instance: true,
    },
    {
        operation: "PATCH /preferences",
        call: (w) => w.preferences.update({ download: { mode: "sync" }, calls: { message: null } }),
        url: "/preferences",
        body: { download: { mode: "sync" }, calls: { message: null } },
        response: ok({ preferences: preferencesData() }),
        instance: true,
    },
    // Profile
    {
        operation: "GET /profile",
        call: (w) => w.profile.get(),
        url: "/profile",
        body: null,
        response: ok({ profile: profileData }),
        instance: true,
    },
    {
        operation: "PATCH /profile",
        call: (w) => w.profile.update({ about: "" }),
        url: "/profile",
        body: { about: "" },
        response: ok(),
        instance: true,
    },
    {
        operation: "PUT /profile/photo",
        call: (w) => w.profile.photo("BASE64"),
        url: "/profile/photo",
        body: { photo: "BASE64" },
        response: ok({ picture: { id: "1700000000" } }),
        instance: true,
    },
    {
        operation: "GET /profile/privacy",
        call: (w) => w.profile.privacy(),
        url: "/profile/privacy",
        body: null,
        response: ok({ privacy: { last_seen: "contact_blacklist" } }),
        instance: true,
    },
    {
        operation: "PATCH /profile/privacy",
        call: (w) => w.profile.updatePrivacy({ lastSeen: "none", readReceipts: "all", callAdd: "known" }),
        url: "/profile/privacy",
        body: { last_seen: "none", read_receipts: "all", call_add: "known" },
        response: ok({ privacy: { last_seen: "none" } }),
        instance: true,
    },
    {
        operation: "PUT /profile/disappearing",
        call: (w) => w.profile.disappearing(DisappearingDuration.Day),
        url: "/profile/disappearing",
        body: { duration: "24h" },
        response: ok({ duration: "24h" }),
        instance: true,
    },
    {
        operation: "GET /contacts/{wid}/profile",
        call: (w) => w.profile.contact(C),
        url: `/contacts/${CE}/profile`,
        body: null,
        response: ok({ profile: profileData }),
        instance: true,
    },
    {
        operation: "GET /contacts/{wid}/business",
        call: (w) => w.profile.business(C),
        url: `/contacts/${CE}/business`,
        body: null,
        response: ok({ business: { wid: C } }),
        instance: true,
    },
    // Blocklist
    {
        operation: "GET /blocklist",
        call: (w) => w.blocklist.list(),
        url: "/blocklist",
        body: null,
        response: ok({ blocked: [C] }),
        instance: true,
    },
    {
        operation: "PUT /blocklist/{wid}",
        call: (w) => w.blocklist.block(C),
        url: `/blocklist/${CE}`,
        body: null,
        response: ok({ blocked: [C] }),
        instance: true,
    },
    {
        operation: "DELETE /blocklist/{wid}",
        call: (w) => w.blocklist.unblock(C),
        url: `/blocklist/${CE}`,
        body: null,
        response: ok({ blocked: [] }),
        instance: true,
    },
    // Contacts / pictures / media
    {
        operation: "GET /contacts",
        call: (w) => w.contacts.list(),
        url: "/contacts",
        body: null,
        response: ok({ contacts: [] }),
        instance: true,
    },
    {
        operation: "POST /contacts/check",
        call: (w) => w.contacts.check(["5511999999999"]),
        url: "/contacts/check",
        body: { phones: ["5511999999999"] },
        response: ok({ results: [] }),
        instance: true,
    },
    {
        operation: "GET /contacts/{wid}",
        call: (w) => w.contacts.get(C),
        url: `/contacts/${CE}`,
        body: null,
        response: ok({ contact: { wid: C } }),
        instance: true,
    },
    {
        operation: "GET /pictures/{wid}",
        call: (w) => w.pictures.get(G, { preview: true, community: false }),
        url: `/pictures/${GE}?preview=true&community=false`,
        body: null,
        response: ok({ picture: { url: "https://pps.whatsapp.net/x" } }),
        instance: true,
    },
    {
        operation: "POST /media/download",
        call: (w) =>
            w.media.download({
                mime: "image/jpeg",
                extension: "jpg",
                sha256: "a",
                sha256Enc: "b",
                directPath: "/v/t62",
                mediaKey: "c",
            }),
        url: "/media/download",
        body: {
            mime: "image/jpeg",
            extension: "jpg",
            sha256: "a",
            sha256_enc: "b",
            direct_path: "/v/t62",
            media_key: "c",
        },
        response: ok({ file: { id: "fil_1" } }),
        instance: true,
    },
    // Chats
    ...(
        [
            ["PUT", "mute", (w: Whappy) => w.chats.mute(C, { duration: 3600 }), { duration: 3600 }],
            ["DELETE", "mute", (w: Whappy) => w.chats.unmute(C), null],
            ["PUT", "pin", (w: Whappy) => w.chats.pin(C), null],
            ["DELETE", "pin", (w: Whappy) => w.chats.unpin(C), null],
            ["PUT", "archive", (w: Whappy) => w.chats.archive(C), null],
            ["DELETE", "archive", (w: Whappy) => w.chats.unarchive(C), null],
            ["PUT", "read", (w: Whappy) => w.chats.markRead(C), null],
            ["DELETE", "read", (w: Whappy) => w.chats.markUnread(C), null],
            [
                "POST",
                "presence",
                (w: Whappy) => w.chats.presence(C, PresenceType.Typing, { duration: 3000 }),
                { type: "typing", duration: 3000 },
            ],
        ] as const
    ).map(
        ([method, action, call, body]): Route => ({
            operation: `${method} /chats/{wid}/${action}`,
            call,
            url: `/chats/${CE}/${action}`,
            body,
            response: ok(),
            instance: true,
        }),
    ),
    {
        operation: "DELETE /chats/{wid}",
        call: (w) => w.chats.delete(C, { deleteMedia: true }),
        url: `/chats/${CE}`,
        body: { delete_media: true },
        response: ok(),
        instance: true,
    },
    {
        operation: "PUT /chats/{wid}/disappearing",
        call: (w) => w.chats.disappearing(G, DisappearingDuration.Week),
        url: `/chats/${GE}/disappearing`,
        body: { duration: "7d" },
        response: ok({ duration: "7d" }),
        instance: true,
    },
    // Groups
    {
        operation: "GET /groups",
        call: (w) => w.groups.list({ participants: true }),
        url: "/groups?participants=true",
        body: null,
        response: ok({ groups: [groupData()] }),
        instance: true,
    },
    {
        operation: "POST /groups",
        call: (w) => w.groups.create("Equipe", ["5511"]),
        url: "/groups",
        body: { name: "Equipe", participants: ["5511"] },
        response: ok({ group: groupData() }),
        instance: true,
    },
    {
        operation: "GET /groups/{wid}",
        call: (w) => w.groups.get(G),
        url: `/groups/${GE}`,
        body: null,
        response: ok({ group: groupData() }),
        instance: true,
    },
    {
        operation: "PATCH /groups/{wid}",
        call: (w) => w.groups.update(G, { name: "Novo", description: "Desc" }),
        url: `/groups/${GE}`,
        body: { name: "Novo", description: "Desc" },
        response: ok({ group: groupData() }),
        instance: true,
    },
    {
        operation: "PUT /groups/{wid}/photo",
        call: (w) => w.groups.photo(G, "BASE64"),
        url: `/groups/${GE}/photo`,
        body: { photo: "BASE64" },
        response: ok({ picture: { id: "1" } }),
        instance: true,
    },
    {
        operation: "DELETE /groups/{wid}/photo",
        call: (w) => w.groups.removePhoto(G),
        url: `/groups/${GE}/photo`,
        body: null,
        response: ok(),
        instance: true,
    },
    {
        operation: "PATCH /groups/{wid}/settings",
        call: (w) => w.groups.setting(G, GroupSetting.SendMessages, GroupPolicy.Admins),
        url: `/groups/${GE}/settings`,
        body: { setting: "send_messages", policy: "admins" },
        response: ok(),
        instance: true,
    },
    {
        operation: "PATCH /groups/{wid}/ephemeral",
        call: (w) => w.groups.ephemeral(G, DisappearingDuration.Off),
        url: `/groups/${GE}/ephemeral`,
        body: { duration: "off" },
        response: ok(),
        instance: true,
    },
    {
        operation: "POST /groups/{wid}/participants",
        call: (w) => w.groups.participants(G, ParticipantAction.Add, ["5511"]),
        url: `/groups/${GE}/participants`,
        body: { action: "add", participants: ["5511"] },
        response: ok({ participants: groupData().participants }),
        instance: true,
    },
    {
        operation: "GET /groups/{wid}/requests",
        call: (w) => w.groups.requests(G),
        url: `/groups/${GE}/requests`,
        body: null,
        response: ok({ requests: [] }),
        instance: true,
    },
    {
        operation: "POST /groups/{wid}/requests",
        call: (w) => w.groups.resolveRequests(G, RequestAction.Reject, ["5511"]),
        url: `/groups/${GE}/requests`,
        body: { action: "reject", participants: ["5511"] },
        response: ok(),
        instance: true,
    },
    {
        operation: "GET /groups/{wid}/invite",
        call: (w) => w.groups.invite(G, { refresh: true }),
        url: `/groups/${GE}/invite?refresh=true`,
        body: null,
        response: ok({ link: "https://chat.whatsapp.com/AbC" }),
        instance: true,
    },
    {
        operation: "DELETE /groups/{wid}/membership",
        call: (w) => w.groups.leave(G),
        url: `/groups/${GE}/membership`,
        body: null,
        response: ok({ group: groupData() }),
        instance: true,
    },
    {
        operation: "GET /groups/invites/{code}",
        call: (w) => w.groups.inviteInfo("AbC123"),
        url: "/groups/invites/AbC123",
        body: null,
        response: ok({ group: groupData() }),
        instance: true,
    },
    {
        operation: "POST /groups/invites/{code}",
        call: (w) => w.groups.join("AbC123"),
        url: "/groups/invites/AbC123",
        body: null,
        response: ok({ group: groupData() }),
        instance: true,
    },
    // Communities
    {
        operation: "POST /communities",
        call: (w) => w.communities.create("Bairro"),
        url: "/communities",
        body: { name: "Bairro" },
        response: ok({ community: { ...groupData(), type: "community" } }),
        instance: true,
    },
    {
        operation: "POST /communities/{wid}/groups",
        call: (w) => w.communities.link(G, ["1@g.us"]),
        url: `/communities/${GE}/groups`,
        body: { groups: ["1@g.us"] },
        response: ok({ linked: ["1@g.us"], failed: [] }),
        instance: true,
    },
    {
        operation: "DELETE /communities/{wid}/groups",
        call: (w) => w.communities.unlink(G, ["1@g.us"]),
        url: `/communities/${GE}/groups`,
        body: { groups: ["1@g.us"] },
        response: ok({ unlinked: [], failed: ["1@g.us"] }),
        instance: true,
    },
    {
        operation: "GET /communities/{wid}/participants",
        call: (w) => w.communities.participants(G),
        url: `/communities/${GE}/participants`,
        body: null,
        response: ok({ participants: [] }),
        instance: true,
    },
    // Webhook management (sem instância)
    {
        operation: "GET /webhooks",
        call: (w) => w.webhooks.list({ page: 2, limit: 10 }),
        url: "/webhooks?page=2&limit=10",
        body: null,
        response: pageOf([webhookData()], 2),
        instance: false,
    },
    {
        operation: "POST /webhooks",
        call: (w) => w.webhooks.create({ name: "CRM", url: "https://crm.dev/h", events: ["*"] }),
        url: "/webhooks",
        body: { name: "CRM", url: "https://crm.dev/h", events: ["*"] },
        response: ok(webhookData()),
        instance: false,
    },
    {
        operation: "GET /webhooks/{id}",
        call: (w) => w.webhooks.get("whk_1"),
        url: "/webhooks/whk_1",
        body: null,
        response: ok(webhookData()),
        instance: false,
    },
    {
        operation: "PATCH /webhooks/{id}",
        call: (w) => w.webhooks.update("whk_1", { enabled: false, type: "global", instances: [] }),
        url: "/webhooks/whk_1",
        body: { enabled: false, type: "global", instances: [] },
        response: ok(webhookData()),
        instance: false,
    },
    {
        operation: "DELETE /webhooks/{id}",
        call: (w) => w.webhooks.delete("whk_1"),
        url: "/webhooks/whk_1",
        body: null,
        response: { code: "SUCCESS", data: null },
        instance: false,
    },
    {
        operation: "GET /webhooks/{id}/deliveries",
        call: (w) => w.webhooks.deliveries("whk_1", { limit: 5 }),
        url: "/webhooks/whk_1/deliveries?limit=5",
        body: null,
        response: pageOf([]),
        instance: false,
    },
    {
        operation: "POST /webhooks/{id}/resend",
        call: (w) => w.webhooks.resend("whk_1", ["evt_1"]),
        url: "/webhooks/whk_1/resend",
        body: { events: ["evt_1"] },
        response: ok([{ id: "evt_1", type: "message.received", topic: "contact:new/text" }]),
        instance: false,
    },
    {
        operation: "POST /webhooks/{id}/secret",
        call: (w) => w.webhooks.rotateSecret("whk_1"),
        url: "/webhooks/whk_1/secret",
        body: null,
        response: ok(webhookData()),
        instance: false,
    },
    {
        operation: "GET /files",
        call: (w) => w.files.list({ page: 2 }),
        url: "/files?page=2",
        body: null,
        response: pageOf([fileData()]),
        instance: false,
    },
    {
        operation: "POST /files",
        call: (w) =>
            w.files.create({
                name: "a.jpg",
                type: "image",
                mime: "image/jpeg",
                extension: "jpg",
                hash: "ab".repeat(32),
                size: 10,
            }),
        url: "/files",
        body: { name: "a.jpg", type: "image", mime: "image/jpeg", extension: "jpg", hash: "ab".repeat(32), size: 10 },
        response: { ...ok(fileData()), urls: { upload: "https://storage.test/put" } },
        instance: false,
    },
    {
        operation: "GET /files/{file}",
        call: (w) => w.files.get("fil_1"),
        url: "/files/fil_1",
        body: null,
        response: ok(fileData()),
        instance: false,
    },
    {
        operation: "DELETE /files/{file}",
        call: (w) => w.files.delete("fil_1"),
        url: "/files/fil_1",
        body: null,
        response: ok(null),
        instance: false,
    },
    {
        operation: "POST /files/{file}/process",
        call: (w) => w.files.process("fil_1", "chat-sticker"),
        url: "/files/fil_1/process",
        body: { preset: "chat-sticker" },
        response: ok(fileData({ status: "processing" })),
        instance: false,
    },
    {
        operation: "POST /files/{file}/keep",
        call: (w) => w.files.keep("fil_1"),
        url: "/files/fil_1/keep",
        body: null,
        response: ok(fileData()),
        instance: false,
    },
]

describe("rotas", () => {
    it("cobre as 93 operações do OpenAPI, sem repetir", () => {
        expect(routes).toHaveLength(93)
        expect(new Set(routes.map((route) => route.operation)).size).toBe(93)
    })

    it.each(routes.map((route) => [route.operation, route] as const))("%s", async (operation, route) => {
        const transport = new FakeTransport().push(route.response)

        await route.call(client(transport))

        const request = transport.last()
        expect(request.method).toBe(operation.split(" ")[0])
        expect(request.url).toBe(`${BASE}${route.url}`)

        if (route.body === null) {
            expect(request.body).toBeNull()
            expect(request.headers).not.toHaveProperty("Content-Type")
        } else {
            expect(transport.lastBody()).toStrictEqual(route.body)
            expect(request.headers["Content-Type"]).toBe("application/json")
        }
    })

    const withInstance = routes.filter((route) => route.instance)
    const withoutInstance = routes.filter((route) => !route.instance)

    it.each(withInstance.map((route) => [route.operation, route] as const))(
        "%s exige instância e não chega na rede",
        async (_operation, route) => {
            const transport = new FakeTransport()

            await expect(route.call(client(transport, null))).rejects.toBeInstanceOf(MissingInstanceError)
            expect(transport.calls).toHaveLength(0)
        },
    )

    it.each(withoutInstance.map((route) => [route.operation, route] as const))(
        "%s funciona sem instância",
        async (_operation, route) => {
            const transport = new FakeTransport().push(route.response)

            await route.call(client(transport, null))

            expect(transport.last().headers).not.toHaveProperty("X-Instance-ID")
        },
    )
})
