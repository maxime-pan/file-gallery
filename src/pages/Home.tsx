import { useState, useEffect } from "react";
import { Sidebar } from "@/components/Sidebar";
import { UploadModal } from "@/components/UploadModal";
import { PreviewModal } from "@/components/PreviewModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { FileText, Image as ImageIcon, Film, Music, MoreVertical, Search, File } from "lucide-react";
import api from "@/lib/api";
import { useLocation } from "wouter";
import uploadHero from "@/assets/upload-hero.jpg";
import emptyState from "@/assets/empty-state.jpg";

export default function Home() {
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [files, setFiles] = useState<any[]>([]);
  const [previewFile, setPreviewFile] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [_, setLocation] = useLocation();

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      fetchFiles(selectedCategory);
    } else if (categories.length > 0) {
      // Don't auto-select if we want to show a "Welcome" state? 
      // User says "left column category... right column list files". 
      // Auto select first category is good UX.
      setSelectedCategory(categories[0]);
    }
  }, [categories, selectedCategory]);

  const fetchCategories = async () => {
    try {
      const res = await api.get("/categories");
      setCategories(res.data);
      if (!selectedCategory && res.data.length > 0) {
        setSelectedCategory(res.data[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFiles = async (category: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/files/${category}`);
      setFiles(res.data);
    } catch (err) {
      console.error(err);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredFiles = files.filter(f => 
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  const getFileIcon = (name: string) => {
    if (/\.(jpg|jpeg|png|gif|webp)$/i.test(name)) return <ImageIcon className="h-8 w-8 text-blue-500" />;
    if (/\.(mp4|webm)$/i.test(name)) return <Film className="h-8 w-8 text-purple-500" />;
    if (/\.(mp3|wav)$/i.test(name)) return <Music className="h-8 w-8 text-green-500" />;
    return <FileText className="h-8 w-8 text-gray-400" />;
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar 
        categories={categories} 
        currentCategory={selectedCategory} 
        onSelectCategory={setSelectedCategory} 
      />
      
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b flex items-center justify-between px-6 bg-card/50 backdrop-blur-sm z-10">
          <div className="flex items-center gap-4 flex-1">
            <h2 className="text-lg font-semibold truncate">
              {selectedCategory ? selectedCategory : "Select a Category"}
            </h2>
            <div className="relative max-w-xs w-full ml-4">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search files..." 
                className="pl-8 bg-muted/50 border-none" 
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
             <UploadModal onUploadSuccess={() => selectedCategory && fetchFiles(selectedCategory)} />
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 bg-muted/20">
            {!selectedCategory ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                    <p>Select a category to view files</p>
                </div>
            ) : loading ? (
                <div className="flex items-center justify-center h-full">
                    <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
                </div>
            ) : filteredFiles.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center">
                    <img src={emptyState} alt="No files" className="w-64 opacity-80 mb-4 mix-blend-multiply dark:mix-blend-normal" />
                    <h3 className="text-lg font-medium text-foreground">No files found</h3>
                    <p className="text-muted-foreground">This category is empty.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {filteredFiles.map((file) => (
                        <Card 
                            key={file.name} 
                            className="group hover:shadow-md transition-all cursor-pointer border-transparent hover:border-border/50 active:scale-[0.98]"
                            onClick={() => setPreviewFile(file)}
                        >
                            <CardContent className="p-6 flex flex-col items-center justify-center aspect-square">
                                {getFileIcon(file.name)}
                            </CardContent>
                            <CardFooter className="px-3 py-2 bg-muted/30 border-t text-xs flex justify-between items-center">
                                <span className="truncate font-medium max-w-[120px]" title={file.name}>{file.name}</span>
                                <span className="text-muted-foreground whitespace-nowrap">{(file.size / 1024).toFixed(0)} KB</span>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </main>
      </div>

      <PreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
