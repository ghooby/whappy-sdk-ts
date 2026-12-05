import { describe, expect, it } from "vitest"
import {
    AudienceMode,
    ConflictError,
    DeliverySource,
    DownloadMode,
    ExpirationDuration,
    FileStatus,
    GoneError,
    GroupParticipation,
    GroupType,
    MessageType,
    PermissionError,
    PersonKind,
    PinDuration,
    PrivacyValue,
    ReadMessagesMode,
    StatusType,
    UploadType,
    WebhookType,
} from "../src/index.js"
import {
    client,
    FakeTransport,
    fileData,
    groupData,
    instanceData,
    messageResponse,
    ok,
    pageOf,
    personData,
    preferencesData,
    webhookData,
} from "./support.js"

describe("messages: consulta e ações", () => {
    it("list hidrata a página", async () => {
        const transport = new FakeTransport().push(pageOf([messageResponse().data, messageResponse("image").data]))

        const page = await client(transport).messages.list()

        expect(transport.last().url).toBe("https://api.whappy.dev/v1/messages")
        expect(page.data).toHaveLength(2)
        expect(page.data[1]?.type).toBe(MessageType.Image)
        expect(page.meta).toStrictEqual({
            currentPage: 1,
            lastPage: 3,
            perPage: 24,
            total: 60,
            from: 1,
            to: 24,
            path: "https://x",
        })
        expect(page.links.next).toBe("https://x?page=2")
        expect(page.links.prev).toBeNull()
    })

    it("get devolve a mensagem", async () => {
        const transport = new FakeTransport().push(messageResponse("text", "delivered"))

        const message = await client(transport).messages.get("msg_01j9x8k2m3n4p5q6r7s8t9v0w1")

        expect(message.status).toBe("delivered")
    })

    it("reaction volta o registro com type reaction", async () => {
        const transport = new FakeTransport().push(messageResponse("reaction"), 201)

        const message = await client(transport).messages.reaction("5511", "WID_1", "")

        expect(transport.lastBody()).toStrictEqual({ to: "5511", message: "WID_1", emoji: "" })
        expect(message.type).toBe(MessageType.Reaction)
    })

    it("star e pin hidratam o resultado", async () => {
        const transport = new FakeTransport().push(ok({ starred: true })).push(ok({ pinned: false, duration: null }))
        const whappy = client(transport)

        expect(await whappy.messages.star("5511", "WID_1", true)).toStrictEqual({ starred: true })
        expect(transport.lastBody()).toStrictEqual({ chat: "5511", wid: "WID_1", starred: true })

        expect(await whappy.messages.pin("5511", "WID_1", false)).toStrictEqual({ pinned: false, duration: null })
        expect(PinDuration.Week).toBe("7d")
    })

    it("edit offline vira ConflictError", async () => {
        const transport = new FakeTransport().push(
            { code: "INSTANCE_NOT_CONNECTED", message: "Instance not connected." },
            409,
        )

        const error = await client(transport)
            .messages.edit("5511", "WID_1", "x")
            .catch((e: unknown) => e)

        expect(error).toBeInstanceOf(ConflictError)
        expect((error as ConflictError).errorCode).toBe("INSTANCE_NOT_CONNECTED")
    })

    it("mentioned aceita '*' e forwarded vai no corpo de mídia", async () => {
        const transport = new FakeTransport().push(messageResponse("image"), 201)

        await client(transport).messages.image("120363000000000000@g.us", "fil_1", {
            caption: "Atenção, todos",
            mentioned: ["*"],
            forwarded: true,
        })

        expect(transport.lastBody()).toStrictEqual({
            to: "120363000000000000@g.us",
            image: "fil_1",
            caption: "Atenção, todos",
            mentioned: ["*"],
            forwarded: true,
        })
    })
})

