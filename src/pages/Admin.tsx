import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Sidebar } from "@/components/Sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { UploadModal } from "@/components/UploadModal";
import { Trash2, FolderPlus, ArrowRightLeft, LogOut } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import axios from "axios";
import { Label } from "@/components/ui/label";

export default function AdminDashboard() {
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [files, setFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [_, setLocation] = useLocation();

  // Move File State
  const [moveFile, setMoveFile] = useState<any | null>(null);
  const [targetCategory, setTargetCategory] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLocation("/admin/login");
      return;
    }
    fetchCategories();
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      fetchFiles(selectedCategory);
    } else if (categories.length > 0) {
      setSelectedCategory("public"); // Default to public for review
    }
  }, [categories, selectedCategory]);

  const fetchCategories = async () => {
    try {
      const res = await api.get("/categories");
      setCategories(res.data);
      // Ensure 'public' is in the list or separate? Backend logic handles it.
    } catch (err) {
      console.error(err);
      if (axios.isAxiosError(err) && err.response?.status === 401) {
          setLocation("/admin/login");
      }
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

  const handleCreateCategory = async () => {
    if (!newCategory) return;
    try {
      await api.post("/categories", { name: newCategory });
      toast.success("Category created");
      setNewCategory("");
      fetchCategories();
    } catch (err) {
      toast.error("Failed to create category");
    }
  };

  const handleDeleteCategory = async (cat: string) => {
    if (!confirm(`Delete category "${cat}" and all its files?`)) return;
    try {
      await api.delete(`/categories/${cat}`);
      toast.success("Category deleted");
      if (selectedCategory === cat) setSelectedCategory(null);
      fetchCategories();
    } catch (err) {
      toast.error("Failed to delete category");
    }
  };

  const handleDeleteFile = async (filename: string) => {
    if (!confirm(`Delete file "${filename}"?`)) return;
    try {
      await api.delete(`/files/${selectedCategory}/${filename}`);
      toast.success("File deleted");
      fetchFiles(selectedCategory!);
    } catch (err) {
      toast.error("Failed to delete file");
    }
  };

  const handleMoveFile = async () => {
    if (!moveFile || !targetCategory) return;
    try {
      await api.post("/files/move", {
        filename: moveFile.name,
        currentCategory: selectedCategory,
        targetCategory
      });
      toast.success("File moved");
      setMoveFile(null);
      fetchFiles(selectedCategory!);
    } catch (err) {
      toast.error("Failed to move file");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setLocation("/");
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar 
        categories={categories} 
        currentCategory={selectedCategory} 
        onSelectCategory={setSelectedCategory}
        isAdmin={true}
      />
      
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b flex items-center justify-between px-6 bg-card">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold">Admin Dashboard</h2>
            <div className="h-6 w-px bg-border mx-2" />
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <FolderPlus className="mr-2 h-4 w-4" /> New Category
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create Category</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">Name</Label>
                    <Input id="name" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="col-span-3" />
                  </div>
                </div>
                <Button onClick={handleCreateCategory}>Create</Button>
              </DialogContent>
            </Dialog>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground mr-4">Logged in as Admin</span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" /> Logout
            </Button>
          </div>
        </header>

        <div className="p-6 border-b bg-muted/30 flex justify-between items-center">
            <h3 className="text-xl font-medium flex items-center gap-2">
                Managing: <span className="text-primary font-bold">{selectedCategory}</span>
            </h3>
            <div className="flex gap-2">
                {selectedCategory && selectedCategory !== 'public' && (
                    <Button variant="destructive" size="sm" onClick={() => handleDeleteCategory(selectedCategory)}>
                        <Trash2 className="mr-2 h-4 w-4" /> Delete Category
                    </Button>
                )}
                <UploadModal 
                    isAdmin={true} 
                    categories={categories} 
                    defaultCategory={selectedCategory || "public"} 
                    onUploadSuccess={() => selectedCategory && fetchFiles(selectedCategory)}
                />
            </div>
        </div>

        <main className="flex-1 overflow-auto p-6">
            {loading ? (
                <div className="flex justify-center p-8">Loading...</div>
            ) : files.length === 0 ? (
                <div className="text-center text-muted-foreground p-8">No files in this category.</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {files.map((file) => (
                        <Card key={file.name} className="group">
                            <CardContent className="p-4 flex items-center gap-4">
                                <div className="h-10 w-10 bg-muted rounded flex items-center justify-center text-xs font-bold text-muted-foreground uppercase">
                                    {file.name.split('.').pop()}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate" title={file.name}>{file.name}</p>
                                    <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(0)} KB</p>
                                </div>
                            </CardContent>
                            <CardFooter className="bg-muted/30 px-4 py-2 flex justify-end gap-2">
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="secondary" size="icon" className="h-8 w-8" onClick={() => setMoveFile(file)}>
                                            <ArrowRightLeft className="h-4 w-4" />
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Move File</DialogTitle>
                                        </DialogHeader>
                                        <div className="py-4">
                                            <Label>Select Target Category</Label>
                                            <select 
                                                className="w-full mt-2 p-2 border rounded"
                                                value={targetCategory}
                                                onChange={(e) => setTargetCategory(e.target.value)}
                                            >
                                                <option value="">Select...</option>
                                                {categories.filter(c => c !== selectedCategory).map(c => (
                                                    <option key={c} value={c}>{c}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <Button onClick={handleMoveFile}>Move</Button>
                                    </DialogContent>
                                </Dialog>
                                <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => handleDeleteFile(file.name)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </main>
      </div>
    </div>
  );
}
