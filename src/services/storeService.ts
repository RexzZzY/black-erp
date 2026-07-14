import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy, getDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface StoreData {
  id?: string;
  project_id: string; // scoped to project
  name: string;
  address: string;
  owner_name: string;
  contact_number: string;
  assigned_agent_uid: string;
  assigned_agent_name: string;
  created_at?: any;
}

const COLLECTION_NAME = 'stores';

/**
 * Fetches all stores for a specific project, ordered by name.
 */
export const getStores = async (projectId: string): Promise<StoreData[]> => {
  const q = query(
    collection(db, COLLECTION_NAME),
    where('project_id', '==', projectId)
  );
  const querySnapshot = await getDocs(q);
  const stores: StoreData[] = [];
  querySnapshot.forEach((doc) => {
    stores.push({
      id: doc.id,
      ...doc.data()
    } as StoreData);
  });
  // Sort in-memory to avoid needing a composite index
  return stores.sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Fetches a single store by ID.
 */
export const getStoreById = async (id: string): Promise<StoreData | null> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return {
      id: docSnap.id,
      ...docSnap.data()
    } as StoreData;
  }
  return null;
};

/**
 * Creates a new store document.
 */
export const createStore = async (storeData: Omit<StoreData, 'id'>): Promise<string> => {
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    ...storeData,
    created_at: new Date()
  });
  return docRef.id;
};

/**
 * Updates an existing store document.
 */
export const updateStore = async (id: string, storeData: Partial<Omit<StoreData, 'id'>>): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await updateDoc(docRef, storeData);
};

/**
 * Deletes a store document.
 */
export const deleteStore = async (id: string): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(docRef);
};
