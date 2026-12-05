import { describe, expect, it } from "vitest"
import {
    ApiError,
    AuthenticationError,
    ConflictError,
    GoneError,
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
        [409, ConflictError],
        [410, GoneError],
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

    it("403 MISSING_SCOPE continua PermissionError e é identificável", () => {
        const scope = ApiError.fromResponse(json(403, { code: "MISSING_SCOPE", message: "Missing scope." }))
        const admin = ApiError.fromResponse(json(403, { code: "GROUP_NOT_ADMIN", message: "Not admin." }))

        expect(scope).toBeInstanceOf(PermissionError)
        expect((scope as PermissionError).isMissingScope).toBe(true)
        expect(admin).toBeInstanceOf(PermissionError)
        expect((admin as PermissionError).isMissingScope).toBe(false)
    })

    it("409 e 410 continuam sendo ApiError", () => {
        const conflict = ApiError.fromResponse(json(409, { code: "INSTANCE_NOT_CONNECTED", message: "Offline." }))
        const gone = ApiError.fromResponse(json(410, { code: "MEDIA_EXPIRED", message: "Expired." }))

        expect(conflict).toBeInstanceOf(ApiError)
        expect(conflict.errorCode).toBe("INSTANCE_NOT_CONNECTED")
        expect(gone).toBeInstanceOf(ApiError)
        expect(gone.errorCode).toBe("MEDIA_EXPIRED")
    })
})
