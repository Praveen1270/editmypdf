import { aiCatalog, discoveryResponse } from "@/lib/public-catalog/discovery";

export function GET() {
  return discoveryResponse(aiCatalog(), "application/ai-catalog+json");
}
