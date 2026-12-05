import type { DisappearingDuration, GroupPolicy, GroupSetting, ParticipantAction, RequestAction } from "../enums.js"
import {
    type Group,
    type GroupParticipant,
    type GroupRequest,
    map,
    toGroup,
    toGroupParticipant,
    toGroupRequest,
    toUpdatedPicture,
    type UpdatedPicture,
} from "../models.js"
import { body, Resource, segment } from "./resource.js"

export interface GroupListOptions {
    /** Inclui os participantes de cada grupo. Padrão `false`. */
    participants?: boolean
}

/** Campos de `groups.update()`. Só os enviados mudam. */
export interface GroupUpdate {
    name?: string
    topic?: string
    description?: string
}

/**
 * `/groups/*` — criar, consultar e administrar grupos. Exige instância.
 * Ações ao vivo. Escrever (`POST`/`PATCH`/`PUT`/`DELETE`) exige `groups:write`.
 * `wid` é o do grupo (`…@g.us`).
 *
 * ```ts
 * const group = await whappy.groups.create("Equipe", ["5511999999999"])
 * await whappy.groups.participants(group.wid, ParticipantAction.Promote, ["5511999999999"])
 * ```
 */
export class Groups extends Resource {
    /** Grupos em que a conexão participa (vai ao WhatsApp a cada chamada). `GET /groups` */
    async list(options: GroupListOptions = {}): Promise<Group[]> {
        const groups = await this.items(
            { method: "GET", path: "/groups", query: { participants: options.participants }, requiresInstance: true },
            "groups",
        )

        return groups.map((entry) => toGroup(map(entry)))
    }

    /** Cria um grupo com a conexão como dona (1 a 50 participantes). `POST /groups` */
    async create(name: string, participants: string[]): Promise<Group> {
        return toGroup(
            await this.data(
                { method: "POST", path: "/groups", body: { name, participants }, requiresInstance: true },
                "group",
            ),
        )
    }

    /** Um grupo. `GET /groups/{wid}` */
    async get(wid: string, options: GroupListOptions = {}): Promise<Group> {
        const data = await this.data(
            {
                method: "GET",
                path: `/groups/${segment(wid)}`,
                query: { participants: options.participants },
                requiresInstance: true,
            },
            "group",
        )

        return toGroup(data)
    }

    /** Edita nome, tópico e/ou descrição. `PATCH /groups/{wid}` */
    async update(wid: string, fields: GroupUpdate): Promise<Group> {
        const data = await this.data(
            {
                method: "PATCH",
                path: `/groups/${segment(wid)}`,
                body: body({ name: fields.name, topic: fields.topic, description: fields.description }),
                requiresInstance: true,
            },
            "group",
        )

        return toGroup(data)
    }

    /** Troca a foto (base64). `PUT /groups/{wid}/photo` */
    async photo(wid: string, photo: string): Promise<UpdatedPicture> {
        const data = await this.data(
            { method: "PUT", path: `/groups/${segment(wid)}/photo`, body: { photo }, requiresInstance: true },
            "picture",
        )

        return toUpdatedPicture(data)
    }

    /** Remove a foto. `DELETE /groups/{wid}/photo` */
    removePhoto(wid: string): Promise<void> {
        return this.call({ method: "DELETE", path: `/groups/${segment(wid)}/photo`, requiresInstance: true })
    }

    /** Define quem pode (`anyone` ou `admins`) numa configuração. `PATCH /groups/{wid}/settings` */
    setting(wid: string, setting: GroupSetting, policy: GroupPolicy): Promise<void> {
        return this.call({
            method: "PATCH",
            path: `/groups/${segment(wid)}/settings`,
            body: { setting, policy },
            requiresInstance: true,
        })
    }

    /** Mensagens temporárias do grupo. `PATCH /groups/{wid}/ephemeral` */
    ephemeral(wid: string, duration: DisappearingDuration): Promise<void> {
        return this.call({
            method: "PATCH",
            path: `/groups/${segment(wid)}/ephemeral`,
            body: { duration },
            requiresInstance: true,
        })
    }

    /** Adiciona, remove, promove ou rebaixa participantes. `POST /groups/{wid}/participants` */
    async participants(wid: string, action: ParticipantAction, participants: string[]): Promise<GroupParticipant[]> {
        const result = await this.items(
            {
                method: "POST",
                path: `/groups/${segment(wid)}/participants`,
                body: { action, participants },
                requiresInstance: true,
            },
            "participants",
        )

        return result.map((entry) => toGroupParticipant(map(entry)))
    }

    /** Pedidos de entrada pendentes. `GET /groups/{wid}/requests` */
    async requests(wid: string): Promise<GroupRequest[]> {
        const result = await this.items(
            { method: "GET", path: `/groups/${segment(wid)}/requests`, requiresInstance: true },
            "requests",
        )

        return result.map((entry) => toGroupRequest(map(entry)))
    }

    /** Aprova ou rejeita pedidos de entrada. `POST /groups/{wid}/requests` */
    resolveRequests(wid: string, action: RequestAction, participants: string[]): Promise<void> {
        return this.call({
            method: "POST",
            path: `/groups/${segment(wid)}/requests`,
            body: { action, participants },
            requiresInstance: true,
        })
    }

    /** Link de convite; `refresh: true` revoga o atual e gera outro. `GET /groups/{wid}/invite` */
    async invite(wid: string, options: { refresh?: boolean } = {}): Promise<string> {
        const data = await this.data({
            method: "GET",
            path: `/groups/${segment(wid)}/invite`,
            query: { refresh: options.refresh },
            requiresInstance: true,
        })

        return typeof data.link === "string" ? data.link : ""
    }

    /** A conexão sai do grupo. `DELETE /groups/{wid}/membership` */
    async leave(wid: string): Promise<Group> {
        return toGroup(
            await this.data(
                { method: "DELETE", path: `/groups/${segment(wid)}/membership`, requiresInstance: true },
                "group",
            ),
        )
    }

    /** Grupo de um código de convite, sem entrar. `GET /groups/invites/{code}` */
    async inviteInfo(code: string): Promise<Group> {
        return toGroup(
            await this.data(
                { method: "GET", path: `/groups/invites/${segment(code)}`, requiresInstance: true },
                "group",
            ),
        )
    }

    /** Entra no grupo pelo código de convite. `POST /groups/invites/{code}` */
    async join(code: string): Promise<Group> {
        return toGroup(
            await this.data(
                { method: "POST", path: `/groups/invites/${segment(code)}`, requiresInstance: true },
                "group",
            ),
        )
    }
}
