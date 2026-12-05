import type { WebhookType } from "../enums.js"
import {
    type Delivery,
    type DeliveryEvent,
    map,
    type Page,
    toDelivery,
    toDeliveryEvent,
    toWebhook,
    type Webhook,
} from "../models.js"
import { defined, Resource, segment } from "./resource.js"

/** Campos de `webhooks.create()`. */
export interface WebhookCreate {
    name: string
    /** URL pública (https). Endereços internos são recusados. */
    url: string
    /** Topics do catálogo (`EventTopic`); `*` no fim é curinga e `*` sozinho assina tudo. */
    events: string[]
    /** Padrão `true`. */
    enabled?: boolean
    /** Padrão `global`. */
    type?: WebhookType
    /** Obrigatório quando `type` é `scoped`. */
    instances?: string[]
}

/** Campos de `webhooks.update()`. Só os enviados mudam; `{ enabled: false }` pausa. */
export type WebhookUpdate = Partial<WebhookCreate>

export interface PageParams {
    page?: number
    /** Itens por página (máximo 100). */
    limit?: number
}

/**
 * `/webhooks` — gerenciar os webhooks da organização pela API Key. NÃO exige
 * instância (webhook é da organização). Ler exige `webhooks:read`; escrever,
 * `webhooks:write`.
 *
 * Para receber e verificar as entregas no seu servidor, use {@link WebhookHandler}.
 *
 * ```ts
 * const webhook = await whappy.webhooks.create({
 *     name: "CRM",
 *     url: "https://crm.exemplo.com/whappy",
 *     events: ["contact:new/*", "whappy:message/*"],
 * })
 * webhook.secret // "whsec_…" → guarde no servidor
 * ```
 */
export class Webhooks extends Resource {
    /** Webhooks da organização, paginados. `GET /webhooks` */
    list(params: PageParams = {}): Promise<Page<Webhook>> {
        return this.paginate(
            { method: "GET", path: "/webhooks", query: { page: params.page, limit: params.limit } },
            toWebhook,
        )
    }

    /** Cadastra um webhook. A resposta traz o `secret`. `POST /webhooks` */
    async create(fields: WebhookCreate): Promise<Webhook> {
        return toWebhook(await this.data({ method: "POST", path: "/webhooks", body: webhookBody(fields) }))
    }

    /** Um webhook. `GET /webhooks/{id}` */
    async get(id: string): Promise<Webhook> {
        return toWebhook(await this.data({ method: "GET", path: `/webhooks/${segment(id)}` }))
    }

    /** Edita só os campos enviados. `PATCH /webhooks/{id}` */
    async update(id: string, fields: WebhookUpdate): Promise<Webhook> {
        return toWebhook(
            await this.data({ method: "PATCH", path: `/webhooks/${segment(id)}`, body: webhookBody(fields) }),
        )
    }

    /** Apaga o webhook. `DELETE /webhooks/{id}` */
    delete(id: string): Promise<void> {
        return this.call({ method: "DELETE", path: `/webhooks/${segment(id)}` })
    }

    /** Tentativas de entrega, com o status que seu servidor respondeu. `GET /webhooks/{id}/deliveries` */
    deliveries(id: string, params: PageParams = {}): Promise<Page<Delivery>> {
        return this.paginate(
            {
                method: "GET",
                path: `/webhooks/${segment(id)}/deliveries`,
                query: { page: params.page, limit: params.limit },
            },
            toDelivery,
        )
    }

    /**
     * Enfileira de novo a entrega dos eventos (os `event.id` das entregas) como
     * entrega manual. Devolve os eventos reenfileirados. `POST /webhooks/{id}/resend`
     */
    async resend(id: string, events: string[]): Promise<DeliveryEvent[]> {
        const body = await this.client.send({
            method: "POST",
            path: `/webhooks/${segment(id)}/resend`,
            body: { events },
        })

        return (Array.isArray(body.data) ? body.data : []).map((entry) => toDeliveryEvent(map(entry)))
    }

    /** Gera um `secret` novo; o antigo para de valer na hora. `POST /webhooks/{id}/secret` */
    async rotateSecret(id: string): Promise<Webhook> {
        return toWebhook(await this.data({ method: "POST", path: `/webhooks/${segment(id)}/secret` }))
    }
}

function webhookBody(fields: WebhookUpdate): Record<string, unknown> {
    return defined({
        name: fields.name,
        url: fields.url,
        events: fields.events,
        enabled: fields.enabled,
        type: fields.type,
        instances: fields.instances,
    })
}
