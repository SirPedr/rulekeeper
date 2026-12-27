import { RulingDeskPage } from "@/_pages/ruling-desk";

export default async function SavedChatPage({ params }: PageProps<"/chat/[sessionId]">) {
  const { sessionId } = await params;
  return <RulingDeskPage key={sessionId} sessionId={sessionId} />;
}
