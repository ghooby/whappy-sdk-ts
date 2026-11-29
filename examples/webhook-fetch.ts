// Rota que recebe webhooks em runtimes com Request/Response do fetch:
// Next.js (app/api/whappy/route.ts), Hono, Cloudflare Workers, Bun, Deno.
import { EventType, SignatureVerificationError, WebhookHandler } from "@whappy/sdk"

const handler = new WebhookHandler(process.env.WHAPPY_WEBHOOK_SECRET ?? "whsec_…")

export async function POST(request: Request): Promise<Response> {
    let event: Awaited<ReturnType<WebhookHandler["constructEvent"]>>

    try {
        // Corpo BRUTO: request.text(), nunca JSON.stringify(await request.json()).
        event = await handler.constructEventFromHeaders(await request.text(), request.headers)
    } catch (error) {
        if (error instanceof SignatureVerificationError) {
            return new Response(error.message, { status: 400 })
        }

        throw error
    }

    switch (event.type) {
        case EventType.MessageReceived:
            console.log(`Nova mensagem em ${event.instance}:`, event.payload)
            break
        case EventType.MessageStatus:
            console.log(`Status (${event.topicString}) tentativa ${event.attempt}`)
            break
    }

    // Responda 2xx rápido; processe pesado numa fila (Webhook.constructFrom() no worker).
    return new Response(null, { status: 204 })
}
