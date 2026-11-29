import type { ApiRequest, Client } from "../http/client.js"
import { map } from "../models.js"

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
