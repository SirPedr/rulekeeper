import type { EveMessage } from "eve/react";

export interface Turn {
  id: string;
  question: string;
  replies: EveMessage[];
}

/** A question and everything the agent did about it, oldest first. */
export function toTurns(messages: readonly EveMessage[]): Turn[] {
  const turns: Turn[] = [];
  for (const message of messages) {
    if (message.role === "user") turns.push({ id: message.id, question: textOf(message), replies: [] });
    else turns.at(-1)?.replies.push(message);
  }
  return turns;
}

export const textOf = (message: EveMessage) =>
  message.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
