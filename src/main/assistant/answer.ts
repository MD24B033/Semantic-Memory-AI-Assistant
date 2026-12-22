// Answers a Semantic Memory AI Assistant request using only what memory/retrieve.ts surfaces —
// never invents facts about the user. Logs the exchange as an interaction
// (mode: 'assistant') so it's inspectable the same way a dictation is.

import { completeJson } from '../llm';
import { retrieveContext } from '../memory/retrieve';
import { createInteraction, setFormattedText } from '../memory/interactions';
import { logModelCall } from '../settings/usage';
import type { AppContext, AssistantResponse } from '../../shared/types';

const SYSTEM = `You are Semantic Memory AI Assistant, a private assistant embedded in the user's dictation app.

Answer the user's request using ONLY the memories and recent activity supplied
below. Never invent facts, preferences, or events that are not present there.

If nothing supplied is enough to answer, set "abstained" to true and say so
plainly in "text" instead of guessing.

Return JSON only, no prose, in this shape:
{"text": "your answer, addressed to the user directly", "abstained": true | false}`;

export async function answerAssistant(
  request: string,
  appContext: AppContext
): Promise<AssistantResponse> {
  const context = retrieveContext(appContext);

  const parts = [`Current app: ${appContext}.`, `User's request:\n${request}`];

  if (context.memories.length) {
    parts.push(
      `What the assistant knows about the user, relevant here:\n${context.memories
        .map((m) => `- (${m.type}) ${m.content}`)
        .join('\n')}`
    );
  }
  if (context.recentEpisodes.length) {
    parts.push(
      `Recent events:\n${context.recentEpisodes.map((m) => `- ${m.content}`).join('\n')}`
    );
  }
  if (context.recentInteractions.length) {
    parts.push(
      `Recent dictations in this app:\n${context.recentInteractions
        .map((i) => `- ${i.formattedText ?? i.rawAsr}`)
        .join('\n')}`
    );
  }

  const { value, usage } = await completeJson<{ text: string; abstained: boolean }>(
    SYSTEM,
    parts.join('\n\n')
  );
  logModelCall('assistant', usage);

  const interaction = createInteraction({
    rawAsr: request,
    appContext,
    mode: 'assistant',
  });
  setFormattedText(interaction.id, value.text);

  return {
    text: value.text,
    usedMemories: context.memories.map((m) => m.content),
    abstained: value.abstained,
  };
}
