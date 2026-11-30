import { discoveryResponse, mcpManifest } from "@/lib/public-catalog/discovery";

export function GET() {
  return discoveryResponse(mcpManifest());
}
