import type { Ruleset } from "@/entities/ruleset";
import { Button } from "@/shared/ui";
import "./start-prompt.css";

/** What you get before anything is asked: example questions, or why this game can't be asked about yet. */
export function StartPrompt({ game, onAsk }: { game: Ruleset; onAsk: (question: string) => void }) {
  return (
    <section className="start-prompt">
      {game.indexed ? (
        <>
          <h2 className="start-prompt__title">What needs a ruling?</h2>
          <p className="start-prompt__text">
            You get an answer from the {game.name} rulebook, with the section and page to check.
          </p>
          <ul className="start-prompt__examples">
            {game.examples.map((question) => (
              <li key={question}>
                <Button surface="ground" className="start-prompt__example" onClick={() => onAsk(question)}>
                  {question}
                </Button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h2 className="start-prompt__title">{game.name} has no rulebook yet</h2>
          <p className="start-prompt__text">
            You can ask about it once its rulebook has been added. Until then, switch to another game.
          </p>
        </>
      )}
    </section>
  );
}
