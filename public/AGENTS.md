# EditMyPDF repository guide

EditMyPDF uses Next.js App Router. Tool pages live in app/, shared controls in components/, and document processing code in lib/pdf/. The tool catalog is defined in lib/tools-data.ts and lib/tools-new-entries.ts.

Use npm run dev for local development, npm run typecheck to check types, and npm run build to verify the production build. Run npm test for document processing changes.

Keep local tools on-device. Describe network use for optional connected tools in the UI. Use sample documents when testing.

Repository: https://github.com/Praveen1270/editmypdf
Catalog API: https://editmypdf.co.in/mcp
