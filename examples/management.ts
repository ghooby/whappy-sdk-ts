import { EventTopic, GroupPolicy, GroupSetting, ParticipantAction, PresenceType, Whappy } from "@whappy/sdk"

const whappy = new Whappy(process.env.WHAPPY_API_KEY ?? "sua-api-key", {
    instanceId: "ins_01j9x8k2m3n4p5q6r7s8t9v0w1",
})

// 1. Mensagens já enviadas: consultar, reagir, fixar.
const failed = await whappy.messages.list({ status: ["failed", "canceled"], sort: "-date", limit: 20 })
console.log(`${failed.meta.total} envios com falha`)

const sent = await whappy.messages.text("5511999999999", "Pedido confirmado!")
await whappy.messages.reaction("5511999999999", sent.wid, "✅")
await whappy.messages.pin("5511999999999@s.whatsapp.net", sent.wid, true, { sender: "self", duration: "24h" })

// 2. Status (stories).
const status = await whappy.status.text("Aberto até as 22h hoje!", { background: "#128C7E" })
console.log(`Status ${status.wid} postado`)

// 3. Chat: mostrar "digitando…" e arquivar depois.
await whappy.chats.presence("5511999999999@s.whatsapp.net", PresenceType.Typing, { duration: 2000 })
await whappy.chats.archive("5511999999999@s.whatsapp.net")

// 4. Grupo: criar, promover e restringir mensagens a admins.
const group = await whappy.groups.create("Equipe de vendas", ["5511999999999", "5511888888888"])
await whappy.groups.participants(group.wid, ParticipantAction.Promote, ["5511999999999"])
await whappy.groups.setting(group.wid, GroupSetting.SendMessages, GroupPolicy.Admins)
console.log(await whappy.groups.invite(group.wid))

// 5. Webhooks da organização: não precisam de instância.
const org = new Whappy(process.env.WHAPPY_API_KEY ?? "sua-api-key")

const webhook = await org.webhooks.create({
    name: "CRM",
    url: "https://crm.exemplo.com/whappy",
    events: [EventTopic.ContactNewText, "whappy:message/*"],
})
console.log(`Guarde o secret: ${webhook.secret}`)

const deliveries = await org.webhooks.deliveries(webhook.id)
const toResend = deliveries.data.filter((delivery) => !delivery.success).map((delivery) => delivery.event.id)

if (toResend.length > 0) {
    await org.webhooks.resend(webhook.id, toResend)
}
