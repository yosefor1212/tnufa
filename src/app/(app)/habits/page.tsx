import { he } from "@/lib/i18n/he";
import { HabitsView, getHabits } from "@/features/habits";

export const metadata = { title: he.habits.title };

export default async function HabitsPage() {
  return <HabitsView data={await getHabits()} />;
}
