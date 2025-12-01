"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  FolderOpen,
  Save,
  FileDown,
  FileUp,
  Trash2,
  MoreVertical,
  Plus,
  Clock,
  Film,
  ChevronDown,
  HardDrive,
  Database
} from "lucide-react";
import useProjectStore, { SavedProject } from "../store/use-project-store";

// Simple time ago function to avoid date-fns dependency
const formatTimeAgo = (timestamp: number): string => {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months > 1 ? "s" : ""} ago`;
};

interface ProjectManagerProps {
  onSave: () => any; // Returns the current project data
  onLoad: (data: any) => void; // Loads project data
  projectName: string;
  setProjectName: (name: string) => void;
}

// Type declarations for File System Access API
declare global {
  interface Window {
    showSaveFilePicker?: (options?: {
      suggestedName?: string;
      types?: Array<{
        description: string;
        accept: Record<string, string[]>;
      }>;
    }) => Promise<FileSystemFileHandle>;
    showOpenFilePicker?: (options?: {
      types?: Array<{
        description: string;
        accept: Record<string, string[]>;
      }>;
      multiple?: boolean;
    }) => Promise<FileSystemFileHandle[]>;
  }
}

export const ProjectManager = ({
  onSave,
  onLoad,
  projectName,
  setProjectName
}: ProjectManagerProps) => {
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [loadDialogOpen, setLoadDialogOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState(projectName);
  const [saveLocation, setSaveLocation] = useState<"browser" | "file">("browser");
  const [lastSavedPath, setLastSavedPath] = useState<string | null>(null);

  const {
    projects,
    saveProject,
    loadProject,
    deleteProject,
    updateProject,
    currentProjectId,
    setCurrentProjectId,
    exportProject,
    importProject,
    autoSave
  } = useProjectStore();

  const sortedProjects = projects.sort((a, b) => b.updatedAt - a.updatedAt);

  // Check if File System Access API is supported
  const isFileSystemSupported = typeof window !== "undefined" && "showSaveFilePicker" in window;

  const handleSaveToFile = async () => {
    const data = onSave();
    const projectData = {
      name: newProjectName || "Untitled Project",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      data
    };
    const json = JSON.stringify(projectData, null, 2);

    if (isFileSystemSupported && window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: `${newProjectName || "project"}.apexproj`,
          types: [
            {
              description: "Apex Editor Project",
              accept: {
                "application/json": [".apexproj", ".json"]
              }
            }
          ]
        });

        const writable = await handle.createWritable();
        await writable.write(json);
        await writable.close();

        setLastSavedPath(handle.name);
        setProjectName(newProjectName || "Untitled Project");
        setSaveDialogOpen(false);
      } catch (err: any) {
        if (err.name !== "AbortError") {
          console.error("Error saving file:", err);
          // Fallback to download
          downloadFile(json, `${newProjectName || "project"}.apexproj`);
        }
      }
    } else {
      // Fallback for browsers without File System Access API
      downloadFile(json, `${newProjectName || "project"}.apexproj`);
      setSaveDialogOpen(false);
    }
  };

  const downloadFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToBrowser = () => {
    const data = onSave();
    const id = saveProject(newProjectName || "Untitled Project", data);
    setProjectName(newProjectName || "Untitled Project");
    setSaveDialogOpen(false);
  };

  const handleSaveExisting = () => {
    if (currentProjectId) {
      const data = onSave();
      updateProject(currentProjectId, { data, name: projectName });
    } else {
      setSaveDialogOpen(true);
    }
  };

  const handleLoadFromFile = async () => {
    if (isFileSystemSupported && window.showOpenFilePicker) {
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [
            {
              description: "Apex Editor Project",
              accept: {
                "application/json": [".apexproj", ".json"]
              }
            }
          ],
          multiple: false
        });

        const file = await handle.getFile();
        const text = await file.text();
        const projectData = JSON.parse(text);

        if (projectData.data) {
          onLoad(projectData.data);
          setProjectName(projectData.name || file.name.replace(/\.(apexproj|json)$/, ""));
          setLastSavedPath(file.name);
        }
        setLoadDialogOpen(false);
      } catch (err: any) {
        if (err.name !== "AbortError") {
          console.error("Error opening file:", err);
          // Fallback to input
          openFileInput();
        }
      }
    } else {
      openFileInput();
    }
  };

  const openFileInput = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".apexproj,.json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const text = await file.text();
        try {
          const projectData = JSON.parse(text);
          if (projectData.data) {
            onLoad(projectData.data);
            setProjectName(projectData.name || file.name.replace(/\.(apexproj|json)$/, ""));
          } else {
            // Old format - data is the root object
            onLoad(projectData);
            setProjectName(file.name.replace(/\.(apexproj|json)$/, ""));
          }
          setLoadDialogOpen(false);
        } catch (err) {
          console.error("Error parsing project file:", err);
        }
      }
    };
    input.click();
  };

  const handleLoadProject = (project: SavedProject) => {
    onLoad(project.data);
    setProjectName(project.name);
    setCurrentProjectId(project.id);
    setLoadDialogOpen(false);
  };

  const handleDeleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this project?")) {
      deleteProject(id);
    }
  };

  const handleExport = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const project = projects.find((p) => p.id === id);
    if (project) {
      const projectData = {
        name: project.name,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        data: project.data
      };
      const json = JSON.stringify(projectData, null, 2);
      downloadFile(json, `${project.name}.apexproj`);
    }
  };

  const handleImport = () => {
    openFileInput();
  };

  // Auto-save every 2 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentProjectId) {
        const data = onSave();
        autoSave(data);
      }
    }, 2 * 60 * 1000);

    return () => clearInterval(interval);
  }, [currentProjectId, onSave, autoSave]);

  return (
    <div className="flex items-center gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <Film className="w-4 h-4" />
            <span className="hidden md:inline text-xs">Project</span>
            <ChevronDown className="w-3 h-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuItem onClick={() => setSaveDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Save as New
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={handleSaveExisting}
            disabled={!currentProjectId}
          >
            <Save className="w-4 h-4 mr-2" />
            Save
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setLoadDialogOpen(true)}>
            <FolderOpen className="w-4 h-4 mr-2" />
            Open Project
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleImport}>
            <FileUp className="w-4 h-4 mr-2" />
            Import Project
          </DropdownMenuItem>
          {currentProjectId && (
            <DropdownMenuItem
              onClick={(e) => handleExport(currentProjectId, e as any)}
            >
              <FileDown className="w-4 h-4 mr-2" />
              Export Project
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Save Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-[450px] bg-sidebar">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Save className="w-5 h-5 text-violet-400" />
              Save Project
            </DialogTitle>
            <DialogDescription>
              Save your project to continue working on it later.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Project Name</Label>
              <Input
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Enter project name"
              />
            </div>

            <div className="space-y-2">
              <Label>Save Location</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSaveLocation("file")}
                  className={`
                    flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all
                    ${saveLocation === "file"
                      ? "border-violet-500 bg-violet-500/10"
                      : "border-border/50 hover:border-border hover:bg-white/5"
                    }
                  `}
                >
                  <HardDrive className={`w-6 h-6 ${saveLocation === "file" ? "text-violet-400" : "text-muted-foreground"}`} />
                  <div className="text-center">
                    <p className="text-sm font-medium">Local File</p>
                    <p className="text-xs text-muted-foreground">Choose save location</p>
                  </div>
                </button>

                <button
                  onClick={() => setSaveLocation("browser")}
                  className={`
                    flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all
                    ${saveLocation === "browser"
                      ? "border-violet-500 bg-violet-500/10"
                      : "border-border/50 hover:border-border hover:bg-white/5"
                    }
                  `}
                >
                  <Database className={`w-6 h-6 ${saveLocation === "browser" ? "text-violet-400" : "text-muted-foreground"}`} />
                  <div className="text-center">
                    <p className="text-sm font-medium">Browser Storage</p>
                    <p className="text-xs text-muted-foreground">Quick access locally</p>
                  </div>
                </button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {saveLocation === "file"
                  ? "A file picker will open to choose where to save your project file (.apexproj)"
                  : "Project will be stored in your browser's local storage for quick access"
                }
              </p>
            </div>

            {lastSavedPath && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-background/50 rounded-lg p-2">
                <FolderOpen className="w-4 h-4" />
                <span>Last saved: {lastSavedPath}</span>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={saveLocation === "file" ? handleSaveToFile : handleSaveToBrowser}
              className="bg-gradient-to-r from-violet-600 to-pink-600"
            >
              <Save className="w-4 h-4 mr-2" />
              {saveLocation === "file" ? "Choose Location & Save" : "Save to Browser"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Load Dialog */}
      <Dialog open={loadDialogOpen} onOpenChange={setLoadDialogOpen}>
        <DialogContent className="sm:max-w-[600px] bg-sidebar">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-violet-400" />
              Open Project
            </DialogTitle>
            <DialogDescription>
              Select a project to continue working on.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-[400px] pr-4">
            {sortedProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-12">
                <FolderOpen className="w-12 h-12 mb-4 opacity-50" />
                <p className="text-sm">No saved projects yet</p>
                <p className="text-xs mt-1">Save a project to see it here</p>
              </div>
            ) : (
              <div className="space-y-2">
                {sortedProjects.map((project) => (
                  <div
                    key={project.id}
                    onClick={() => handleLoadProject(project)}
                    className={`
                      flex items-center justify-between p-3 rounded-lg border cursor-pointer
                      transition-all hover:bg-white/5
                      ${
                        currentProjectId === project.id
                          ? "border-violet-500/50 bg-violet-500/10"
                          : "border-border/50 hover:border-border"
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-violet-500/20 to-pink-500/20 rounded-lg flex items-center justify-center">
                        <Film className="w-6 h-6 text-violet-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{project.name}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTimeAgo(project.updatedAt)}
                        </p>
                      </div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => handleExport(project.id, e as any)}
                        >
                          <FileDown className="w-4 h-4 mr-2" />
                          Export
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={(e) => handleDeleteProject(project.id, e as any)}
                          className="text-destructive"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <DialogFooter>
            <Button variant="outline" onClick={() => setLoadDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="outline" onClick={handleImport}>
              <FileUp className="w-4 h-4 mr-2" />
              Import from File
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProjectManager;
