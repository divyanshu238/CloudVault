import { FileArchive, FileCode2, FileSpreadsheet, FileText, Image as ImageIcon, File } from 'lucide-react';

export const FileIcon = ({ category, fileName = '', className = 'h-5 w-5' }) => {
  const lower = fileName.toLowerCase();

  if (category === 'image') {
    return <ImageIcon className={`${className} text-violet-400`} />;
  }
  if (category === 'archive') {
    return <FileArchive className={`${className} text-cyan-400`} />;
  }
  if (lower.endsWith('.csv') || lower.endsWith('.xls') || lower.endsWith('.xlsx')) {
    return <FileSpreadsheet className={`${className} text-emerald-400`} />;
  }
  if (lower.endsWith('.json') || lower.endsWith('.md')) {
    return <FileCode2 className={`${className} text-amber-400`} />;
  }
  if (category === 'document') {
    return <FileText className={`${className} text-indigo-400`} />;
  }
  return <File className={`${className} text-slate-400`} />;
};