describe("status", () => {
    it("text devolve o status postado", async () => {
        const transport = new FakeTransport().push(
            ok({ status: { wid: "3EB0ABC", type: "text", posted_at: "2026-08-12T23:35:50.000000Z" } }),
            201,
        )

        const status = await client(transport).status.text("Olá")

        expect(transport.lastBody()).toStrictEqual({ text: "Olá" })
        expect(status.wid).toBe("3EB0ABC")
        expect(status.type).toBe(StatusType.Text)
        expect(status.postedAt?.toISOString()).toBe("2026-08-12T23:35:50.000Z")
    })

    it("audience", async () => {
        const transport = new FakeTransport().push(
            ok({ audience: { mode: "whitelist", list: ["a@s.whatsapp.net"], recipients: ["a@s.whatsapp.net"] } }),
        )

        const audience = await client(transport).status.audience()

        expect(audience).toStrictEqual({
            mode: AudienceMode.Whitelist,
            list: ["a@s.whatsapp.net"],
            recipients: ["a@s.whatsapp.net"],
        })
    })

    it("mídia ainda processando vira ConflictError", async () => {
        const transport = new FakeTransport().push({ code: "STATUS_MEDIA_NOT_READY", message: "Not ready." }, 409)

        await expect(client(transport).status.image("fil_1")).rejects.toBeInstanceOf(ConflictError)
    })
})

describe("preferences e pairing", () => {
    it("get hidrata as preferências", async () => {
        const transport = new FakeTransport().push(ok({ preferences: preferencesData() }))

        const preferences = await client(transport).preferences.get()

        expect(preferences).toStrictEqual({
            history: true,
            historyFull: false,
            download: { mode: DownloadMode.Async },
            online: { enabled: false },
            read: { messages: ReadMessagesMode.OnDemand, status: "off" },
            calls: { reject: true, message: "Não atendo ligações." },
        })
    })

    it("update manda snake_case só com o que foi informado", async () => {
        const transport = new FakeTransport().push(ok({ preferences: preferencesData() }))

        await client(transport).preferences.update({ history: true, historyFull: true, read: { status: "delayed" } })

        expect(transport.lastBody()).toStrictEqual({ history: true, history_full: true, read: { status: "delayed" } })
    })

    it("scan aceita preferências da nova conexão", async () => {
        const transport = new FakeTransport().push(ok({ instance: instanceData() }))

        await client(transport, null).pairing.scan("Atendimento", {
            preferences: { online: { enabled: true }, calls: { reject: true } },
        })

        expect(transport.lastBody()).toStrictEqual({
            name: "Atendimento",
            preferences: { online: { enabled: true }, calls: { reject: true } },
        })
    })

    it("code aceita preferências", async () => {
        const transport = new FakeTransport().push(ok({ code: "1XSK-QX5X", instance: instanceData() }))

        await client(transport, null).pairing.code("5514996123456", undefined, { preferences: { history: true } })

        expect(transport.lastBody()).toStrictEqual({ phone: "5514996123456", preferences: { history: true } })
    })
})

