import { type Contact, map, type PhoneStatus, toContact, toPhoneStatus } from "../models.js"
import { Resource, segment } from "./resource.js"

/**
 * `/contacts` — contatos sincronizados pela conexão e checagem de números.
 * Exige instância. O perfil de um contato fica em `profile.contact()`.
 */
export class Contacts extends Resource {
    /** Contatos que o WhatsApp sincronizou (sem foto: use `pictures.get()`). `GET /contacts` */
    async list(): Promise<Contact[]> {
        return (await this.items({ method: "GET", path: "/contacts", requiresInstance: true }, "contacts")).map(
            (entry) => toContact(map(entry)),
        )
    }

    /** Um contato. `GET /contacts/{wid}` */
    async get(wid: string): Promise<Contact> {
        return toContact(
            await this.data({ method: "GET", path: `/contacts/${segment(wid)}`, requiresInstance: true }, "contact"),
        )
    }

    /** Verifica se telefones (com DDI) têm WhatsApp. `POST /contacts/check` */
    async check(phones: string[]): Promise<PhoneStatus[]> {
        return (
            await this.items(
                { method: "POST", path: "/contacts/check", body: { phones }, requiresInstance: true },
                "results",
            )
        ).map((entry) => toPhoneStatus(map(entry)))
    }
}
