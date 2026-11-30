import { catalogGet } from "@/lib/public-catalog/http";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return catalogGet("get_tool", request, await params);
}
