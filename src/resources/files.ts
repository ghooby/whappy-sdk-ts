import type { UploadType } from "../enums.js"
import { type Page, type StoredFile, toStoredFile } from "../models.js"
import { Resource, segment } from "./resource.js"
import type { PageParams } from "./webhooks.js"

/** Campos de `files.create()` — o arquivo que você vai subir. */
export interface FileCreate {
    name: string
    type: UploadType
    /** Precisa combinar com `type`. Ex.: `image/jpeg`. */
    mime: string
    /** Ex.: `jpg`. */
    extension: string
    /** SHA-256 do conteúdo, em hexadecimal. */
    hash: string
    /** Tamanho em bytes. */
    size: number
}

/** `files.create()`: o arquivo reservado e a URL assinada pro `PUT` dos bytes (vale 15 minutos). */
export interface FileReservation {
    file: StoredFile
    uploadUrl: string
}

/** Campos de `files.upload()`. `extension` sai do nome quando omitida. */
export interface FileUpload {
    content: Uint8Array | ArrayBuffer | Blob
    name: string
    type: UploadType
    mime: string
    extension?: string
    /** Preset do `/process` (ex.: `chat-sticker`, `chat-voice`). Padrão `original`. */
    preset?: string
}

/**
 * `/files` — storage da organização. Suba uma vez e envie o `id` como
 * `file_id` no lugar da URL nos envios. NÃO exige instância. Ler é livre; o resto exige
 * `messages:write`.
 *
 * ```ts
 * const file = await whappy.files.upload({
 *     content: await readFile("catalogo.jpg"),
 *     name: "catalogo.jpg",
 *     type: UploadType.Image,
 *     mime: "image/jpeg",
 * })
 * await whappy.messages.image("5514996123456", file.id)
 * ```
 */
export class Files extends Resource {
    /** Arquivos da organização, paginados, sem miniaturas. `GET /files` */
    list(params: PageParams = {}): Promise<Page<StoredFile>> {
        return this.paginate(
            { method: "GET", path: "/files", query: { page: params.page, limit: params.limit } },
            toStoredFile,
        )
    }

    /** Um arquivo, com status, miniatura e variantes. `GET /files/{id}` */
    async get(id: string): Promise<StoredFile> {
        return toStoredFile(await this.data({ method: "GET", path: `/files/${segment(id)}` }))
    }

    /** Passo 1: reserva o arquivo e devolve a URL do `PUT`. `POST /files` */
    async create(fields: FileCreate): Promise<FileReservation> {
        const body = await this.client.send({
            method: "POST",
            path: "/files",
            body: {
                name: fields.name,
                type: fields.type,
                mime: fields.mime,
                extension: fields.extension,
                hash: fields.hash,
                size: fields.size,
            },
        })
        const urls = (body.urls ?? {}) as Record<string, unknown>

        return {
            file: toStoredFile((body.data ?? {}) as Record<string, unknown>),
            uploadUrl: typeof urls.upload === "string" ? urls.upload : "",
        }
    }

    /**
     * Passo 3: mede, gera a miniatura e, com `preset`, a variante. Volta com
     * status `processing` (acompanhe por `get`) ou `ready`. `POST /files/{id}/process`
     */
    async process(id: string, preset?: string): Promise<StoredFile> {
        const path = `/files/${segment(id)}/process`

        return toStoredFile(
            await this.data(
                preset === undefined ? { method: "POST", path } : { method: "POST", path, body: { preset } },
            ),
        )
    }

    /** Tira a validade (`expiresAt` vira `null`). `POST /files/{id}/keep` */
    async keep(id: string): Promise<StoredFile> {
        return toStoredFile(await this.data({ method: "POST", path: `/files/${segment(id)}/keep` }))
    }

    /** Apaga o arquivo, a miniatura e as variantes. `DELETE /files/{id}` */
    delete(id: string): Promise<void> {
        return this.call({ method: "DELETE", path: `/files/${segment(id)}` })
    }

    /**
     * Os três passos numa chamada: calcula tamanho e SHA-256, reserva, manda
     * os bytes pra URL assinada e pede o processamento. Devolve o arquivo
     * (`processing` ou `ready`); o `id` já pode ir no envio.
     */
    async upload(input: FileUpload): Promise<StoredFile> {
        const content = await bytes(input.content)
        const { file, uploadUrl } = await this.create({
            name: input.name,
            type: input.type,
            mime: input.mime,
            extension: input.extension ?? extensionOf(input.name),
            hash: await sha256Hex(content),
            size: content.byteLength,
        })

        await this.client.put(uploadUrl, content, input.mime)

        return this.process(file.id, input.preset)
    }
}

async function bytes(content: FileUpload["content"]): Promise<Uint8Array> {
    if (content instanceof Uint8Array) {
        return content
    }

    if (content instanceof ArrayBuffer) {
        return new Uint8Array(content)
    }

    return new Uint8Array(await content.arrayBuffer())
}

async function sha256Hex(content: Uint8Array): Promise<string> {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", content as Uint8Array<ArrayBuffer>)

    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

function extensionOf(name: string): string {
    const dot = name.lastIndexOf(".")

    return dot === -1 ? "" : name.slice(dot + 1).toLowerCase()
}
