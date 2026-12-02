import { SeoTitle } from '@/components/SeoTitle'
import { ChatPanel } from '@/features/chat/components/ChatPanel'

/** Ask Buddy: the conversation uses the full width and the page's own scroll. */
export default function ChatPage() {
  return (
    <>
      <SeoTitle title="Ask Buddy" description="Ask Buddy anything about you and your money." />
      <h1 className="sr-only">Ask Buddy</h1>
      <ChatPanel />
    </>
  )
}
