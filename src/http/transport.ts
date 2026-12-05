import { TransportError } from "../errors.js"

/** Métodos HTTP usados pela API pública. */
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

/** Requisição já totalmente resolvida (URL absoluta, auth, corpo serializado). */
export interface HttpRequest {
    method: HttpMethod
    url: string
    headers: Record<string, string>
    /** JSON serializado; bytes só no `PUT` do upload (`files.upload`). */
    body: string | Uint8Array | null
    /** Timeout total, em milissegundos. */
    timeout: number
}

/** Resposta HTTP crua. Headers com o nome em minúsculas. */
export interface HttpResponse {
    status: number
    headers: Record<string, string>
    body: string
}

/**
 * A ÚNICA fronteira acoplada ao cliente HTTP concreto.
 *
 * Status 4xx/5xx NÃO viram erro aqui — só falha de rede (lance
 * {@link TransportError}). Implemente para trocar o `fetch` ou testar sem rede.
 */
export interface Transport {
    send(request: HttpRequest): Promise<HttpResponse>
}

/** Implementação padrão sobre o `fetch` global (Node 20+, Bun, Deno, edge). */
export class FetchTransport implements Transport {
    private readonly fetch: typeof globalThis.fetch

    constructor(fetchImpl?: typeof globalThis.fetch) {
        const resolved = fetchImpl ?? globalThis.fetch

        if (typeof resolved !== "function") {
            throw new TransportError("fetch não está disponível neste ambiente; passe um Transport próprio.")
        }

        this.fetch = resolved
    }

    async send(request: HttpRequest): Promise<HttpResponse> {
        let response: Response

        try {
            response = await this.fetch(request.url, {
                method: request.method,
                headers: request.headers,
                body: request.body as BodyInit | null,
                redirect: "manual",
                signal: AbortSignal.timeout(request.timeout),
            })
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error)

            throw new TransportError(`Falha de comunicação com a API Whappy: ${reason}`, { cause: error })
        }

        const headers: Record<string, string> = {}

        response.headers.forEach((value, name) => {
            headers[name.toLowerCase()] = value
        })

        return { status: response.status, headers, body: await response.text() }
    }
}
