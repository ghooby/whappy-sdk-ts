import { Resource, segment } from "./resource.js"

/**
 * `/blocklist` — contatos bloqueados do seu número. Exige instância. Cada
 * método devolve a lista de WIDs bloqueados depois da ação. Bloquear e
 * desbloquear exigem `profile:write`.
 */
export class Blocklist extends Resource {
    /** WIDs bloqueados. `GET /blocklist` */
    async list(): Promise<string[]> {
        return (await this.items({ method: "GET", path: "/blocklist", requiresInstance: true }, "blocked")).map(String)
    }

    /** Bloqueia um contato. `PUT /blocklist/{wid}` */
    async block(wid: string): Promise<string[]> {
        return (
            await this.items({ method: "PUT", path: `/blocklist/${segment(wid)}`, requiresInstance: true }, "blocked")
        ).map(String)
    }

    /** Desbloqueia um contato. `DELETE /blocklist/{wid}` */
    async unblock(wid: string): Promise<string[]> {
        return (
            await this.items(
                { method: "DELETE", path: `/blocklist/${segment(wid)}`, requiresInstance: true },
                "blocked",
            )
        ).map(String)
    }
}
