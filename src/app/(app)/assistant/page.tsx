import { he } from "@/lib/i18n/he";
import { AssistantView, getAssistantData } from "@/features/assistant";

export const metadata = { title: he.stage3.assistant.title };

export default async function AssistantPage() {
  return <AssistantView data={await getAssistantData()} />;
}
