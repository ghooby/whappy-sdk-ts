import {
    type CommunityLink,
    type CommunityUnlink,
    type Group,
    map,
    type Person,
    strings,
    toGroup,
    toPerson,
} from "../models.js"
import { Resource, segment } from "./resource.js"

/**
 * `/communities/*` — comunidades (um {@link Group} com `type` = `community`).
 * Exige instância. Para ler a comunidade, use `groups.get(wid)`.
 */
export class Communities extends Resource {
    /** Cria uma comunidade. Exige `groups:write`. `POST /communities` */
    async create(name: string): Promise<Group> {
        return toGroup(
            await this.data(
                { method: "POST", path: "/communities", body: { name }, requiresInstance: true },
                "community",
            ),
        )
    }

    /** Vincula grupos à comunidade. `POST /communities/{wid}/groups` */
    async link(wid: string, groups: string[]): Promise<CommunityLink> {
        const data = await this.data({
            method: "POST",
            path: `/communities/${segment(wid)}/groups`,
            body: { groups },
            requiresInstance: true,
        })

        return { linked: strings(data.linked), failed: strings(data.failed) }
    }

    /** Desvincula grupos da comunidade. `DELETE /communities/{wid}/groups` */
    async unlink(wid: string, groups: string[]): Promise<CommunityUnlink> {
        const data = await this.data({
            method: "DELETE",
            path: `/communities/${segment(wid)}/groups`,
            body: { groups },
            requiresInstance: true,
        })

        return { unlinked: strings(data.unlinked), failed: strings(data.failed) }
    }

    /** Quem está nos grupos da comunidade. `GET /communities/{wid}/participants` */
    async participants(wid: string): Promise<Person[]> {
        const result = await this.items(
            { method: "GET", path: `/communities/${segment(wid)}/participants`, requiresInstance: true },
            "participants",
        )

        return result.map((entry) => toPerson(map(entry)))
    }
}
