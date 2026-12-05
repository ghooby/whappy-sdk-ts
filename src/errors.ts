import type { HttpResponse } from "./http/transport.js"

/** Raiz de todo erro lançado pelo SDK. Capture esta para pegar tudo. */
export class WhappyError extends Error {
    constructor(message: string, options?: ErrorOptions) {
        super(message, options)
        this.name = new.target.name
    }
}

/** Falha de rede/conexão: nenhuma resposta HTTP chegou (DNS, timeout, TLS…). */
export class TransportError extends WhappyError {}

/**
 * A rota exige `X-Instance-ID` e o cliente não tem instância configurada.
 *
 * Lançado antes de qualquer requisição — use `whappy.withInstance("ins_…")` ou
 * `new Whappy(key, { instanceId })`.
 */
export class MissingInstanceError extends WhappyError {
    static forPath(path: string): MissingInstanceError {
        return new MissingInstanceError(
            `A rota ${path} exige uma instância (header X-Instance-ID). Use whappy.withInstance("ins_…").`,
        )
    }
}

/** Webhook recebido não passou na verificação (assinatura, timestamp ou corpo). */
export class SignatureVerificationError extends WhappyError {}

/**
 * Erro devolvido pela API com corpo HTTP (status >= 400).
 *
 * O corpo de erro do Whappy é `{code, message, errors?}`: `code` é um AppCode
 * estável (ex.: `INSTANCE_NOT_FOUND`) e fica em `errorCode`. Subclasses
 * especializam por status (400/422, 401, 403, 404, 409, 410, 429).
 */
export class ApiError extends WhappyError {
    constructor(
        message: string,
        readonly status: number,
        readonly errorCode: string | null = null,
        readonly response: HttpResponse | null = null,
    ) {
        super(message)
    }

    /** Constrói a subclasse certa a partir da resposta de erro. */
    static fromResponse(response: HttpResponse): ApiError {
        const json = safeJson(response.body)
        const message = typeof json.message === "string" ? json.message : defaultMessage(response.status)
        const code = typeof json.code === "string" ? json.code : null

        switch (response.status) {
            case 400:
            case 422:
                return new ValidationError(message, response.status, code, response)
            case 401:
                return new AuthenticationError(message, response.status, code, response)
            case 403:
                return new PermissionError(message, response.status, code, response)
            case 404:
                return new NotFoundError(message, response.status, code, response)
            case 409:
                return new ConflictError(message, response.status, code, response)
            case 410:
                return new GoneError(message, response.status, code, response)
            case 429:
                return new RateLimitError(message, response.status, code, response)
            default:
                return new ApiError(message, response.status, code, response)
        }
    }
}

/** 401 — API Key inválida ou ausente (`INVALID_TOKEN`). */
export class AuthenticationError extends ApiError {}

/**
 * 403 — a API Key não tem o scope necessário (`MISSING_SCOPE`) ou o WhatsApp
 * recusou a ação (`GROUP_NOT_ADMIN`, `GROUP_NOT_MEMBER`,
 * `GROUP_INVITE_UNAUTHORIZED`, `HIDDEN_PROFILE_PICTURE`…). Separe por `errorCode`.
 */
export class PermissionError extends ApiError {
    /** `true` quando o 403 é falta de scope na API Key (`MISSING_SCOPE`). */
    get isMissingScope(): boolean {
        return this.errorCode === "MISSING_SCOPE"
    }
}

/**
 * 404 — nas rotas de instância, `X-Instance-ID` ausente, inválido ou de outra
 * conta (`INSTANCE_NOT_FOUND`); ou o recurso pedido não existe
 * (`GROUP_NOT_FOUND`, `CONTACT_NOT_FOUND`, `PROFILE_NOT_FOUND`,
 * `NO_PROFILE_PICTURE`, `GROUP_INVITE_INVALID`, webhook de outra organização…).
 */
export class NotFoundError extends ApiError {}

/**
 * 409 — o estado atual não permite a ação: conexão offline
 * (`INSTANCE_NOT_CONNECTED`) ou mídia de status ainda processando
 * (`STATUS_MEDIA_NOT_READY`, tente de novo em alguns segundos).
 */
export class ConflictError extends ApiError {}

/** 410 — o recurso existiu mas não vale mais (`GROUP_INVITE_REVOKED`, `MEDIA_EXPIRED`). */
export class GoneError extends ApiError {}

/**
 * 422 (ou 400) — corpo/parâmetros inválidos (`VALIDATION_FAILED`).
 *
 * Expõe o mapa `errors` (campo => lista de mensagens) do formato Laravel.
 */
export class ValidationError extends ApiError {
    readonly errors: Record<string, string[]>

    constructor(
        message: string,
        status: number,
        errorCode: string | null = null,
        response: HttpResponse | null = null,
    ) {
        super(message, status, errorCode, response)

        const raw = response ? safeJson(response.body).errors : undefined
        const errors: Record<string, string[]> = {}

        if (raw !== null && typeof raw === "object" && !Array.isArray(raw)) {
            for (const [field, messages] of Object.entries(raw)) {
                errors[field] = (Array.isArray(messages) ? messages : [messages]).map(String)
            }
        }

        this.errors = errors
    }

    /** Mensagens de erro de um campo específico. */
    errorsFor(field: string): string[] {
        return this.errors[field] ?? []
    }
}

/**
 * 429 — limite de requisições da chave estourado (120/min por API Key).
 *
 * Traz `retryAfter` (segundos) e o teto atual quando presentes nos headers.
 */
export class RateLimitError extends ApiError {
    readonly retryAfter: number | null
    readonly limit: number | null
    readonly remaining: number | null

    constructor(
        message: string,
        status: number,
        errorCode: string | null = null,
        response: HttpResponse | null = null,
    ) {
        super(message, status, errorCode, response)

        this.retryAfter = intHeader(response, "retry-after")
        this.limit = intHeader(response, "x-ratelimit-limit")
        this.remaining = intHeader(response, "x-ratelimit-remaining")
    }
}

function defaultMessage(status: number): string {
    return status >= 500 ? `Erro interno da API Whappy (${status}).` : `A API Whappy respondeu com erro ${status}.`
}

function intHeader(response: HttpResponse | null, name: string): number | null {
    const value = response?.headers[name]

    if (value === undefined || value.trim() === "") {
        return null
    }

    const parsed = Number(value)

    return Number.isFinite(parsed) ? Math.trunc(parsed) : null
}

function safeJson(body: string): Record<string, unknown> {
    try {
        const parsed: unknown = JSON.parse(body)

        return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : {}
    } catch {
        return {}
    }
}
