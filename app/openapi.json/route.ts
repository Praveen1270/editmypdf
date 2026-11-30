import { discoveryResponse, openApiDocument } from "@/lib/public-catalog/discovery";

export function GET() {
  return discoveryResponse(openApiDocument());
}
