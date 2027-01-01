export const SITE_FAQ = [
  {
    q: "Are my PDF files uploaded to any server or cloud storage?",
    a: "Core tools such as Edit PDF, Merge PDF and Compress PDF process files on your device. Optional connected features identify where they send content. For example, Chat with PDF sends extracted text to Google Gemini when you run it with your key.",
  },
  {
    q: "How can I verify that a PDF stays on my device?",
    a: "Open your browser’s Network panel and run a core tool such as Merge PDF with a sample file. Check the requests for a document upload. Page assets and usage analytics can still generate network traffic.",
  },
  {
    id: "free-limits",
    q: "What are the file size limits?",
    a: "Edit PDF accepts up to 50 MB. Merge PDF accepts 150 MB combined, so a 100 MB batch fits if you have enough memory. Compress PDF accepts 150 MB per selection. A 500 KB target is not guaranteed. All three run locally for free without an account. The editor adds no watermark.",
  },
  {
    q: "Which browsers are supported?",
    a: "Use a recent version of Chrome, Firefox, Safari or Edge. Available memory and browser features can affect some tools on mobile devices.",
  },
  {
    q: "Why did PDF to Text return no text from my document?",
    a: "An image-only scan has no selectable text. Use OCR PDF to add a searchable text layer, then copy or extract the text and check it for recognition errors.",
  },
  {
    q: "How does local PDF compression work?",
    a: "Low optimizes the file structure. Balanced and Maximum turn pages into images, which removes selectable text and interactive fields. Scans with large images often have more room to shrink than PDFs that mostly contain text. Compare file sizes and check scan readability before sharing.",
  },
  {
    q: "What encryption standard does Protect PDF use?",
    a: "Protect PDF uses AES-256 encryption in your browser. Save the password somewhere safe so you can open the protected copy later.",
  },
  {
    q: "Can Unlock PDF recover a forgotten password?",
    a: "Unlock PDF requires the valid password for the document.",
  },
  {
    q: "Can I use EditMyPDF offline?",
    a: "Local tools can work offline once the app and the assets that tool needs have been cached. OCR may need to download language data on first use, and connected features require internet access.",
  },
  {
    q: "Do I need an account or subscription to use EditMyPDF?",
    a: "Core PDF tools are free to use without an account or subscription. Features that use Google Gemini require your own API key.",
  },
];
