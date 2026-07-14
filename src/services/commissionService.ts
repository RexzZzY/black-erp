import { collection, doc, getDocs, updateDoc, writeBatch, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface CommissionData {
  id?: string;
  project_id: string; // scoped to workspace/project
  agent_id: string;
  agent_name: string;
  invoice_id: string; // back reference to invoice
  invoice_no: string;
  amount: number;
  status: 'PAYABLE' | 'PAID';
  paid_at?: any; // timestamp when paid
  created_at?: any; // timestamp when invoice recorded
}

const COLLECTION_NAME = 'commissions';

/**
 * Fetches all commission records for a specific project.
 */
export const getCommissions = async (projectId: string): Promise<CommissionData[]> => {
  const q = query(
    collection(db, COLLECTION_NAME),
    where('project_id', '==', projectId)
  );
  const querySnapshot = await getDocs(q);
  const commissions: CommissionData[] = [];
  querySnapshot.forEach((doc) => {
    commissions.push({
      id: doc.id,
      ...doc.data()
    } as CommissionData);
  });
  // Sort by created_at desc (in-memory to avoid needing composite index)
  return commissions.sort((a, b) => {
    const timeA = a.created_at?.seconds || 0;
    const timeB = b.created_at?.seconds || 0;
    return timeB - timeA;
  });
};

/**
 * Fetches all commission records for a specific agent under a project.
 */
export const getCommissionsForAgent = async (projectId: string, agentId: string): Promise<CommissionData[]> => {
  const q = query(
    collection(db, COLLECTION_NAME),
    where('project_id', '==', projectId),
    where('agent_id', '==', agentId)
  );
  const querySnapshot = await getDocs(q);
  const commissions: CommissionData[] = [];
  querySnapshot.forEach((doc) => {
    commissions.push({
      id: doc.id,
      ...doc.data()
    } as CommissionData);
  });
  // Sort in-memory by created_at desc
  return commissions.sort((a, b) => {
    const timeA = a.created_at?.seconds || 0;
    const timeB = b.created_at?.seconds || 0;
    return timeB - timeA;
  });
};

/**
 * Marks a single commission record as PAID.
 */
export const payCommission = async (commissionId: string): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, commissionId);
  await updateDoc(docRef, {
    status: 'PAID',
    paid_at: serverTimestamp()
  });
};

/**
 * Marks all pending (PAYABLE) commissions for an agent as PAID.
 */
export const payAllPendingCommissionsForAgent = async (projectId: string, agentId: string): Promise<void> => {
  const commissions = await getCommissionsForAgent(projectId, agentId);
  const pending = commissions.filter(c => c.status === 'PAYABLE');
  if (pending.length === 0) return;

  const batch = writeBatch(db);
  pending.forEach(item => {
    if (item.id) {
      const docRef = doc(db, COLLECTION_NAME, item.id);
      batch.update(docRef, {
        status: 'PAID',
        paid_at: serverTimestamp()
      });
    }
  });

  await batch.commit();
};
