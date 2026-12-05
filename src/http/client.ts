import { version } from "../../package.json"
import { ApiError, MissingInstanceError, WhappyError } from "../errors.js"
import type { HttpMethod, HttpResponse, Transport } from "./transport.js"

/** Versão do SDK (vem do package.json no build), enviada no User-Agent. */
export const VERSION: string = version

export const DEFAULT_BASE_URL = "https://api.whappy.dev/v1"

/** Configuração resolvida e imutável do cliente. */
export interface Config {
    readonly apiKey: string
    readonly instanceId: string | null
    readonly baseUrl: string
    /** Timeout total da requisição, em milissegundos. */
    readonly timeout: number
    /** Tentativas automáticas extras; `0` desliga. */
    readonly maxRetries: number
    readonly headers: Readonly<Record<string, string>>
}

/** Descrição pura de uma chamada, independente de transporte. */
export interface ApiRequest {
    method: HttpMethod
    /** Caminho relativo à base. Segmentos dinâmicos já devem vir codificados (`encodeURIComponent`). */
    path: string
    /** Query string; `undefined`/`null` são omitidos e booleanos viram `true`/`false`. */
    query?: Record<string, string | number | boolean | null | undefined>
    body?: Record<string, unknown>
    /** A rota exige o header `X-Instance-ID`. */
    requiresInstance?: boolean
}

/**
 * Cola entre {@link ApiRequest} (intenção) e {@link Transport} (execução).
 *
 * Monta URL e headers, serializa o corpo, aplica retry e traduz status HTTP
 * em erros. Política de retry (até `maxRetries` tentativas extras):
 *  - 429: sempre — o throttle rejeita antes de qualquer processamento.
 *  - 5xx: só em GET. Um POST /messages/* com 5xx pode já ter registrado a
 *    mensagem; reenviar arriscaria mandar duas vezes.
 */
export class Client {
    constructor(
        readonly config: Config,
        private readonly transport: Transport,
    ) {}

    /** Executa a chamada e devolve o corpo JSON de uma resposta 2xx. */
    async send(request: ApiRequest): Promise<Record<string, unknown>> {
        const instanceId = this.config.instanceId

        if (request.requiresInstance && (instanceId === null || instanceId === "")) {
            throw MissingInstanceError.forPath(request.path)
        }

        const headers: Record<string, string> = {
            "X-Api-Key": this.config.apiKey,
            Accept: "application/json",
            "User-Agent": `whappy-ts/${VERSION}`,
        }

        if (instanceId !== null && instanceId !== "") {
            headers["X-Instance-ID"] = instanceId
        }

        if (request.body !== undefined) {
            headers["Content-Type"] = "application/json"
        }

        const url = `${this.config.baseUrl.replace(/\/+$/, "")}/${request.path.replace(/^\/+/, "")}${queryString(request.query)}`
        const body = request.body !== undefined ? JSON.stringify(request.body) : null

        for (let attempt = 0; ; attempt++) {
            const response = await this.transport.send({
                method: request.method,
                url,
                headers: { ...headers, ...this.config.headers },
                body,
                timeout: this.config.timeout,
            })

            if (response.status >= 200 && response.status < 300) {
                return parseJson(response)
            }

            if (this.shouldRetry(request.method, response.status, attempt)) {
                await sleep(retryDelay(response, attempt))
                continue
            }

            throw ApiError.fromResponse(response)
        }
    }

    /**
     * `PUT` dos bytes numa URL assinada do storage (`urls.upload` de
     * `POST /files`). Sem `X-Api-Key` — a assinatura está na URL — e sem retry:
     * a URL vale 15 minutos e um erro aqui quase sempre é URL vencida.
     */
    async put(url: string, content: Uint8Array, contentType: string): Promise<void> {
        const response = await this.transport.send({
            method: "PUT",
            url,
            headers: { "Content-Type": contentType },
            body: content,
            timeout: this.config.timeout,
        })

        if (response.status < 200 || response.status >= 300) {
            throw new WhappyError(`Falha ao enviar o arquivo pro storage (HTTP ${response.status}).`)
        }
    }

    private shouldRetry(method: string, status: number, attempt: number): boolean {
        if (attempt >= this.config.maxRetries) {
            return false
        }

        return status === 429 || (status >= 500 && method === "GET")
    }
}

function queryString(query: ApiRequest["query"]): string {
    if (query === undefined) {
        return ""
    }

    const params = new URLSearchParams()

    for (const [name, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) {
            params.append(name, String(value))
        }
    }

    const encoded = params.toString()

    return encoded === "" ? "" : `?${encoded}`
}

function parseJson(response: HttpResponse): Record<string, unknown> {
    if (response.body.trim() === "") {
        return {}
    }

    let parsed: unknown

    try {
        parsed = JSON.parse(response.body)
    } catch {
        parsed = null
    }

    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new WhappyError(`Resposta da API não é um JSON válido: ${response.body.slice(0, 200)}`)
    }

    return parsed as Record<string, unknown>
}

/** Atraso antes da próxima tentativa, em ms: `Retry-After` ou backoff exponencial simples. */
function retryDelay(response: HttpResponse, attempt: number): number {
    const retryAfter = Number(response.headers["retry-after"])
    const seconds =
        response.headers["retry-after"] !== undefined && Number.isFinite(retryAfter)
            ? retryAfter
            : Math.min(0.5 * 2 ** attempt, 8)

    return Math.min(Math.max(seconds, 0), 60) * 1000
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
}
