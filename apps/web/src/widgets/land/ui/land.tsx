import { UserButton } from "@clerk/nextjs";
import { type KeyboardEvent, useId, useRef } from "react";
import type { Ruleset } from "@/entities/ruleset";
import { type Topic, TopicNav } from "@/entities/topic";
import { Button } from "@/shared/ui";
import { Coast } from "./coast.tsx";
import { GameMenu } from "./game-menu.tsx";
import "./land.css";

/** The active game's territory: which game it is, switching games, and moving between topics. */
export function Land({
  game,
  searching,
  switching,
  onSwitchingChange,
  onSwitchGame,
  canStartTopic,
  onStartTopic,
  topics,
  activeTopicId,
  onOpenTopic,
}: {
  game: Ruleset;
  searching: boolean;
  switching: boolean;
  onSwitchingChange: (open: boolean) => void;
  onSwitchGame: (id: string) => void;
  canStartTopic: boolean;
  onStartTopic: () => void;
  topics: readonly Topic[];
  activeTopicId?: string;
  onOpenTopic: (topic: Topic) => void;
}) {
  const menuId = useId();
  const menu = useRef<HTMLUListElement>(null);
  const switchButton = useRef<HTMLButtonElement>(null);

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape" || !switching) return;
    // The list is about to be hidden. Focus goes back to what opened it instead of being lost.
    if (menu.current?.contains(document.activeElement)) switchButton.current?.focus();
    onSwitchingChange(false);
  }

  return (
    <header className="land" onKeyDown={closeOnEscape}>
      <Coast reach={game.coast} searching={searching} />
      <div className="land__content">
        <div className="land__brand">
          <p className="land__name">Rulekeeper</p>
          <UserButton />
        </div>

        <h1 className="land__game">{game.name}</h1>
        <div className="land__actions">
          <Button
            variant="solid"
            ref={switchButton}
            aria-expanded={switching}
            aria-controls={menuId}
            onClick={() => onSwitchingChange(!switching)}
          >
            Switch game
          </Button>
          {canStartTopic && (
            <Button surface="land" onClick={onStartTopic}>
              New topic
            </Button>
          )}
        </div>

        <GameMenu id={menuId} ref={menu} hidden={!switching} activeId={game.id} onPick={onSwitchGame} />

        {topics.length > 0 && !switching && <TopicNav topics={topics} activeId={activeTopicId} onOpen={onOpenTopic} />}
        <div className="land__lake" aria-hidden="true" />
      </div>
    </header>
  );
}
