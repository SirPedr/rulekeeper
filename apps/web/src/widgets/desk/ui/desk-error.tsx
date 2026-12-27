import { Button } from "@/shared/ui";
import "./desk-error.css";

/** What went wrong, and the ways out. "Ask again" is offered only when there is a question to repeat. */
export function DeskError({
  message,
  onAskAgain,
  onStartTopic,
}: {
  message: string;
  onAskAgain?: () => void;
  onStartTopic: () => void;
}) {
  return (
    <div className="desk-error" role="alert">
      <p className="desk-error__message">That didn’t work: {message}</p>
      {onAskAgain && (
        <Button surface="ground" onClick={onAskAgain}>
          Ask again
        </Button>
      )}
      <Button surface="ground" onClick={onStartTopic}>
        New topic
      </Button>
    </div>
  );
}
