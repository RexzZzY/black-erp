'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { getProjects, createProject as apiCreateProject, ProjectData } from '@/services/projectService';

interface ProjectContextType {
  activeProject: ProjectData | null;
  projects: ProjectData[];
  selectProject: (project: ProjectData | null) => void;
  createProject: (name: string) => Promise<string>;
  loading: boolean;
  refreshProjects: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType>({
  activeProject: null,
  projects: [],
  selectProject: () => {},
  createProject: async () => '',
  loading: true,
  refreshProjects: async () => {},
});

export const useProject = () => useContext(ProjectContext);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [activeProject, setActiveProject] = useState<ProjectData | null>(null);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshProjects = async () => {
    if (!user) return;
    try {
      const list = await getProjects(user.email || undefined, user.uid);
      setProjects(list);
      
      // Try to recover active project from localStorage if it's in the list
      const storedProjId = localStorage.getItem('active_project_id');
      if (storedProjId) {
        const found = list.find((p) => p.id === storedProjId);
        if (found) {
          setActiveProject(found);
        } else {
          setActiveProject(null);
          localStorage.removeItem('active_project_id');
        }
      }
    } catch (err) {
      console.error('Error fetching projects in context:', err);
    }
  };

  useEffect(() => {
    if (user) {
      setLoading(true);
      refreshProjects().finally(() => setLoading(false));
    } else {
      setActiveProject(null);
      setProjects([]);
      localStorage.removeItem('active_project_id');
      setLoading(false);
    }
  }, [user]);

  const selectProject = (project: ProjectData | null) => {
    setActiveProject(project);
    if (project && project.id) {
      localStorage.setItem('active_project_id', project.id);
    } else {
      localStorage.removeItem('active_project_id');
    }
  };

  const createProject = async (name: string): Promise<string> => {
    if (!user || !user.email) throw new Error('Authentication required.');
    const projectId = await apiCreateProject(name, user.email, user.uid);
    await refreshProjects();
    
    // Auto-select the newly created project
    const newProj = { id: projectId, name, created_by: user.email, created_by_uid: user.uid };
    selectProject(newProj);
    
    return projectId;
  };

  return (
    <ProjectContext.Provider
      value={{
        activeProject,
        projects,
        selectProject,
        createProject,
        loading,
        refreshProjects,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};
