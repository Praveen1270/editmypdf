import { getToolById } from "@/lib/tool-directory";
import { EditPdfPageClient } from "@/components/edit-pdf/EditPdfPageClient";

const toolMeta = getToolById("edit-pdf");

export default function EditPdfPage() {
  return <EditPdfPageClient toolMeta={toolMeta} />;
}
