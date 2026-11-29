import {
    HealthState,
    MissingInstanceError,
    NotFoundError,
    RateLimitError,
    ValidationError,
    Whappy,
    WhappyError,
} from "@whappy/sdk"

// 1. Cliente já apontando para uma instância (header X-Instance-ID).
const whappy = new Whappy(process.env.WHAPPY_API_KEY ?? "sua-api-key", {
    instanceId: "ins_01j9x8k2m3n4p5q6r7s8t9v0w1",
    // timeout: 15_000, maxRetries: 3,
})

// 2. Conferir se a instância pode enviar.
const health = await whappy.session.health()

if (health.state !== HealthState.Ready) {
    console.log(`Instância não está pronta: ${health.state}`)
}

// 3. Enviar mensagens. O retorno é o registro (queued/pending), não a entrega.
const message = await whappy.messages.text("5511999999999", "Olá! Tudo bem?")
console.log(`Mensagem ${message.id} [${message.status}] wid=${message.wid}`)

await whappy.messages.image("5511999999999", "https://exemplo.com/foto.jpg", {
    caption: "Olha só",
    delay: 0,
    composing: 2000,
})

// Responder a mensagem anterior, mencionando alguém num grupo.
await whappy.messages.text("120363000000000000@g.us", "Combinado, @5511888888888!", {
    mentioned: ["5511888888888"],
    quoted: { message: message.wid },
})

await whappy.messages.location("5511999999999", -23.5505, -46.6333, { name: "Escritório" })
await whappy.messages.contact("5511999999999", "Suporte Whappy", "+5514996123456")

// 4. Várias instâncias com a mesma API Key: withInstance() devolve outro cliente.
const vendas = whappy.withInstance("ins_outra")
await vendas.messages.document("5511999999999", "fil_01j9x8k2m3n4p5q6r7s8t9v0w1", { caption: "Proposta.pdf" })

// 5. Tratamento de erros.
try {
    await whappy.messages.text("", "sem destinatário")
} catch (error) {
    if (error instanceof ValidationError) {
        console.log(error.errors) // { to: ["The to field is required."] }
    } else if (error instanceof RateLimitError) {
        console.log(`Espere ${error.retryAfter}s`)
    } else if (error instanceof NotFoundError) {
        console.log(error.errorCode) // INSTANCE_NOT_FOUND
    } else if (error instanceof MissingInstanceError) {
        console.log(error.message) // nenhum withInstance() configurado
    } else if (error instanceof WhappyError) {
        console.log(`Erro: ${error.message}`)
    } else {
        throw error
    }
}
