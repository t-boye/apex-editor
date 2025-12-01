import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface SavedProject {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  thumbnail?: string;
  data: any; // The actual project data
}

interface ProjectStore {
  projects: SavedProject[];
  currentProjectId: string | null;
  autoSaveEnabled: boolean;
  lastAutoSave: number | null;

  // Actions
  saveProject: (name: string, data: any, thumbnail?: string) => string;
  loadProject: (id: string) => SavedProject | null;
  deleteProject: (id: string) => void;
  updateProject: (id: string, data: Partial<SavedProject>) => void;
  setCurrentProjectId: (id: string | null) => void;
  setAutoSaveEnabled: (enabled: boolean) => void;
  autoSave: (data: any) => void;
  getProjects: () => SavedProject[];
  exportProject: (id: string) => string | null;
  importProject: (jsonString: string) => string | null;
}

const generateId = () => `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const useProjectStore = create<ProjectStore>()(
  persist(
    (set, get) => ({
      projects: [],
      currentProjectId: null,
      autoSaveEnabled: true,
      lastAutoSave: null,

      saveProject: (name, data, thumbnail) => {
        const id = generateId();
        const now = Date.now();
        const project: SavedProject = {
          id,
          name,
          createdAt: now,
          updatedAt: now,
          thumbnail,
          data
        };

        set((state) => ({
          projects: [...state.projects, project],
          currentProjectId: id,
          lastAutoSave: now
        }));

        return id;
      },

      loadProject: (id) => {
        const { projects } = get();
        return projects.find((p) => p.id === id) || null;
      },

      deleteProject: (id) => {
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
          currentProjectId: state.currentProjectId === id ? null : state.currentProjectId
        }));
      },

      updateProject: (id, data) => {
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id
              ? { ...p, ...data, updatedAt: Date.now() }
              : p
          ),
          lastAutoSave: Date.now()
        }));
      },

      setCurrentProjectId: (id) => {
        set({ currentProjectId: id });
      },

      setAutoSaveEnabled: (enabled) => {
        set({ autoSaveEnabled: enabled });
      },

      autoSave: (data) => {
        const { currentProjectId, autoSaveEnabled, projects } = get();
        if (!autoSaveEnabled || !currentProjectId) return;

        const project = projects.find((p) => p.id === currentProjectId);
        if (project) {
          set((state) => ({
            projects: state.projects.map((p) =>
              p.id === currentProjectId
                ? { ...p, data, updatedAt: Date.now() }
                : p
            ),
            lastAutoSave: Date.now()
          }));
        }
      },

      getProjects: () => {
        return get().projects.sort((a, b) => b.updatedAt - a.updatedAt);
      },

      exportProject: (id) => {
        const project = get().projects.find((p) => p.id === id);
        if (!project) return null;
        return JSON.stringify(project, null, 2);
      },

      importProject: (jsonString) => {
        try {
          const project = JSON.parse(jsonString) as SavedProject;
          const newId = generateId();
          const now = Date.now();

          const newProject: SavedProject = {
            ...project,
            id: newId,
            createdAt: now,
            updatedAt: now,
            name: `${project.name} (Imported)`
          };

          set((state) => ({
            projects: [...state.projects, newProject],
            currentProjectId: newId
          }));

          return newId;
        } catch (error) {
          console.error("Failed to import project:", error);
          return null;
        }
      }
    }),
    {
      name: "apex-editor-projects",
      partialize: (state) => ({
        projects: state.projects,
        autoSaveEnabled: state.autoSaveEnabled
      })
    }
  )
);

export default useProjectStore;
