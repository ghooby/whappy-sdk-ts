import { describe, expect, it } from "vitest"
import { type Message, MessageStatus, MissingInstanceError, type Whappy } from "../src/index.js"
import { client, FakeTransport, messageResponse } from "./support.js"

const to = "5511999999999"

const minimal: Array<[string, (w: Whappy) => Promise<Message>, Record<string, unknown>]> = [
    ["text", (w) => w.messages.text(to, "Olá"), { to, text: "Olá" }],
    ["image", (w) => w.messages.image(to, "https://x.dev/a.jpg"), { to, image: "https://x.dev/a.jpg" }],
    ["video", (w) => w.messages.video(to, "fil_1"), { to, video: "fil_1" }],
    ["audio", (w) => w.messages.audio(to, "fil_2"), { to, audio: "fil_2" }],
    ["voice", (w) => w.messages.voice(to, "fil_3"), { to, voice: "fil_3" }],
    ["document", (w) => w.messages.document(to, "fil_4"), { to, document: "fil_4" }],
    ["sticker", (w) => w.messages.sticker(to, "fil_5"), { to, sticker: "fil_5" }],
    ["location", (w) => w.messages.location(to, -23.5505, -46.6333), { to, latitude: -23.5505, longitude: -46.6333 }],
    [
        "contact",
        (w) => w.messages.contact(to, "Suporte", "+5514996123456"),
        { to, name: "Suporte", phone: "+5514996123456" },
    ],
]

describe("messages", () => {
    it.each(minimal)("envia %s para a rota certa", async (type, call, expectedBody) => {
        const transport = new FakeTransport().push(messageResponse(type), 201)

        const message = await call(client(transport))

        const request = transport.last()
        expect(request.method).toBe("POST")
        expect(request.url).toBe(`https://api.whappy.dev/v1/messages/${type}`)
        expect(request.headers["X-Instance-ID"]).toBe("ins_test")
        expect(request.headers["Content-Type"]).toBe("application/json")
        expect(transport.lastBody()).toStrictEqual(expectedBody)

        expect(message.type).toBe(type)
        expect(message.status).toBe(MessageStatus.Queued)
        expect(message.instance?.id).toBe("ins_01j9x8k2m3n4p5q6r7s8t9v0w1")
    })

    it.each(minimal)("%s exige instância e não chega na rede", async (_type, call) => {
        const transport = new FakeTransport()

        await expect(call(client(transport, null))).rejects.toBeInstanceOf(MissingInstanceError)
        expect(transport.calls).toHaveLength(0)
    })

    it("texto com menções e opções comuns", async () => {
        const transport = new FakeTransport().push(messageResponse(), 201)

        await client(transport).messages.text("120363000000000000@g.us", "Oi @5511999999999", {
            mentioned: ["5511999999999"],
            delay: 0,
            composing: 1500,
            quoted: { message: "WID_X", participant: "5511888888888@s.whatsapp.net" },
        })

        expect(transport.lastBody()).toStrictEqual({
            to: "120363000000000000@g.us",
            text: "Oi @5511999999999",
            mentioned: ["5511999999999"],
            delay: 0,
            composing: 1500,
            quoted: { message: "WID_X", participant: "5511888888888@s.whatsapp.net" },
        })
    })

    it("campos opcionais de mídia viram snake_case e ordem do corpo segue o PHP", async () => {
        const transport = new FakeTransport().push(messageResponse("image", "pending"), 201)

        const message = await client(transport).messages.image(to, "data:image/png;base64,AAAA", {
            caption: "Legenda",
            viewOnce: true,
            cache: false,
        })

        expect(transport.last().body).toBe(
            '{"to":"5511999999999","image":"data:image/png;base64,AAAA","caption":"Legenda","view_once":true,"cache":false}',
        )
        expect(message.status).toBe("pending")
    })

    it("voice, document e location com opcionais", async () => {
        const transport = new FakeTransport()
            .push(messageResponse("voice"), 201)
            .push(messageResponse("document"), 201)
            .push(messageResponse("location"), 201)
        const whappy = client(transport)

        await whappy.messages.voice("5511", "fil_v", { viewOnce: true, quoted: { message: "WID_Q" } })
        expect(transport.lastBody()).toStrictEqual({
            to: "5511",
            voice: "fil_v",
            view_once: true,
            quoted: { message: "WID_Q" },
        })

        await whappy.messages.document("5511", "https://x.dev/a.pdf", { caption: "Contrato", mentioned: ["5512"] })
        expect(transport.lastBody()).toStrictEqual({
            to: "5511",
            document: "https://x.dev/a.pdf",
            caption: "Contrato",
            mentioned: ["5512"],
        })

        await whappy.messages.location("5511", 1.5, 2.25, { name: "Escritório", address: "Rua A, 1" })
        expect(transport.lastBody()).toStrictEqual({
            to: "5511",
            latitude: 1.5,
            longitude: 2.25,
            name: "Escritório",
            address: "Rua A, 1",
        })
    })

    it("lista de menções vazia não é enviada", async () => {
        const transport = new FakeTransport().push(messageResponse(), 201)

        await client(transport).messages.text("5511", "ação 🚀 https://whappy.dev", { mentioned: [] })

        expect(transport.last().body).toBe('{"to":"5511","text":"ação 🚀 https://whappy.dev"}')
    })
})
