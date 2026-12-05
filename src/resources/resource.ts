import type { ApiRequest, Client } from "../http/client.js"
import { map, type Page, toPage } from "../models.js"

/**
 * Base dos grupos de rotas: executa a chamada e devolve `data` (ou uma chave
 * dentro dele), pronto para hidratar.
 */
export abstract class Resource {
    constructor(protected readonly client: Client) {}

    protected async data(request: ApiRequest, key?: string): Promise<Record<string, unknown>> {
        const data = map((await this.client.send(request)).data)

        return key === undefined ? data : map(data[key])
    }

    /** `data[key]` quando é uma lista (ex.: `{data: {groups: […]}}`). */
    protected async items(request: ApiRequest, key: string): Promise<unknown[]> {
        const value = (await this.data(request))[key]

        return Array.isArray(value) ? value : []
    }

    /** Executa uma listagem paginada (`{data: […], meta, links}`). */
    protected async paginate<T>(request: ApiRequest, item: (data: Record<string, unknown>) => T): Promise<Page<T>> {
        return toPage(await this.client.send(request), item)
    }

    /** Executa a chamada descartando o corpo (rotas que devolvem só `{code}`). */
    protected async call(request: ApiRequest): Promise<void> {
        await this.client.send(request)
    }
}

/** Remove campos `undefined`/`null` e listas vazias (opcionais não enviados). */
export function body(fields: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(
        Object.entries(fields).filter(
            ([, value]) => value !== undefined && value !== null && !(Array.isArray(value) && value.length === 0),
        ),
    )
}

/** Codifica um segmento dinâmico de rota (`wid`, `id`, `code`): o `@` vira `%40`. */
export function segment(value: string): string {
    return encodeURIComponent(value)
}

/** Remove só os campos `undefined` (mantém `null` e listas vazias, que limpam valores). */
export function defined(fields: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
}
