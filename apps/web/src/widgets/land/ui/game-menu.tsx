import type { Ref } from "react";
import { RULESETS } from "@/entities/ruleset";
import { Button } from "@/shared/ui";
import "./game-menu.css";

/** Every game, with the active one marked. */
export function GameMenu({
  id,
  ref,
  hidden,
  activeId,
  onPick,
}: {
  id: string;
  ref: Ref<HTMLUListElement>;
  hidden: boolean;
  activeId: string;
  onPick: (id: string) => void;
}) {
  return (
    <ul id={id} ref={ref} className="game-menu" hidden={hidden}>
      {RULESETS.map((ruleset) => (
        <li key={ruleset.id}>
          <Button
            surface="land"
            className="game-menu__option"
            aria-current={ruleset.id === activeId || undefined}
            onClick={() => onPick(ruleset.id)}
          >
            {ruleset.name}
            {!ruleset.indexed && <span className="game-menu__note">No rulebook yet</span>}
          </Button>
        </li>
      ))}
    </ul>
  );
}
