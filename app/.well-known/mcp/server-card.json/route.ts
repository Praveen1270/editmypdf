import { discoveryResponse, serverCard, SERVER_CARD_TYPE } from "@/lib/public-catalog/discovery";

export function GET() {
  return discoveryResponse(serverCard(), SERVER_CARD_TYPE);
}