describe("profile", () => {
    it("get, contact e business", async () => {
        const profile = {
            wid: "5511@s.whatsapp.net",
            jid: "5511@s.whatsapp.net",
            lid: "1@lid",
            phone: "5511",
            about: "Disponível",
            picture: "https://pps.whatsapp.net/x",
            business: true,
        }
        const business = {
            wid: "5511@s.whatsapp.net",
            address: "Rua A, 1",
            email: "loja@exemplo.com",
            categories: [{ id: "1", name: "Varejo" }],
            options: { commerce_experience: "catalog" },
            hours_time_zone: "America/Sao_Paulo",
            hours: [{ day_of_week: "mon", mode: "specific_hours", open_time: "09:00", close_time: "18:00" }],
        }
        const transport = new FakeTransport().push(ok({ profile })).push(ok({ profile })).push(ok({ business }))
        const whappy = client(transport)

        expect((await whappy.profile.get()).about).toBe("Disponível")
        expect((await whappy.profile.contact("5511@s.whatsapp.net")).business).toBe(true)

        const result = await whappy.profile.business("5511@s.whatsapp.net")
        expect(result.categories).toStrictEqual([{ id: "1", name: "Varejo" }])
        expect(result.hoursTimeZone).toBe("America/Sao_Paulo")
        expect(result.hours[0]).toStrictEqual({
            dayOfWeek: "mon",
            mode: "specific_hours",
            openTime: "09:00",
            closeTime: "18:00",
        })
        expect(result.options).toStrictEqual({ commerce_experience: "catalog" })
    })

    it("privacy hidrata todos os campos", async () => {
        const transport = new FakeTransport().push(
            ok({
                privacy: {
                    last_seen: "contact_blacklist",
                    online: "match_last_seen",
                    profile: "contacts",
                    status: "all",
                    group_add: "none",
                    read_receipts: "all",
                    call_add: "known",
                },
            }),
        )

        expect(await client(transport).profile.privacy()).toStrictEqual({
            lastSeen: PrivacyValue.ContactBlacklist,
            online: PrivacyValue.MatchLastSeen,
            profile: "contacts",
            status: "all",
            groupAdd: "none",
            readReceipts: "all",
            callAdd: PrivacyValue.Known,
        })
    })

    it("photo e disappearing", async () => {
        const transport = new FakeTransport().push(ok({ picture: { id: "1700000000" } })).push(ok({ duration: "90d" }))
        const whappy = client(transport)

        expect(await whappy.profile.photo("BASE64")).toStrictEqual({ id: "1700000000" })
        expect(await whappy.profile.disappearing("90d")).toBe("90d")
    })

    it("403 MISSING_SCOPE ao editar", async () => {
        const transport = new FakeTransport().push({ code: "MISSING_SCOPE", message: "Missing scope." }, 403)

        const error = await client(transport)
            .profile.update({ name: "Loja" })
            .catch((e: unknown) => e)

        expect(error).toBeInstanceOf(PermissionError)
        expect((error as PermissionError).isMissingScope).toBe(true)
    })
})

describe("blocklist, contacts, pictures, media", () => {
    it("blocklist devolve a lista após a ação", async () => {
        const transport = new FakeTransport().push(ok({ blocked: ["a@s.whatsapp.net", "b@s.whatsapp.net"] }))

        expect(await client(transport).blocklist.block("b@s.whatsapp.net")).toStrictEqual([
            "a@s.whatsapp.net",
            "b@s.whatsapp.net",
        ])
    })

    it("contacts list, get e check", async () => {
        const contact = {
            wid: "5511@s.whatsapp.net",
            jid: "5511@s.whatsapp.net",
            lid: "1@lid",
            phone: "5511",
            name: "Maria Silva",
            short: "Maria",
            notify: "Mari",
            organization: "",
            self: false,
            hidden: false,
        }
        const transport = new FakeTransport()
            .push(ok({ contacts: [contact] }))
            .push(ok({ contact }))
            .push(
                ok({
                    results: [
                        {
                            original: "5511",
                            jid: "5511@s.whatsapp.net",
                            phone: "5511",
                            exists: true,
                            is_business: true,
                            verified_name: "Loja",
                        },
                    ],
                }),
            )
        const whappy = client(transport)

        const [first] = await whappy.contacts.list()
        expect(first?.short).toBe("Maria")
        expect((await whappy.contacts.get("5511@s.whatsapp.net")).notify).toBe("Mari")
        expect(await whappy.contacts.check(["5511"])).toStrictEqual([
            {
                original: "5511",
                jid: "5511@s.whatsapp.net",
                phone: "5511",
                exists: true,
                isBusiness: true,
                verifiedName: "Loja",
            },
        ])
    })

    it("pictures.get sem opções não manda query", async () => {
        const transport = new FakeTransport().push(ok({ picture: { url: "https://pps.whatsapp.net/x" } }))

        const picture = await client(transport).pictures.get("5511@s.whatsapp.net")

        expect(transport.last().url).toBe("https://api.whappy.dev/v1/pictures/5511%40s.whatsapp.net")
        expect(picture.url).toBe("https://pps.whatsapp.net/x")
    })

    it("media.download hidrata o arquivo", async () => {
        const transport = new FakeTransport().push(
            ok({
                file: {
                    id: "fil_1",
                    name: "foto.jpg",
                    mime: "image/jpeg",
                    extension: "jpg",
                    size: 2048,
                    sha256: "abc",
                    url: "https://cdn.whappy.dev/fil_1.jpg",
                    width: 640,
                    height: 480,
                },
            }),
        )

        const file = await client(transport).media.download({
            mime: "image/jpeg",
            extension: "jpg",
            sha256: "a",
            sha256Enc: "b",
            directPath: "/v",
            mediaKey: "c",
        })

        expect(file.size).toBe(2048)
        expect(file.width).toBe(640)
        expect(file.duration).toBeNull()
        expect(file.url).toBe("https://cdn.whappy.dev/fil_1.jpg")
    })

    it("mídia expirada vira GoneError", async () => {
        const transport = new FakeTransport().push({ code: "MEDIA_EXPIRED", message: "Expired." }, 410)

        await expect(
            client(transport).media.download({
                mime: "a",
                extension: "b",
                sha256: "c",
                sha256Enc: "d",
                directPath: "e",
                mediaKey: "f",
            }),
        ).rejects.toBeInstanceOf(GoneError)
    })
})

