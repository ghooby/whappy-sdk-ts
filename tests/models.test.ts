import { describe, expect, it } from "vitest"
import { EventTopic, EventType, InstanceStatus, MessageContext, MessageStatus } from "../src/index.js"
import { toInstance, toMessage, toPing } from "../src/models.js"
import { instanceData, messageResponse } from "./support.js"

describe("hidratação", () => {
    it("mensagem mapeia snake_case e datas", () => {
        const message = toMessage({
            ...messageResponse().data,
            context: "group",
            status: "failed",
            code: "CHAT_INVALID_WID",
            failed_at: "2026-08-12T23:36:00.000000Z",
            metadata: { origin: "crm" },
        })

        expect(message.context).toBe(MessageContext.Group)
        expect(message.status).toBe(MessageStatus.Failed)
        expect(message.code).toBe("CHAT_INVALID_WID")
        expect(message.wid).toBe("WID_A1B2C3D4E5F6G7H8")
        expect(message.metadata).toStrictEqual({ origin: "crm" })
        expect(message.failedAt?.toISOString()).toBe("2026-08-12T23:36:00.000Z")
        expect(message.sentAt).toBeNull()
        expect(message.instance).toStrictEqual({ id: "ins_01j9x8k2m3n4p5q6r7s8t9v0w1", object: "instance" })
    })

    it("enum desconhecido vira null em vez de quebrar", () => {
        const message = toMessage({ ...messageResponse().data, type: "poll", status: "read" })

        expect(message.type).toBeNull()
        expect(message.status).toBeNull()
    })

    it("data inválida vira null", () => {
        expect(toMessage({ ...messageResponse().data, created_at: "não é data" }).createdAt).toBeNull()
    })

    it("instância banida", () => {
        const instance = toInstance({
            ...instanceData(),
            status: "temporary_banned",
            ban_expires_at: "2026-08-13T23:35:50.000000Z",
            profile_name: "Loja",
        })

        expect(instance.status).toBe(InstanceStatus.TemporaryBanned)
        expect(instance.profileName).toBe("Loja")
        expect(instance.banExpiresAt).toBeInstanceOf(Date)
    })

    it("ping padrão é false", () => {
        expect(toPing({}).isConnected).toBe(false)
    })

    it("catálogo de eventos espelha o SDK PHP", () => {
        // Mesma contagem de tests/Unit/ConfigTest.php do whappy-php.
        expect(Object.keys(EventType)).toHaveLength(28)
        expect(Object.keys(EventTopic)).toHaveLength(180)
        expect(EventTopic.ContactNewText).toBe("contact:new/text")
    })
})

describe("versão", () => {
    it("VERSION (User-Agent) vem do package.json", async () => {
        const { VERSION } = await import("../src/index.js")
        const pkg = await import("../package.json", { with: { type: "json" } })

        expect(VERSION).toBe(pkg.default.version)
    })
})
