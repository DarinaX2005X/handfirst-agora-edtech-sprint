import { daily } from "@/class/server/daily";

/** Without this a build might answer once and for all, and nothing would ever be cleaned. */
export const dynamic = "force-dynamic";

/** Only for the daily run of Vercel. Everybody else is refused. */
export const GET = (request: Request) => daily(request);
