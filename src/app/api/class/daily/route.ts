import { daily } from "@/class/server/daily";

/** Without this a build might answer once and for all, and the store would never be asked. */
export const dynamic = "force-dynamic";

/** Only for the daily run of Vercel. Everybody else is refused. */
export const GET = (request: Request) => daily(request);
