import { type MediaFile, toMediaFile } from "../models.js"
import { Resource } from "./resource.js"

/** Campos do arquivo exatamente como vieram no evento do webhook. */
export interface MediaDownload {
    /** Ex.: `image/jpeg`. */
    mime: string
    /** Ex.: `jpg`. */
    extension: string
    /** Hash do arquivo, em base64. */
    sha256: string
    /** Hash do arquivo criptografado, em base64. */
    sha256Enc: string
    /** Caminho do arquivo nos servidores do WhatsApp. */
    directPath: string
    /** Chave de criptografia da mídia, em base64. */
    mediaKey: string
}

/** `/media` — mídia de mensagens recebidas. Exige instância. */
export class Media extends Resource {
    /**
     * Baixa do WhatsApp a mídia de uma mensagem recebida, salva no storage da
     * Whappy e devolve o arquivo com a URL. Ao vivo, sem fila. `POST /media/download`
     */
    async download(file: MediaDownload): Promise<MediaFile> {
        const data = await this.data(
            {
                method: "POST",
                path: "/media/download",
                body: {
                    mime: file.mime,
                    extension: file.extension,
                    sha256: file.sha256,
                    sha256_enc: file.sha256Enc,
                    direct_path: file.directPath,
                    media_key: file.mediaKey,
                },
                requiresInstance: true,
            },
            "file",
        )

        return toMediaFile(data)
    }
}
