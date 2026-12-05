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

    it("catálogo de eventos espelha os enums do backend", () => {
        // Mesma contagem de app/Enums/EventType.php e EventTopic.php do whappy-backend.
        expect(Object.keys(EventType)).toHaveLength(32)
        expect(Object.keys(EventTopic)).toHaveLength(215)
        expect(new Set(Object.values(EventTopic)).size).toBe(215)
        expect(EventTopic.ContactNewText).toBe("contact:new/text")

        for (const type of [
            "message.reaction",
            "status.updated",
            "call.updated",
            "media.updated",
            "file.updated",
            "processing.updated",
            "privacy.updated",
            "blocklist.updated",
        ]) {
            expect(Object.values(EventType)).toContain(type)
        }

        expect(EventTopic.BlocklistChanged).toBe("blocklist:changed")
        expect(Object.values(EventTopic).filter((topic) => topic.startsWith("user:"))).toStrictEqual([])
    })
})

describe("versão", () => {
    it("VERSION (User-Agent) vem do package.json", async () => {
        const { VERSION } = await import("../src/index.js")
        const pkg = await import("../package.json", { with: { type: "json" } })

        expect(VERSION).toBe(pkg.default.version)
    })
})