describe("chats", () => {
    it("mute sem duração não manda corpo", async () => {
        const transport = new FakeTransport().push(ok())

        await client(transport).chats.mute("5511@s.whatsapp.net")

        expect(transport.last().method).toBe("PUT")
        expect(transport.last().body).toBeNull()
    })

    it("delete sem opções não manda corpo e disappearing devolve a duração", async () => {
        const transport = new FakeTransport().push(ok()).push(ok({ duration: "off" }))
        const whappy = client(transport)

        await whappy.chats.delete("5511@s.whatsapp.net")
        expect(transport.last().body).toBeNull()

        expect(await whappy.chats.disappearing("5511@s.whatsapp.net", "off")).toBe("off")
    })
})

describe("groups e communities", () => {
    it("group hidrata dono, expiração e participantes", async () => {
        const transport = new FakeTransport().push(ok({ group: groupData() }))

        const group = await client(transport).groups.get("120363000000000000@g.us", { participants: true })

        expect(transport.last().url).toBe(
            "https://api.whappy.dev/v1/groups/120363000000000000%40g.us?participants=true",
        )
        expect(group.wid).toBe("120363000000000000@g.us")
        expect(group.owner?.kind).toBe(PersonKind.Self)
        expect(group.type).toBe(GroupType.Regular)
        expect(group.participation).toBe(GroupParticipation.Owner)
        expect(group.locked).toBe(true)
        expect(group.messageExpiration).toStrictEqual({
            enabled: true,
            expiration: 604800,
            duration: ExpirationDuration.Week,
        })
        expect(group.parentWid).toBeNull()
        expect(group.createdAt?.toISOString()).toBe("2026-08-12T23:35:50.000Z")
        expect(group.participants[0]?.participation).toBe(GroupParticipation.Admin)
    })

    it("requests, invite e participants", async () => {
        const transport = new FakeTransport()
            .push(ok({ requests: [{ requester: personData(), requested_at: "2026-08-12T23:35:50.000000Z" }] }))
            .push(ok({ link: "https://chat.whatsapp.com/AbC" }))
        const whappy = client(transport)

        const [request] = await whappy.groups.requests("1@g.us")
        expect(request?.requester.name).toBe("Maria")
        expect(request?.requester.kind).toBe(PersonKind.Contact)
        expect(request?.requestedAt).toBeInstanceOf(Date)

        expect(await whappy.groups.invite("1@g.us")).toBe("https://chat.whatsapp.com/AbC")
        expect(transport.last().url).toBe("https://api.whappy.dev/v1/groups/1%40g.us/invite")
    })

    it("convite revogado vira GoneError e não-admin vira PermissionError", async () => {
        const transport = new FakeTransport()
            .push({ code: "GROUP_INVITE_REVOKED", message: "Revoked." }, 410)
            .push({ code: "GROUP_NOT_ADMIN", message: "Not admin." }, 403)
        const whappy = client(transport)

        await expect(whappy.groups.join("AbC")).rejects.toBeInstanceOf(GoneError)

        const error = await whappy.groups.removePhoto("1@g.us").catch((e: unknown) => e)
        expect(error).toBeInstanceOf(PermissionError)
        expect((error as PermissionError).isMissingScope).toBe(false)
    })

    it("communities", async () => {
        const transport = new FakeTransport()
            .push(ok({ community: { ...groupData(), type: "community" } }), 201)
            .push(ok({ linked: ["1@g.us"], failed: ["2@g.us"] }))
            .push(ok({ unlinked: ["1@g.us"], failed: [] }))
            .push(ok({ participants: [personData()] }))
        const whappy = client(transport)

        expect((await whappy.communities.create("Bairro")).type).toBe(GroupType.Community)
        expect(await whappy.communities.link("c@g.us", ["1@g.us", "2@g.us"])).toStrictEqual({
            linked: ["1@g.us"],
            failed: ["2@g.us"],
        })
        expect(await whappy.communities.unlink("c@g.us", ["1@g.us"])).toStrictEqual({
            unlinked: ["1@g.us"],
            failed: [],
        })
        expect((await whappy.communities.participants("c@g.us"))[0]?.phone).toBe("5514996123456")
    })
})

