import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, X } from "lucide-react";
import { API_URL } from "@/lib/api";

interface PreviewModalProps {
  file: { name: string; url: string; size: number } | null;
  onClose: () => void;
}

export function PreviewModal({ file, onClose }: PreviewModalProps) {
  if (!file) return null;

  const isImage = /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(file.name);
  const isPdf = /\.pdf$/i.test(file.name);
  const isVideo = /\.(mp4|webm|ogg)$/i.test(file.name);
  const isAudio = /\.(mp3|wav)$/i.test(file.name);
  const isText = /\.(txt|md|json|js|ts|css|html)$/i.test(file.name);

  const fullUrl = `${API_URL}${file.url.replace('/api', '')}`; // Fix url construction if needed, backend returns /uploads/...
  // Actually backend returns /uploads/category/file.
  // We serving uploads statically at /uploads on port 3001.
  // So full url is http://localhost:3001/uploads/...
  
  const resourceUrl = `http://localhost:3001${file.url}`;

  return (
    <Dialog open={!!file} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl w-full h-[80vh] flex flex-col p-0 overflow-hidden bg-black/95 border-none text-white">
        <div className="absolute right-4 top-4 z-50 flex gap-2">
           <a href={resourceUrl} download target="_blank" rel="noreferrer">
             <Button size="icon" variant="ghost" className="text-white hover:bg-white/20 rounded-full">
               <Download className="h-5 w-5" />
             </Button>
           </a>
           <Button size="icon" variant="ghost" className="text-white hover:bg-white/20 rounded-full" onClick={onClose}>
             <X className="h-5 w-5" />
           </Button>
        </div>
        
        <div className="flex-1 flex items-center justify-center overflow-auto p-4 relative">
          {isImage && (
            <img src={resourceUrl} alt={file.name} className="max-w-full max-h-full object-contain" />
          )}
          {isVideo && (
            <video src={resourceUrl} controls className="max-w-full max-h-full" />
          )}
          {isAudio && (
            <audio src={resourceUrl} controls className="w-full max-w-md" />
          )}
          {isPdf && (
            <iframe src={resourceUrl} className="w-full h-full bg-white" />
          )}
          {!isImage && !isVideo && !isAudio && !isPdf && (
            <div className="text-center">
              <div className="text-6xl mb-4">📄</div>
              <h3 className="text-xl font-medium">{file.name}</h3>
              <p className="text-gray-400 mt-2">Preview not available for this format</p>
              <Button className="mt-4" asChild>
                <a href={resourceUrl} download>Download File</a>
              </Button>
            </div>
          )}
        </div>
        <div className="p-4 bg-black/50 backdrop-blur-sm border-t border-white/10">
            <h3 className="font-medium truncate">{file.name}</h3>
            <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(1)} KB</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
