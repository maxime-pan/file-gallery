import { Link, useLocation } from 'wouter';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Folder, FolderOpen, LogIn, Upload, Shield } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '@/lib/api';

interface SidebarProps {
  categories: string[];
  currentCategory: string | null;
  onSelectCategory: (cat: string) => void;
  isAdmin?: boolean;
}

export function Sidebar({ categories, currentCategory, onSelectCategory, isAdmin }: SidebarProps) {
  return (
    <div className="w-64 border-r bg-sidebar h-full flex flex-col">
      <div className="p-4 border-b flex items-center gap-2 font-bold text-xl tracking-tight">
        <div className="w-8 h-8 bg-primary text-primary-foreground flex items-center justify-center">
          FG
        </div>
        File Gallery
      </div>
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-1">
          <h4 className="mb-2 text-xs font-semibold uppercase text-muted-foreground tracking-wider">
            Categories
          </h4>
          {categories.length === 0 ? (
            <div className="text-sm text-muted-foreground italic px-2">No categories</div>
          ) : (
            categories.map((cat) => (
              <Button
                key={cat}
                variant={currentCategory === cat ? 'secondary' : 'ghost'}
                className={cn('w-full justify-start', currentCategory === cat && 'font-medium')}
                onClick={() => onSelectCategory(cat)}
              >
                {currentCategory === cat ? (
                  <FolderOpen className="mr-2 h-4 w-4 text-primary" />
                ) : (
                  <Folder className="mr-2 h-4 w-4" />
                )}
                {cat}
              </Button>
            ))
          )}
        </div>
      </ScrollArea>
      <div className="p-4 border-t space-y-2">
        {isAdmin ? (
           <Link href="/admin/dashboard">
             <Button variant="outline" className="w-full justify-start">
               <Shield className="mr-2 h-4 w-4" /> Dashboard
             </Button>
           </Link>
        ) : (
           <Link href="/admin/login">
             <Button variant="ghost" className="w-full justify-start text-muted-foreground">
               <LogIn className="mr-2 h-4 w-4" /> Admin Login
             </Button>
           </Link>
        )}
      </div>
    </div>
  );
}
