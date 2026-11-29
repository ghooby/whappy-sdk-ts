import { describe, expect, it } from "vitest"
import {
    ApiError,
    AuthenticationError,
    FetchTransport,
    RateLimitError,
    TransportError,
    VERSION,
    Whappy,
} from "../src/index.js"
import { client, FakeTransport, messageResponse } from "./support.js"

describe("client", () => {
    it("headers padrão", async () => {
        const transport = new FakeTransport().push({ code: "SUCCESS", data: { ping: { IsConnected: false } } })

        await client(transport).session.ping()

        const { headers, timeout } = transport.last()
        expect(headers["X-Api-Key"]).toBe("key_test")
        expect(headers["X-Instance-ID"]).toBe("ins_test")
        expect(headers.Accept).toBe("application/json")
        expect(headers["User-Agent"]).toBe(`whappy-ts/${VERSION}`)
        expect(timeout).toBe(30_000)
    })

    it("withInstance é imutável e reaproveita chave e transporte", async () => {
        const transport = new FakeTransport().push(messageResponse(), 201).push(messageResponse(), 201)
        const whappy = new Whappy("key_short", { instanceId: "ins_a", transport, headers: { "X-Trace": "1" } })
        const other = whappy.withInstance("ins_b")

        await whappy.messages.text("5511", "a")
        expect(transport.last().headers["X-Instance-ID"]).toBe("ins_a")

        await other.messages.text("5511", "b")
        expect(transport.last().headers["X-Instance-ID"]).toBe("ins_b")
        expect(transport.last().headers["X-Api-Key"]).toBe("key_short")
        expect(transport.last().headers["X-Trace"]).toBe("1")
        expect(whappy.config.instanceId).toBe("ins_a")
        expect(Object.isFrozen(whappy.config)).toBe(true)
    })

    it("base URL, timeout e headers customizados", async () => {
        const transport = new FakeTransport().push({ code: "SUCCESS" })

        await new Whappy("key", {
            instanceId: "ins_x",
            baseUrl: "http://localhost:8000/v1/",
            timeout: 5000,
            headers: { "X-Trace": "abc" },
            transport,
        }).session.connect()

        expect(transport.last().url).toBe("http://localhost:8000/v1/connect")
        expect(transport.last().timeout).toBe(5000)
        expect(transport.last().headers["X-Trace"]).toBe("abc")
    })

    it("erro de autenticação", async () => {
        const transport = new FakeTransport().push({ code: "INVALID_TOKEN", message: "Unauthenticated." }, 401)

        await expect(client(transport).session.ping()).rejects.toThrow(AuthenticationError)
    })

    it("refaz 429 até em POST", async () => {
        const transport = new FakeTransport()
            .push({ code: "RATE_LIMITED", message: "Too Many Attempts." }, 429, { "retry-after": "0" })
            .push(messageResponse(), 201)

        const message = await client(transport, "ins_test", 2).messages.text("5511", "oi")

        expect(transport.calls).toHaveLength(2)
        expect(message.id).toBe("msg_01j9x8k2m3n4p5q6r7s8t9v0w1")
    })

    it("desiste após maxRetries com detalhes do rate limit", async () => {
        const headers = { "retry-after": "0", "x-ratelimit-limit": "120", "x-ratelimit-remaining": "0" }
        const transport = new FakeTransport()
            .push({ code: "RATE_LIMITED", message: "Too Many Attempts." }, 429, headers)
            .push({ code: "RATE_LIMITED", message: "Too Many Attempts." }, 429, headers)

        const error = await client(transport, "ins_test", 1)
            .session.ping()
            .catch((e: unknown) => e)

        expect(error).toBeInstanceOf(RateLimitError)
        expect(transport.calls).toHaveLength(2)
        const rateLimit = error as RateLimitError
        expect(rateLimit.errorCode).toBe("RATE_LIMITED")
        expect(rateLimit.retryAfter).toBe(0)
        expect(rateLimit.limit).toBe(120)
        expect(rateLimit.remaining).toBe(0)
    })

    it("não refaz 5xx em POST para não duplicar mensagem", async () => {
        const transport = new FakeTransport().push({ code: "INTERNAL_ERROR", message: "Server Error" }, 500)

        const error = await client(transport, "ins_test", 3)
            .messages.text("5511", "oi")
            .catch((e: unknown) => e)

        expect(transport.calls).toHaveLength(1)
        expect(error).toBeInstanceOf(ApiError)
        expect((error as ApiError).status).toBe(500)
        expect((error as ApiError).errorCode).toBe("INTERNAL_ERROR")
    })

    it("refaz 5xx em GET", async () => {
        const transport = new FakeTransport()
            .push({ message: "Bad Gateway" }, 502, { "retry-after": "0" })
            .push({ code: "SUCCESS", data: { ping: { IsConnected: true } } })

        expect((await client(transport, "ins_test", 1).session.ping()).isConnected).toBe(true)
        expect(transport.calls).toHaveLength(2)
    })

    it("falha de transporte propaga", async () => {
        const transport = new FakeTransport().fail(new TransportError("timeout"))

        await expect(client(transport, "ins_test", 3).session.health()).rejects.toBeInstanceOf(TransportError)
        expect(transport.calls).toHaveLength(1)
    })

    it("corpo de erro não-JSON cai na mensagem padrão", async () => {
        const transport = new FakeTransport().pushRaw({ status: 503, headers: {}, body: "<html>down</html>" })

        const error = (await client(transport)
            .messages.text("5511", "oi")
            .catch((e: unknown) => e)) as ApiError

        expect(error.status).toBe(503)
        expect(error.errorCode).toBeNull()
        expect(error.message).toBe("Erro interno da API Whappy (503).")
        expect(error.name).toBe("ApiError")
    })
})

describe("FetchTransport", () => {
    it("devolve resposta crua em erro HTTP e normaliza headers", async () => {
        const seen: Array<[string, RequestInit | undefined]> = []
        const fakeFetch: typeof fetch = async (input, init) => {
            seen.push([String(input), init])

            return new Response('{"code":"VALIDATION_FAILED"}', {
                status: 422,
                headers: { "Content-Type": "application/json", "X-RateLimit-Remaining": "7" },
            })
        }

        const response = await new FetchTransport(fakeFetch).send({
            method: "POST",
            url: "https://api.whappy.dev/v1/messages/text",
            headers: { "X-Api-Key": "k" },
            body: '{"to":"5511"}',
            timeout: 1000,
        })

        expect(response.status).toBe(422)
        expect(response.headers["x-ratelimit-remaining"]).toBe("7")
        expect(response.body).toBe('{"code":"VALIDATION_FAILED"}')
        expect(seen[0]?.[0]).toBe("https://api.whappy.dev/v1/messages/text")
        expect(seen[0]?.[1]?.method).toBe("POST")
        expect(seen[0]?.[1]?.body).toBe('{"to":"5511"}')
        expect(seen[0]?.[1]?.redirect).toBe("manual")
        expect(seen[0]?.[1]?.signal).toBeInstanceOf(AbortSignal)
    })

    it("falha de rede vira TransportError com causa", async () => {
        const cause = new TypeError("fetch failed")
        const transport = new FetchTransport(async () => {
            throw cause
        })

        const error = await transport
            .send({ method: "GET", url: "https://api.whappy.dev/v1/ping", headers: {}, body: null, timeout: 1000 })
            .catch((e: unknown) => e)

        expect(error).toBeInstanceOf(TransportError)
        expect((error as TransportError).message).toContain("fetch failed")
        expect((error as TransportError).cause).toBe(cause)
    })
})
