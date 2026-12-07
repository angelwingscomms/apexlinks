import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import type { LanguageModel } from 'ai';
import { get_secret, type QEnv, type SecretVal } from './qdrant';
import type { Message } from '../types';

export const THREAD_MODEL = 'subq-savant-latest';
const SUBQ_URL = 'https://api.subq.ai/v1';

/** held before the stream starts, then settled against real token use once it ends */
export const THREAD_HOLD_KOBO = 500;

export type ThreadEnv = QEnv & { SUBQ_API_KEY?: SecretVal; OPENROUTER?: SecretVal };

function subq_fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
	if (init?.body && typeof init.body === 'string') {
		try {
			const body = JSON.parse(init.body) as Record<string, unknown>;
			if ('temperature' in body && body.temperature !== 1) delete body.temperature;
			if (body.reasoning_effort === 'none') delete body.reasoning_effort;
			return globalThis.fetch(input, { ...init, body: JSON.stringify(body) });
		} catch {
			/* pass through non-JSON body */
		}
	}
	return globalThis.fetch(input, init);
}

/** null when the key is not bound — the caller answers with a plain error, never a broken url */
export async function thread_model(env: ThreadEnv): Promise<LanguageModel | null> {
	const key = await get_secret(env.SUBQ_API_KEY, env.OPENROUTER);
	if (!key) return null;
	return createOpenAICompatible({
		name: 'subq',
		baseURL: SUBQ_URL,
		apiKey: key,
		fetch: subq_fetch
	})(THREAD_MODEL);
}

export function serialize_thread(
	messages: Message[],
	my_uid: string
): { role: 'user' | 'assistant'; content: string }[] {
	return messages.map((m) => ({
		role: m.f === my_uid ? 'user' : 'assistant',
		content: m.x || '(attachment)'
	}));
}
