import { collection, getDocs, addDoc, serverTimestamp, query, orderBy, deleteDoc, doc, where, or } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface ProjectData {
  id?: string;
  name: string;
  created_by: string;
  created_by_uid?: string;
  created_at?: any;
}

const COLLECTION_NAME = 'projects';

/**
 * Fetches ERP projects/stores created by the current user.
 */
export const getProjects = async (email?: string, uid?: string): Promise<ProjectData[]> => {
  if (!email && !uid) return [];
  
  let q;
  if (email && uid) {
    q = query(
      collection(db, COLLECTION_NAME),
      or(
        where('created_by_uid', '==', uid),
        where('created_by', '==', email)
      )
    );
  } else if (uid) {
    q = query(collection(db, COLLECTION_NAME), where('created_by_uid', '==', uid));
  } else {
    q = query(collection(db, COLLECTION_NAME), where('created_by', '==', email));
  }

  const querySnapshot = await getDocs(q);
  const projects: ProjectData[] = [];
  querySnapshot.forEach((doc) => {
    projects.push({
      id: doc.id,
      ...doc.data()
    } as ProjectData);
  });
  // Sort in-memory to avoid needing composite indexes on created_by/created_by_uid and name
  return projects.sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Creates a new project document in Firestore.
 */
export const createProject = async (name: string, email: string, uid: string): Promise<string> => {
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    name,
    created_by: email,
    created_by_uid: uid,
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
