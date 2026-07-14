import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, getDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface CustomerData {
  id?: string;
  project_id: string; // scoped to project
  name: string;
  address: string;
  owner_name: string;
  contact_number: string;
  created_at?: any;
}

const COLLECTION_NAME = 'customers';

/**
 * Fetches all customers for a specific project, ordered by name.
 */
export const getCustomers = async (projectId: string): Promise<CustomerData[]> => {
  const q = query(
    collection(db, COLLECTION_NAME),
    where('project_id', '==', projectId)
  );
  const querySnapshot = await getDocs(q);
  const customers: CustomerData[] = [];
  querySnapshot.forEach((doc) => {
    customers.push({
      id: doc.id,
      ...doc.data()
    } as CustomerData);
  });
  // Sort in-memory
  return customers.sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Fetches a single customer by ID.
 */
export const getCustomerById = async (id: string): Promise<CustomerData | null> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return {
      id: docSnap.id,
      ...docSnap.data()
    } as CustomerData;
  }
  return null;
};

/**
 * Creates a new customer document.
 */
export const createCustomer = async (customerData: Omit<CustomerData, 'id'>): Promise<string> => {
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    ...customerData,
    created_at: new Date()
  });
  return docRef.id;
};

/**
 * Updates an existing customer document.
 */
export const updateCustomer = async (id: string, customerData: Partial<Omit<CustomerData, 'id'>>): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await updateDoc(docRef, customerData);
};

/**
 * Deletes a customer document.
 */
export const deleteCustomer = async (id: string): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(docRef);
};
