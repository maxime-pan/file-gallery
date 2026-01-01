import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, Loader2, FileUp } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";

interface UploadModalProps {
  onUploadSuccess?: () => void;
  defaultCategory?: string;
  isAdmin?: boolean;
  categories?: string[];
}

export function UploadModal({ onUploadSuccess, defaultCategory, isAdmin, categories }: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState(defaultCategory || "public");
  const [uploading, setUploading] = useState(false);
  const [open, setOpen] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    if (isAdmin) {
        formData.append("category", category);
    }

    setUploading(true);
    try {
      await api.post("/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("File uploaded successfully");
      setFile(null);
      setOpen(false);
      onUploadSuccess?.();
    } catch (error) {
      toast.error("Upload failed");
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Upload className="h-4 w-4" />
          {isAdmin ? "Upload File" : "Upload to Public"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isAdmin ? "Upload File" : "Public Upload"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid w-full gap-2">
            <Label htmlFor="file">File</Label>
            <div className="flex items-center gap-2 border p-2 rounded-md bg-muted/50 border-dashed">
                <FileUp className="h-6 w-6 text-muted-foreground" />
                <Input 
                    id="file" 
                    type="file" 
                    onChange={(e) => setFile(e.target.files?.[0] || null)} 
                    className="border-0 bg-transparent file:bg-transparent file:border-0 file:text-sm file:font-medium p-0 h-auto"
                />
            </div>
          </div>
          
          {isAdmin && categories && (
             <div className="grid w-full gap-2">
                <Label htmlFor="category">Target Category</Label>
                <select 
                    id="category"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                >
                    <option value="public">public</option>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
             </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!file || uploading}>
              {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Upload
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
