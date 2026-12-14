import { he } from "@/lib/i18n/he";
import { InviteView, getInvitePreview } from "@/features/members";

export const metadata = { title: he.invite.title };

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  return <InviteView preview={await getInvitePreview(token)} />;
}
