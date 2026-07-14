import { collection, getDocs, addDoc, serverTimestamp, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface ProjectData {
  id?: string;
  name: string;
  created_by: string;
  created_at?: any;
}

const COLLECTION_NAME = 'projects';

/**
 * Fetches all ERP projects/stores.
 */
export const getProjects = async (): Promise<ProjectData[]> => {
  const q = query(collection(db, COLLECTION_NAME), orderBy('name', 'asc'));
  const querySnapshot = await getDocs(q);
  const projects: ProjectData[] = [];
  querySnapshot.forEach((doc) => {
    projects.push({
      id: doc.id,
      ...doc.data()
    } as ProjectData);
  });
  return projects;
};

/**
 * Creates a new project document in Firestore.
 */
export const createProject = async (name: string, email: string): Promise<string> => {
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    name,
    created_by: email,
    created_at: serverTimestamp()
  });
  return docRef.id;
};

/**
 * Deletes a project document by ID.
 */
export const deleteProject = async (id: string): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(docRef);
};