describe("webhooks (gerenciamento)", () => {
    it("create hidrata o webhook com secret", async () => {
        const transport = new FakeTransport().push(ok(webhookData()), 201)

        const webhook = await client(transport, null).webhooks.create({
            name: "CRM",
            url: "https://crm.exemplo.com/whappy",
            events: ["contact:new/*"],
            type: WebhookType.Scoped,
            instances: ["ins_01j9x8k2m3n4p5q6r7s8t9v0w1"],
        })

        expect(transport.lastBody()).toStrictEqual({
            name: "CRM",
            url: "https://crm.exemplo.com/whappy",
            events: ["contact:new/*"],
            type: "scoped",
            instances: ["ins_01j9x8k2m3n4p5q6r7s8t9v0w1"],
        })
        expect(webhook.secret).toBe("whsec_abc")
        expect(webhook.type).toBe(WebhookType.Scoped)
        expect(webhook.events).toStrictEqual(["contact:new/*"])
        expect(webhook.createdAt).toBeInstanceOf(Date)
    })

    it("deliveries hidrata a página de entregas", async () => {
        const transport = new FakeTransport().push(
            pageOf([
                {
                    id: "dlv_1",
                    object: "delivery",
                    source: "manual",
                    code: 500,
                    success: false,
                    duration: 120,
                    attempt: 2,
                    error: "Server Error",
                    response_body: "oops",
                    event: { id: "evt_1", type: "message.received", topic: "contact:new/text" },
                    created_at: "2026-08-12T23:35:50.000000Z",
                    updated_at: "2026-08-12T23:35:50.000000Z",
                },
            ]),
        )

        const page = await client(transport, null).webhooks.deliveries("whk_1")
        const [delivery] = page.data

        expect(delivery?.source).toBe(DeliverySource.Manual)
        expect(delivery?.code).toBe(500)
        expect(delivery?.success).toBe(false)
        expect(delivery?.responseBody).toBe("oops")
        expect(delivery?.event).toStrictEqual({ id: "evt_1", type: "message.received", topic: "contact:new/text" })
        expect(page.meta.total).toBe(60)
    })

    it("resend devolve os eventos e delete descarta o corpo nulo", async () => {
        const transport = new FakeTransport()
            .push(ok([{ id: "evt_1", type: "message.received", topic: null }]))
            .push({ code: "SUCCESS", data: null })
        const whappy = client(transport, null)

        expect(await whappy.webhooks.resend("whk_1", ["evt_1"])).toStrictEqual([
            { id: "evt_1", type: "message.received", topic: null },
        ])
        await expect(whappy.webhooks.delete("whk_1")).resolves.toBeUndefined()
    })

    it("rotateSecret devolve o webhook com o secret novo", async () => {
        const transport = new FakeTransport().push(ok({ ...webhookData(), secret: "whsec_new" }))

        expect((await client(transport, null).webhooks.rotateSecret("whk_1")).secret).toBe("whsec_new")
    })

    it("sem webhooks:read vira PermissionError", async () => {
        const transport = new FakeTransport().push({ code: "MISSING_SCOPE", message: "Missing scope." }, 403)

        await expect(client(transport, null).webhooks.list()).rejects.toBeInstanceOf(PermissionError)
    })
})

