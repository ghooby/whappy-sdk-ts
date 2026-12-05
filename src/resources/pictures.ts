import { type Picture, toPicture } from "../models.js"
import { Resource, segment } from "./resource.js"

export interface PictureOptions {
    /** Traz a miniatura, bem menor. Boa para listagens. */
    preview?: boolean
    /** Obrigatório quando o WID é de uma comunidade. */
    community?: boolean
}

/** `/pictures` — foto de perfil de contato, grupo ou comunidade. Exige instância. */
export class Pictures extends Resource {
    /**
     * URL da foto (CDN do WhatsApp, assinada e de validade curta: para guardar,
     * baixe o arquivo). `GET /pictures/{wid}`
     */
    async get(wid: string, options: PictureOptions = {}): Promise<Picture> {
        const data = await this.data(
            {
                method: "GET",
                path: `/pictures/${segment(wid)}`,
                query: { preview: options.preview, community: options.community },
                requiresInstance: true,
            },
            "picture",
        )

        return toPicture(data)
    }
}
