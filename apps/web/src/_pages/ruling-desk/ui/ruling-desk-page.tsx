"use client";

import type { CSSProperties } from "react";
import { Desk } from "@/widgets/desk";
import { Land } from "@/widgets/land";
import { useRulingDesk } from "../model/use-ruling-desk.ts";

/** The whole app: the active game's land beside the desk where its rules are asked about. */
export function RulingDeskPage({ sessionId }: { sessionId?: string }) {
  const desk = useRulingDesk(sessionId);
  // React's style type has no custom properties.
  const mark: CSSProperties = { ["--mark" as string]: desk.game.mark };

  return (
    <div className="ruling-desk" style={mark}>
      <Land
        game={desk.game}
        searching={desk.working}
        switching={desk.switching}
        onSwitchingChange={desk.setSwitching}
        onSwitchGame={desk.switchGame}
        canStartTopic={desk.current !== undefined}
        onStartTopic={desk.startTopic}
        topics={desk.topics}
        activeTopicId={desk.activeTopicId}
        onOpenTopic={desk.openTopic}
      />
      <Desk
        game={desk.game}
        fieldRef={desk.fieldRef}
        draft={desk.draft}
        onDraftChange={desk.setDraft}
        resuming={desk.resuming}
        working={desk.working}
        error={desk.error}
        current={desk.current}
        earlier={desk.earlier}
        searched={desk.searched}
        onAsk={desk.ask}
        onStop={desk.stop}
        onStartTopic={desk.startTopic}
      />
    </div>
  );
}
