import type { DisappearingDuration } from "../enums.js"
import {
    type BusinessProfile,
    type PrivacySettings,
    type Profile as ProfileResult,
    toBusinessProfile,
    toPrivacySettings,
    toProfile,
    toUpdatedPicture,
    type UpdatedPicture,
} from "../models.js"
import { body, Resource, segment } from "./resource.js"

/** Campos de `profile.update()`. Só os enviados mudam; `about: ""` limpa o recado. */
export interface ProfileUpdate {
    name?: string
    about?: string
}

type Audience = "all" | "contacts" | "none"

/** Campos de `profile.updatePrivacy()`. Só os enviados mudam. */
export interface PrivacyUpdate {
    /** Visto por último. */
    lastSeen?: Audience
    /** Quem vê que você está online. */
    online?: "all" | "match_last_seen"
    /** Foto do perfil. */
    profile?: Audience
    /** Recado. */
    status?: Audience
    /** Quem pode te adicionar em grupo. */
    groupAdd?: Audience
    /** Confirmação de leitura. */
    readReceipts?: "all" | "none"
    /** Chamadas de desconhecidos (`known` silencia). */
    callAdd?: "all" | "known"
}

/**
 * Perfil e privacidade do seu número, e perfil de contatos. Exige instância.
 * Ações ao vivo, sem fila. Escrever exige `profile:write`.
 */
export class Profile extends Resource {
    /** Perfil do seu número. `GET /profile` */
    async get(): Promise<ProfileResult> {
        return toProfile(await this.data({ method: "GET", path: "/profile", requiresInstance: true }, "profile"))
    }

    /** Muda nome e/ou recado. `PATCH /profile` */
    update(fields: ProfileUpdate): Promise<void> {
        return this.call({
            method: "PATCH",
            path: "/profile",
            body: body({ name: fields.name, about: fields.about }),
            requiresInstance: true,
        })
    }

    /** Troca a foto: base64 de JPEG/PNG entre 192 e 640 px de lado. `PUT /profile/photo` */
    async photo(photo: string): Promise<UpdatedPicture> {
        return toUpdatedPicture(
            await this.data(
                { method: "PUT", path: "/profile/photo", body: { photo }, requiresInstance: true },
                "picture",
            ),
        )
    }

    /** Quem vê o quê no seu número. `GET /profile/privacy` */
    async privacy(): Promise<PrivacySettings> {
        return toPrivacySettings(
            await this.data({ method: "GET", path: "/profile/privacy", requiresInstance: true }, "privacy"),
        )
    }

    /** Muda uma ou mais configurações e devolve todas depois da mudança. `PATCH /profile/privacy` */
    async updatePrivacy(fields: PrivacyUpdate): Promise<PrivacySettings> {
        const data = await this.data(
            {
                method: "PATCH",
                path: "/profile/privacy",
                body: body({
                    last_seen: fields.lastSeen,
                    online: fields.online,
                    profile: fields.profile,
                    status: fields.status,
                    group_add: fields.groupAdd,
                    read_receipts: fields.readReceipts,
                    call_add: fields.callAdd,
                }),
                requiresInstance: true,
            },
            "privacy",
        )

        return toPrivacySettings(data)
    }

    /**
     * Tempo com que conversas **novas** já começam temporárias. Devolve a
     * duração aplicada. `PUT /profile/disappearing`
     */
    async disappearing(duration: DisappearingDuration): Promise<string> {
        const data = await this.data({
            method: "PUT",
            path: "/profile/disappearing",
            body: { duration },
            requiresInstance: true,
        })

        return typeof data.duration === "string" ? data.duration : duration
    }

    /** Perfil de um contato. `GET /contacts/{wid}/profile` */
    async contact(wid: string): Promise<ProfileResult> {
        return toProfile(
            await this.data(
                { method: "GET", path: `/contacts/${segment(wid)}/profile`, requiresInstance: true },
                "profile",
            ),
        )
    }

    /** Perfil comercial de um contato (endereço, e-mail, categorias, horários). `GET /contacts/{wid}/business` */
    async business(wid: string): Promise<BusinessProfile> {
        return toBusinessProfile(
            await this.data(
                { method: "GET", path: `/contacts/${segment(wid)}/business`, requiresInstance: true },
                "business",
            ),
        )
    }
}
