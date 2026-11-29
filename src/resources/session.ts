import { type Health, type Ping, toHealth, toPing } from "../models.js"
import { Resource } from "./resource.js"

/**
 * Ações ao vivo sobre a sessão da instância (`/connect`, `/disconnect`,
 * `/unpair`, `/health`, `/ping`). Todas exigem instância (`X-Instance-ID`).
 */
export class Session extends Resource {
    /** Conecta a instância (já pareada). Confirme com `health()`. `POST /connect` */
    connect(): Promise<void> {
        return this.call({ method: "POST", path: "/connect", requiresInstance: true })
    }

    /** Desconecta a instância, mantendo o pareamento. `DELETE /disconnect` */
    disconnect(): Promise<void> {
        return this.call({ method: "DELETE", path: "/disconnect", requiresInstance: true })
    }

    /** Desloga o WhatsApp da instância (desfaz o pareamento). `DELETE /unpair` */
    unpair(): Promise<void> {
        return this.call({ method: "DELETE", path: "/unpair", requiresInstance: true })
    }

    /** Saúde consolidada da instância. `GET /health` */
    async health(): Promise<Health> {
        return toHealth(await this.data({ method: "GET", path: "/health", requiresInstance: true }, "health"))
    }

    /** Checagem rápida de conexão. `GET /ping` */
    async ping(): Promise<Ping> {
        return toPing(await this.data({ method: "GET", path: "/ping", requiresInstance: true }, "ping"))
    }
}
