import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, getDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface AgentData {
  id?: string;
  project_id: string; // scoped to project
  name: string;
  email: string;
  contact_number: string;
  created_at?: any;
}

const COLLECTION_NAME = 'sales_agents';

/**
 * Fetches all agents for a specific project, ordered by name.
 */
export const getAgents = async (projectId: string): Promise<AgentData[]> => {
  const q = query(
    collection(db, COLLECTION_NAME),
    where('project_id', '==', projectId)
  );
  const querySnapshot = await getDocs(q);
  const agents: AgentData[] = [];
  querySnapshot.forEach((doc) => {
    agents.push({
      id: doc.id,
      ...doc.data()
    } as AgentData);
  });
  // Sort in-memory
  return agents.sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Fetches a single agent by ID.
 */
export const getAgentById = async (id: string): Promise<AgentData | null> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return {
      id: docSnap.id,
      ...docSnap.data()
    } as AgentData;
  }
  return null;
};

/**
 * Creates a new agent document.
 */
export const createAgent = async (agentData: Omit<AgentData, 'id'>): Promise<string> => {
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    ...agentData,
    created_at: new Date()
  });
  return docRef.id;
};

/**
 * Updates an existing agent document.
 */
export const updateAgent = async (id: string, agentData: Partial<Omit<AgentData, 'id'>>): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await updateDoc(docRef, agentData);
};

/**
 * Deletes an agent document.
 */
export const deleteAgent = async (id: string): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(docRef);
};
