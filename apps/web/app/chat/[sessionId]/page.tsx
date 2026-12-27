import { Chat } from "../../chat.tsx";

export default async function SavedChatPage({ params }: PageProps<"/chat/[sessionId]">) {
  const { sessionId } = await params;
  return <Chat key={sessionId} sessionId={sessionId} />;
}
