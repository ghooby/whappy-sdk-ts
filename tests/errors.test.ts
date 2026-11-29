import { describe, expect, it } from "vitest"
import {
    ApiError,
    AuthenticationError,
    NotFoundError,
    PermissionError,
    RateLimitError,
    ValidationError,
    WhappyError,
} from "../src/index.js"
import { json } from "./support.js"

describe("ApiError.fromResponse", () => {
    it.each([
        [400, ValidationError],
        [401, AuthenticationError],
        [403, PermissionError],
        [404, NotFoundError],
        [409, ApiError],
        [422, ValidationError],
        [429, RateLimitError],
        [500, ApiError],
    ])("status %i vira %o", (status, klass) => {
        const error = ApiError.fromResponse(json(status, { code: "SOME_CODE", message: "msg" }))

        expect(error.constructor).toBe(klass)
        expect(error).toBeInstanceOf(WhappyError)
        expect(error).toBeInstanceOf(Error)
        expect(error.status).toBe(status)
        expect(error.errorCode).toBe("SOME_CODE")
        expect(error.message).toBe("msg")
        expect(error.name).toBe(klass.name)
        expect(error.response?.status).toBe(status)
    })

    it("normaliza erros de validação", () => {
        const error = ApiError.fromResponse(
            json(422, { code: "VALIDATION_FAILED", errors: { to: ["The to field is required."], text: "single" } }),
        ) as ValidationError

        expect(error.errorsFor("to")).toStrictEqual(["The to field is required."])
        expect(error.errorsFor("text")).toStrictEqual(["single"])
        expect(error.errorsFor("nope")).toStrictEqual([])
        expect(error.message).toBe("A API Whappy respondeu com erro 422.")
    })
})
