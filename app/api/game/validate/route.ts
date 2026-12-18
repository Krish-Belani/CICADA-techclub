import { validateTime } from "../../../divisions/game-dev/physics";
export function GET(request: Request) {
  const ms = Number(new URL(request.url).searchParams.get("ms"));
  return Response.json(
    { result: validateTime(ms), practice: true },
    { status: !Number.isFinite(ms) || ms < 100 ? 422 : 200 },
  );
}
