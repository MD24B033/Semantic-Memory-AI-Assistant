// Groq API client (OpenAI-compatible chat completions). Model calls only —
// no product decisions here.

const API_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const MODEL = 'openai/gpt-oss-120b';

export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  ms: number;
}

export interface LlmResult {
  text: string;
  usage: LlmUsage;
}

export async function complete(
  system: string,
  user: string,
  maxTokens = 1024
): Promise<LlmResult> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY is not set');

  const started = Date.now();
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`groq ${res.status}: ${await res.text()}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = (data.choices?.[0]?.message?.content ?? '').trim();

  return {
    text,
    usage: {
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
      ms: Date.now() - started,
    },
  };
}

/** Same call, but expects JSON back. Strips fences if the model adds them. */
export async function completeJson<T>(
  system: string,
  user: string,
  maxTokens = 1024
): Promise<{ value: T; usage: LlmUsage }> {
  const { text, usage } = await complete(system, user, maxTokens);
  const cleaned = text.replace(/^```(?:json)?/m, '').replace(/```$/m, '').trim();
  try {
    return { value: JSON.parse(cleaned) as T, usage };
  } catch {
    throw new Error(`expected JSON, got: ${text.slice(0, 200)}`);
  }
}
