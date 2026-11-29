import { describe, expect, it } from "vitest"
import { HealthState, InstanceStatus, MissingInstanceError, NotFoundError, type Whappy } from "../src/index.js"
import { client, FakeTransport, healthResponse } from "./support.js"

const actions: Array<[string, string, (w: Whappy) => Promise<void>]> = [
    ["POST", "/connect", (w) => w.session.connect()],
    ["DELETE", "/disconnect", (w) => w.session.disconnect()],
    ["DELETE", "/unpair", (w) => w.session.unpair()],
]

describe("session", () => {
    it.each(actions)("%s %s com instância e sem corpo", async (method, path, call) => {
        const transport = new FakeTransport().push({ code: "SUCCESS" })

        await expect(call(client(transport))).resolves.toBeUndefined()

        const request = transport.last()
        expect(request.method).toBe(method)
        expect(request.url).toBe(`https://api.whappy.dev/v1${path}`)
        expect(request.headers["X-Instance-ID"]).toBe("ins_test")
        expect(request.body).toBeNull()
        expect(request.headers).not.toHaveProperty("Content-Type")
    })

    it.each(actions)("%s %s exige instância", async (_method, _path, call) => {
        await expect(call(client(new FakeTransport(), null))).rejects.toBeInstanceOf(MissingInstanceError)
    })

    it("health hidrata a estrutura aninhada", async () => {
        const transport = new FakeTransport().push(healthResponse())

        const health = await client(transport).session.health()

        expect(transport.last().url).toBe("https://api.whappy.dev/v1/health")
        expect(health.state).toBe(HealthState.Ready)
        expect(health.can.send).toBe(true)
        expect(health.connection).toStrictEqual({ connected: true, paired: true, unstable: false })
        expect(health.sync).toStrictEqual({ active: false, elapsed: 0, pending: [], historyBlobsPending: 0 })
        expect(health.session?.id).toBe("sess_01j9x8k2m3n4p5q6r7s8t9v0w1")
        expect(health.session?.uptime).toBe(734521)
        expect(health.session?.events.live).toBe(42)
        expect(health.session?.messages.outgoing).toBe(9)
        expect(health.instance.status).toBe(InstanceStatus.Connected)
        expect(health.instance.pairedAt?.toISOString()).toBe("2026-07-01T14:22:10.000Z")
        expect(health.instance.bannedAt).toBeNull()
    })

    it("health sem sessão", async () => {
        const body = healthResponse()
        body.data.health.state = "disconnected"
        body.data.health.session = null
        const transport = new FakeTransport().push(body)

        const health = await client(transport).session.health()

        expect(health.state).toBe("disconnected")
        expect(health.session).toBeNull()
    })

    it("ping converte IsConnected", async () => {
        const transport = new FakeTransport().push({ code: "SUCCESS", data: { ping: { IsConnected: true } } })

        expect((await client(transport).session.ping()).isConnected).toBe(true)
        expect(transport.last().url).toBe("https://api.whappy.dev/v1/ping")
    })

    it("instância não encontrada", async () => {
        const transport = new FakeTransport().push({ code: "INSTANCE_NOT_FOUND", message: "Instance not found." }, 404)

        const error = await client(transport)
            .session.ping()
            .catch((e: unknown) => e)

        expect(error).toBeInstanceOf(NotFoundError)
        expect((error as NotFoundError).errorCode).toBe("INSTANCE_NOT_FOUND")
        expect((error as NotFoundError).message).toBe("Instance not found.")
        expect((error as NotFoundError).status).toBe(404)
    })
})
