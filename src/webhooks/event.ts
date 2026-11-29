import { Environment, EventTopic, EventType, enumValue } from "../enums.js"
import { WhappyError } from "../errors.js"
import { date, map, nullableInt, nullableString } from "../models.js"

/**
 * Evento recebido via webhook (Whappy → seu endpoint).
 *
 * Envelope: `{id, type, topic, environment, instance, occurred_at, timestamp, payload}`.
 *
 *  - `type` é a categoria grossa (`message.received`) e `topic` a granular
 *    (`contact:new/text`). Viram valores conhecidos ou `null`; o valor cru fica
 *    sempre em `typeString`/`topicString`.
 *  - `instance` é o `ins_…` de onde o evento veio — `null` em eventos que não
 *    são de instância (convite, membro, cargo…).
 *  - `payload` é o objeto de dados; a forma depende do topic.
 */
export interface Event {
    readonly id: string
    readonly type: EventType | null
    readonly typeString: string
    readonly topic: EventTopic | null
    readonly topicString: string | null
    readonly environment: Environment | null
    readonly instance: string | null
    readonly occurredAt: Date | null
    readonly timestamp: number | null
    readonly payload: Record<string, unknown>
    /** Tentativa de entrega (header `X-Webhook-Attempt`); `null` se não informada. */
    readonly attempt: number | null
    /** Envelope completo, como recebido. */
    readonly raw: Record<string, unknown>
}

/** Hidrata o envelope do webhook. */
export function toEvent(data: Record<string, unknown>, attempt: number | null = null): Event {
    const typeString = typeof data.type === "string" ? data.type : ""
    const topicString = nullableString(data.topic)

    return {
        id: typeof data.id === "string" ? data.id : "",
        type: enumValue(EventType, typeString),
        typeString,
        topic: enumValue(EventTopic, topicString),
        topicString,
        environment: enumValue(Environment, data.environment),
        instance: nullableString(data.instance),
        occurredAt: date(data.occurred_at),
        timestamp: nullableInt(data.timestamp),
        payload: map(data.payload),
        attempt,
        raw: data,
    }
}

/**
 * Reconstrói o evento a partir de um payload **já persistido**, sem verificar
 * assinatura (você já verificou na recepção antes de salvar).
 */
export function constructFrom(payload: string | Record<string, unknown>): Event {
    if (typeof payload !== "string") {
        return toEvent(payload)
    }

    const decoded = parseObject(payload)

    if (decoded === null) {
        throw new WhappyError("Payload do evento não é um JSON válido.")
    }

    return toEvent(decoded)
}

/** `true` se o evento é de um dos tipos (categoria grossa) informados. */
export function isType(event: Event, ...types: string[]): boolean {
    return types.includes(event.typeString)
}

/** `true` se o evento é de um dos topics (granular) informados. */
export function isTopic(event: Event, ...topics: string[]): boolean {
    return event.topicString !== null && topics.includes(event.topicString)
}

export function parseObject(json: string): Record<string, unknown> | null {
    try {
        const parsed: unknown = JSON.parse(json)

        return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : null
    } catch {
        return null
    }
}
