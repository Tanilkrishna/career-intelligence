import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

export async function readResume(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose a PDF under 5 MB.');
  const task = getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 10) throw new Error('Choose a PDF with up to 10 pages.');
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const { items } = await page.getTextContent();
      pages.push(items.filter(item => 'str' in item)
        .map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('').trim());
    }
    const text = pages.join('\n').trim();
    if (text.length < 100) throw new Error('Too little readable text. For scanned resumes, paste the text manually.');
    if (text.length > 15000) throw new Error('Resume exceeds 15,000 characters. Paste a shorter version.');
    return text;
  } finally {
    await task.destroy();
  }
}
