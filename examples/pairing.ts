import { Whappy } from "@whappy/sdk"

// Pareamento não exige instância: scan/code criam uma.
const whappy = new Whappy(process.env.WHAPPY_API_KEY ?? "sua-api-key")

// A) Por QR code — o QR chega assíncrono, então busque em seguida.
const scan = await whappy.pairing.scan("Atendimento Comercial")
const instance = whappy.withInstance(scan.instance.id)

await new Promise((resolve) => setTimeout(resolve, 2000))
const qr = await instance.pairing.qr()
console.log(`Renderize como QR (ou abra no celular): ${qr.code}`)

// B) Por código — digite no celular em WhatsApp > Aparelhos conectados.
const byCode = await whappy.pairing.code("5514996123456", "Suporte")
console.log(`Código de pareamento: ${byCode.code}`)

// Depois de pareada:
await instance.session.connect()
console.log((await instance.session.ping()).isConnected)

// Desconectar mantém o pareamento; unpair desloga o WhatsApp.
await instance.session.disconnect()
// await instance.session.unpair()
