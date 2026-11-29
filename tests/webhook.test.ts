import { describe, expect, it } from "vitest"
import {
    constructFrom,
    Environment,
    EventTopic,
    EventType,
    isTopic,
    isType,
    isValidSignature,
    SignatureVerificationError,
    signWebhook,
    verifySignature,
    Webhook,
    WebhookHandler,
} from "../src/index.js"
import { type Vector, webhookVectors } from "./support.js"

// Mesmos vetores do SDK PHP — gerados pelo código que assina os webhooks no Whappy.
const [contact, invite] = webhookVectors as [Vector, Vector]
const now = (v: Vector) => Number(v.timestamp)

describe("assinatura de webhook", () => {
    it.each(webhookVectors.map((v) => [v.name, v] as const))("%s assina igual à plataforma", async (_name, v) => {
        expect(await signWebhook(v.payload, v.timestamp, v.secret)).toBe(v.signature)
        expect(await isValidSignature(v.payload, v.signature, v.timestamp, v.secret, { now: now(v) })).toBe(true)
        // Bytes em vez de string dão o mesmo resultado.
        expect(
            await isValidSignature(new TextEncoder().encode(v.payload), v.signature, v.timestamp, v.secret, {
                now: now(v),
            }),
        ).toBe(true)
    })

    it.each(webhookVectors.map((v) => [v.name, v] as const))("%s rejeita adulteração", async (_name, v) => {
        const at = { now: now(v) }

        expect(await isValidSignature(`${v.payload} `, v.signature, v.timestamp, v.secret, at)).toBe(false)
        expect(await isValidSignature(v.payload, v.signature, String(now(v) + 1), v.secret, at)).toBe(false)
        expect(await isValidSignature(v.payload, v.signature, v.timestamp, `${v.secret}x`, at)).toBe(false)
        expect(await isValidSignature(v.payload, v.signature.slice(0, 62), v.timestamp, v.secret, at)).toBe(false)

        // JSON.stringify(JSON.parse(body)) desfaz os escapes \/ e \uXXXX do Whappy: tem que falhar.
        const reencoded = JSON.stringify(JSON.parse(v.payload))
        if (reencoded !== v.payload) {
            expect(await isValidSignature(reencoded, v.signature, v.timestamp, v.secret, at)).toBe(false)
        }
    })

    it("aceita hex maiúsculo e espaços em volta", async () => {
        expect(
            await isValidSignature(
                contact.payload,
                ` ${contact.signature.toUpperCase()}\n`,
                ` ${contact.timestamp}`,
                contact.secret,
                {
                    tolerance: 0,
                },
            ),
        ).toBe(true)
    })

    it.each([
        ["", "1796040000", "X-Webhook-Signature ausente"],
        ["abc", "", "X-Webhook-Timestamp ausente ou inválido"],
        ["abc", "17960400.5", "X-Webhook-Timestamp ausente ou inválido"],
    ])("rejeita headers ausentes/malformados (%j, %j)", async (signature, timestamp, message) => {
        await expect(verifySignature("{}", signature, timestamp, "whsec_x")).rejects.toThrow(message)
    })

    it("rejeita timestamps velhos e futuros; tolerância 0 desliga", async () => {
        const handler = new WebhookHandler(contact.secret, 300)
        const ts = now(contact)

        await handler.constructEvent(contact.payload, contact.signature, contact.timestamp, { now: ts + 300 })
        await handler.constructEvent(contact.payload, contact.signature, contact.timestamp, { now: ts - 300 })

        for (const instant of [ts + 301, ts - 301]) {
            await expect(
                handler.constructEvent(contact.payload, contact.signature, contact.timestamp, { now: instant }),
            ).rejects.toThrow(/tolerância/)
        }

        const event = await handler
            .withTolerance(0)
            .constructEvent(contact.payload, contact.signature, contact.timestamp, { now: ts + 86_400 })
        expect(event.id).toBe("evt_01jdx8k2m3n4p5q6r7s8t9v0w1")
    })
})

describe("eventos de webhook", () => {
    it("constrói a partir de objeto de headers (Express/Node)", async () => {
        const event = await new WebhookHandler(contact.secret).constructEventFromHeaders(
            contact.payload,
            {
                "x-webhook-signature": [contact.signature],
                "X-Webhook-Timestamp": contact.timestamp,
                "X-WEBHOOK-ATTEMPT": contact.attempt,
            },
            { now: now(contact) + 10 },
        )

        expect(event.id).toBe("evt_01jdx8k2m3n4p5q6r7s8t9v0w1")
        expect(event.type).toBe(EventType.MessageReceived)
        expect(event.topic).toBe(EventTopic.ContactNewText)
        expect(isType(event, EventType.MessageReceived)).toBe(true)
        expect(isTopic(event, "contact:new/text", EventTopic.GroupNewText)).toBe(true)
        expect(isTopic(event, EventTopic.GroupNewText)).toBe(false)
        expect(event.environment).toBe(Environment.Live)
        expect(event.instance).toBe("ins_01j9x8k2m3n4p5q6r7s8t9v0w1")
        expect(event.occurredAt?.toISOString()).toBe("2026-11-29T12:00:00.000Z")
        expect(event.timestamp).toBe(1795953600)
        expect(event.attempt).toBe(1)
        expect(event.payload.text).toBe("Olá, ação & reação — https://whappy.dev/docs 🚀")
    })

    it("constrói a partir de Headers do fetch", async () => {
        const headers = new Headers({
            "X-Webhook-Signature": invite.signature,
            "X-Webhook-Timestamp": invite.timestamp,
        })

        const event = await new WebhookHandler(invite.secret, 0).constructEventFromHeaders(invite.payload, headers)

        expect(event.type).toBe(EventType.InviteCreated)
        expect(event.environment).toBe(Environment.Test)
        expect(event.instance).toBeNull()
        expect(event.attempt).toBeNull()
        expect(event.payload).toStrictEqual({ email: "pessoa@exemplo.com", roles: ["admin"] })
    })

    it("atalho Webhook.constructEvent", async () => {
        const event = await Webhook.constructEvent(invite.payload, invite.signature, invite.timestamp, invite.secret, {
            tolerance: 0,
            attempt: 3,
        })

        expect(event.attempt).toBe(3)
    })

    it("rejeita corpo assinado que não é JSON", async () => {
        const signature = await signWebhook("not json", "1796040000", "whsec_x")

        await expect(
            new WebhookHandler("whsec_x").constructEvent("not json", signature, "1796040000", { now: 1796040000 }),
        ).rejects.toThrow(SignatureVerificationError)
    })

    it("reconstrói de payload salvo sem verificar", () => {
        const fromString = constructFrom(contact.payload)
        const fromObject = Webhook.constructFrom(JSON.parse(contact.payload))

        expect(fromString.id).toBe(fromObject.id)
        expect(fromString.topicString).toBe("contact:new/text")
        expect(() => constructFrom("{")).toThrow(/JSON/)
    })

    it("tipo e topic desconhecidos ficam como string", () => {
        const event = constructFrom({ id: "evt_1", type: "future.thing", topic: "future:thing", payload: {} })

        expect(event.type).toBeNull()
        expect(event.topic).toBeNull()
        expect(event.typeString).toBe("future.thing")
        expect(event.topicString).toBe("future:thing")
        expect(isType(event, "future.thing")).toBe(true)
    })
})
