"use client";

import { useAuth, UserButton } from "@clerk/nextjs";
import { activeTurn } from "eve/events";
import { type EveMessagePart, useEveAgent } from "eve/react";
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";

/** Next.js patches `history.replaceState`. Going through its router would remount the chat and cut off the reply. */
function showSessionInUrl(sessionId: string | undefined) {
  const path = sessionId ? `/chat/${encodeURIComponent(sessionId)}` : "/";
  if (location.pathname !== path) History.prototype.replaceState.call(history, history.state, "", path);
}

export function Chat({ sessionId }: { sessionId?: string }) {
  const { getToken } = useAuth();
  const agent = useEveAgent({
    auth: { bearer: async () => (await getToken()) ?? "" },
    initialSession: sessionId ? { sessionId, streamIndex: 0 } : undefined,
    resume: sessionId !== undefined,
    onSessionChange: (session) => showSessionInUrl(session?.sessionId),
  });
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const resuming = agent.status === "resuming";
  const working = activeTurn(agent.view) !== undefined;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [agent.messages]);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const message = draft.trim();
    if (!message || resuming) return;
    setDraft("");
    // A failed send also sets agent.error, which is shown below.
    agent.send(message).catch(() => setDraft((current) => current || message));
  }

  function submitOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  }

  return (
    <div className="shell">
      <header>
        <strong>Rulekeeper</strong>
        <button type="button" onClick={() => agent.newSession()} disabled={agent.messages.length === 0}>
          New chat
        </button>
        <UserButton />
      </header>

      <main>
        {agent.messages.length === 0 && (
          <p className="empty">{resuming ? "Loading conversation…" : "Ask a rules question to get an answer with page references."}</p>
        )}
        {agent.messages.map((message) => (
          <article key={message.id} className={message.role}>
            {message.parts.map((part, index) => (
              <Part key={index} part={part} role={message.role} />
            ))}
          </article>
        ))}
        {agent.status === "busy" && <p className="activity" role="status">Working…</p>}
        {agent.error && <p className="error" role="alert">{agent.error.message}</p>}
        <div ref={end} />
      </main>

      <form onSubmit={submit}>
        <textarea
          aria-label="Rules question"
          placeholder="How do I clear a condition?"
          rows={2}
          value={draft}
          disabled={resuming}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={submitOnEnter}
        />
        {working && (
          <button type="button" onClick={() => void agent.cancel()}>
            Stop
          </button>
        )}
        <button type="submit" className="primary" disabled={resuming || !draft.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

function Part({ part, role }: { part: EveMessagePart; role: string }) {
  if (part.type === "text") return role === "user" ? <p>{part.text}</p> : <Markdown>{part.text}</Markdown>;
  if (part.type === "tool" && part.name === "rulekeeper__search_rules") {
    const query = (part.input as { query?: string } | undefined)?.query;
    return (
      <p className="activity">
        {part.state === "failed" ? "Rules search failed" : "Searched the rules"}
        {query && <>: {query}</>}
      </p>
    );
  }
  return null;
}
