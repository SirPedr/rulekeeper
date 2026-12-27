import { type Reference, Ruling, type Turn } from "@/entities/ruling";
import "./earlier-rulings.css";

/** The topic's older questions, newest first, each folded under its question. */
export function EarlierRulings({
  turns,
  searched,
  game,
}: {
  turns: readonly Turn[];
  searched: readonly Reference[];
  game: string;
}) {
  if (turns.length === 0) return null;
  return (
    <section className="earlier-rulings" aria-label="Earlier in this topic">
      {turns.map((turn) => (
        <details key={turn.id} className="earlier-rulings__item">
          <summary className="earlier-rulings__question">{turn.question}</summary>
          <Ruling turn={turn} searched={searched} game={game} working={false} compact />
        </details>
      ))}
    </section>
  );
}