describe("files", () => {
    it("upload reserva com tamanho e sha256, manda os bytes sem a API Key e processa", async () => {
        const transport = new FakeTransport()
            .push({ ...ok(fileData()), urls: { upload: "https://storage.test/files/abc.jpg?sig=1" } }, 201)
            .pushRaw({ status: 200, headers: {}, body: "" })
            .push(ok(fileData({ status: "processing" })), 202)

        const file = await client(transport, null).files.upload({
            content: new TextEncoder().encode("abc"),
            name: "Catalogo.JPG",
            type: UploadType.Image,
            mime: "image/jpeg",
        })

        const [reserve, put, process] = transport.calls
        expect(JSON.parse(String(reserve?.body))).toStrictEqual({
            name: "Catalogo.JPG",
            type: "image",
            mime: "image/jpeg",
            extension: "jpg",
            hash: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
            size: 3,
        })
        expect(put?.method).toBe("PUT")
        expect(put?.url).toBe("https://storage.test/files/abc.jpg?sig=1")
        expect(put?.headers).toStrictEqual({ "Content-Type": "image/jpeg" })
        expect(new TextDecoder().decode(put?.body as Uint8Array)).toBe("abc")
        expect(process?.url).toBe("https://api.whappy.dev/v1/files/fil_01k9x2q8m4n6p7r3s5t2v8w0yz/process")
        expect(process?.body).toBeNull()
        expect(file.status).toBe(FileStatus.Processing)
    })

    it("upload aceita Blob e repassa o preset", async () => {
        const transport = new FakeTransport()
            .push({ ...ok(fileData()), urls: { upload: "https://storage.test/put" } }, 201)
            .pushRaw({ status: 200, headers: {}, body: "" })
            .push(ok(fileData({ status: "ready" })))

        await client(transport, null).files.upload({
            content: new Blob(["abc"]),
            name: "a.ogg",
            type: UploadType.Audio,
            mime: "audio/ogg",
            preset: "chat-voice",
        })

        expect(transport.lastBody()).toStrictEqual({ preset: "chat-voice" })
    })

    it("upload falha quando o storage recusa o PUT", async () => {
        const transport = new FakeTransport()
            .push({ ...ok(fileData()), urls: { upload: "https://storage.test/put" } }, 201)
            .pushRaw({ status: 403, headers: {}, body: "<Error>expired</Error>" })

        await expect(
            client(transport, null).files.upload({
                content: new Uint8Array([1]),
                name: "a.pdf",
                type: UploadType.Document,
                mime: "application/pdf",
            }),
        ).rejects.toThrow("HTTP 403")
        expect(transport.calls).toHaveLength(2)
    })

    it("hidrata status, miniatura, variantes e datas", async () => {
        const transport = new FakeTransport().push(
            ok(
                fileData({
                    status: "ready",
                    url: "https://files.test/a.jpg",
                    properties: { width: 10, height: 20 },
                    thumbnail: { id: "fil_t", url: "https://files.test/t.jpg" },
                    variants: [{ id: "fil_v", preset: "chat-sticker", url: "https://files.test/v.webp" }],
                    expires_at: "2026-12-10T00:00:00.000000Z",
                    processed_at: "2026-12-05T14:02:11.000000Z",
                }),
            ),
        )

        const file = await client(transport, null).files.get("fil_01")

        expect(file.status).toBe(FileStatus.Ready)
        expect(file.properties).toStrictEqual({ width: 10, height: 20 })
        expect(file.thumbnail).toStrictEqual({ id: "fil_t", url: "https://files.test/t.jpg" })
        expect(file.variants).toStrictEqual([{ id: "fil_v", preset: "chat-sticker", url: "https://files.test/v.webp" }])
        expect(file.expiresAt?.toISOString()).toBe("2026-12-10T00:00:00.000Z")
        expect(transport.last().headers["X-Instance-ID"]).toBeUndefined()
    })

    it("sem messages:write vira PermissionError", async () => {
        const transport = new FakeTransport().push({ code: "MISSING_SCOPE", message: "Missing scope." }, 403)

        await expect(client(transport, null).files.keep("fil_1")).rejects.toBeInstanceOf(PermissionError)
    })
})
