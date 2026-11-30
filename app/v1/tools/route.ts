import { catalogGet } from "@/lib/public-catalog/http";

export function GET(request: Request) {
  return catalogGet("search_tools", request);
}
