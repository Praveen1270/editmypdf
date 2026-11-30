import { catalogGet } from "@/lib/public-catalog/http";

export function GET(request: Request) {
  return catalogGet("get_catalog_summary", request);
}
