import "server-only";
import { getSiteUrl } from "@/lib/env";

export const inviteLink = (token: string) => `${getSiteUrl()}/invite/${token}`;
