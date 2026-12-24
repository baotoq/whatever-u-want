import { calendarFile, calendarFiles } from "@/lib/calendar";

export const dynamicParams = false;

export function generateStaticParams() {
  return calendarFiles.map((file) => ({ file }));
}

export async function GET(_request: Request, { params }: RouteContext<"/calendar/[file]">) {
  const { file } = await params;
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new Response(calendarFile(file, host && `https://${host}/`), {
    headers: { "Content-Type": "text/calendar; charset=utf-8" },
  });
}
