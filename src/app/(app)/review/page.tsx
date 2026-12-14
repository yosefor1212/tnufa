import { he } from "@/lib/i18n/he";
import { ReviewView, getReviewData } from "@/features/review";

export const metadata = { title: he.review.title };

export default async function ReviewPage() {
  return <ReviewView data={await getReviewData()} />;
}
