import { describe, expect, it } from "vitest"
import { InstanceStatus, InstanceType, MissingInstanceError, ValidationError } from "../src/index.js"
import { client, FakeTransport, instanceData } from "./support.js"

describe("pairing", () => {
    it("scan cria instância sem header de instância", async () => {
        const transport = new FakeTransport().push({ code: "SUCCESS", data: { instance: instanceData() } })

        const pairing = await client(transport, null).pairing.scan("Atendimento")

        const request = transport.last()
        expect(request.method).toBe("POST")
        expect(request.url).toBe("https://api.whappy.dev/v1/pairing/scan")
        expect(request.headers).not.toHaveProperty("X-Instance-ID")
        expect(transport.lastBody()).toStrictEqual({ name: "Atendimento" })
        expect(pairing.code).toBeNull()
        expect(pairing.instance.id).toBe("ins_01j9x8k2m3n4p5q6r7s8t9v0w1")
        expect(pairing.instance.status).toBe(InstanceStatus.Created)
        expect(pairing.instance.type).toBe(InstanceType.Personal)
        expect(pairing.instance.createdAt?.toISOString()).toBe("2026-08-12T23:35:50.000Z")
    })

    it("scan sem nome manda objeto vazio", async () => {
        const transport = new FakeTransport().push({ code: "SUCCESS", data: { instance: instanceData() } })

        await client(transport, null).pairing.scan()

        expect(transport.last().body).toBe("{}")
    })

    it("code devolve o código de pareamento", async () => {
        const transport = new FakeTransport().push({
            code: "SUCCESS",
            data: { code: "1XSK-QX5X", instance: instanceData() },
        })

        const pairing = await client(transport, null).pairing.code("5514996123456", "Comercial")

        expect(transport.last().url).toBe("https://api.whappy.dev/v1/pairing/code")
        expect(transport.lastBody()).toStrictEqual({ phone: "5514996123456", name: "Comercial" })
        expect(pairing.code).toBe("1XSK-QX5X")
    })

    it("code com erro de validação", async () => {
        const transport = new FakeTransport().push(
            {
                code: "VALIDATION_FAILED",
                message: "The given data was invalid.",
                errors: { phone: ["The phone field is required."] },
            },
            422,
        )

        const error = await client(transport, null)
            .pairing.code("")
            .catch((e: unknown) => e)

        expect(error).toBeInstanceOf(ValidationError)
        expect((error as ValidationError).errorCode).toBe("VALIDATION_FAILED")
        expect((error as ValidationError).errorsFor("phone")).toStrictEqual(["The phone field is required."])
    })

    it("qr usa a instância e desembrulha o código", async () => {
        const transport = new FakeTransport().push({
            code: "SUCCESS",
            data: { qr: { code: "https://wa.me/settings/linked_devices#2@abc" } },
        })

        const qr = await client(transport, null).withInstance("ins_new").pairing.qr()

        const request = transport.last()
        expect(request.method).toBe("GET")
        expect(request.url).toBe("https://api.whappy.dev/v1/pairing/qr")
        expect(request.headers["X-Instance-ID"]).toBe("ins_new")
        expect(request.body).toBeNull()
        expect(qr.code).toBe("https://wa.me/settings/linked_devices#2@abc")
    })

    it("qr exige instância", async () => {
        await expect(client(new FakeTransport(), null).pairing.qr()).rejects.toBeInstanceOf(MissingInstanceError)
    })
})
