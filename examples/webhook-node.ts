// Servidor Node puro (node:http). Em Express, use express.raw({ type: "application/json" })
// na rota do webhook e passe req.body (Buffer) e req.headers do mesmo jeito.
import { createServer } from "node:http"
import { SignatureVerificationError, WebhookHandler } from "@whappy/sdk"

const handler = new WebhookHandler(process.env.WHAPPY_WEBHOOK_SECRET ?? "whsec_…")

createServer(async (req, res) => {
    const chunks: Buffer[] = []

    for await (const chunk of req) {
        chunks.push(chunk as Buffer)
    }

    try {
        const event = await handler.constructEventFromHeaders(Buffer.concat(chunks), req.headers)

        console.log(event.typeString, event.topicString, event.payload)
        res.writeHead(204).end()
    } catch (error) {
        res.writeHead(error instanceof SignatureVerificationError ? 400 : 500).end()
    }
}).listen(3000)
