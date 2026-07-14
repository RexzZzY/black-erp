import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface DealerData {
  id?: string;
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
 * Fetches all stores/dealers ordered by name.
 */
export const getDealers = async (): Promise<DealerData[]> => {
  const q = query(collection(db, COLLECTION_NAME), orderBy('name', 'asc'));
  const querySnapshot = await getDocs(q);
  const dealers: DealerData[] = [];
  querySnapshot.forEach((doc) => {
    dealers.push({
      id: doc.id,
      ...doc.data()
    } as DealerData);
  });
  return dealers;
};

/**
 * Fetches a single store by ID.
 */
export const getDealerById = async (id: string): Promise<DealerData | null> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return {
      id: docSnap.id,
      ...docSnap.data()
    } as DealerData;
  }
  return null;
};

/**
 * Creates a new store/dealer document.
 */
export const createDealer = async (dealerData: Omit<DealerData, 'id'>): Promise<string> => {
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    ...dealerData,
    created_at: new Date()
  });
  return docRef.id;
};

/**
 * Updates an existing store/dealer document.
 */
export const updateDealer = async (id: string, dealerData: Partial<Omit<DealerData, 'id'>>): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await updateDoc(docRef, dealerData);
};

/**
 * Deletes a store/dealer document.
 */
export const deleteDealer = async (id: string): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(docRef);
};
