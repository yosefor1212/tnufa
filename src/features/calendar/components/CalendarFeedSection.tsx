import { getSiteUrl } from "@/lib/env";
import { he } from "@/lib/i18n/he";
import { getMyFeed } from "../queries";
import { CalendarFeedSettings } from "./CalendarFeedSettings";

/** The settings card's content; hidden text before migration 0024 runs. */
export async function CalendarFeedSection() {
  const feed = await getMyFeed();
  if (!feed.ready) return <p className="text-muted">{he.calendarFeed.notReady}</p>;
  return <CalendarFeedSettings token={feed.token} items={feed.items} siteUrl={getSiteUrl()} />;
}
