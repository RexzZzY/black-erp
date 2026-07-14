'use client';

import React, { useEffect, useState } from 'react';
import { getDealers, createDealer, DealerData } from '@/services/dealerService';
import { useAuth } from '@/context/AuthContext';

export default function DealersPage() {
  const { user } = useAuth();
  const [dealers, setDealers] = useState<DealerData[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDealersList = async () => {
    setLoading(true);
    try {
      const list = await getDealers();
      setDealers(list);
    } catch (err) {
      console.error('Error fetching dealers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDealersList();
  }, []);

  const handleAddDealer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    if (!storeName || !ownerName || !contactNumber || !address) {
      setFormError('All fields are required.');
      setSubmitting(false);
      return;
    }

    try {
      const agentName = user?.displayName || user?.email?.split('@')[0] || 'Unknown Agent';
      
      await createDealer({
        name: storeName.toUpperCase(),
        owner_name: ownerName,
        contact_number: contactNumber,
        address: address,
        assigned_agent_uid: user?.uid || '',
        assigned_agent_name: agentName
      });

      // Clear Form & Close
      setStoreName('');
      setOwnerName('');
      setContactNumber('');
      setAddress('');
      setShowForm(false);
      
      // Refresh list
      await fetchDealersList();
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || 'Failed to save store record.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDealers = dealers.filter(dealer => 
    dealer.name.toLowerCase().includes(search.toLowerCase()) ||
    dealer.owner_name.toLowerCase().includes(search.toLowerCase()) ||
    dealer.address.toLowerCase().includes(search.toLowerCase()) ||
    dealer.assigned_agent_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px dashed #333',
        paddingBottom: '15px',
        marginBottom: '30px'
      }}>
        <h1 style={{ margin: 0, textTransform: 'uppercase', color: '#00ffcc', fontSize: '1.5rem', letterSpacing: '0.05em' }}>
          DEALER_DIRECTORY // STORES
        </h1>
        <button 
          onClick={() => setShowForm(!showForm)}
          style={{
            background: 'var(--focus-bg)',
            color: '#00ffcc',
            border: '1px solid #00ffcc',
            padding: '8px 16px',
            fontFamily: 'monospace',
            cursor: 'pointer',
            textTransform: 'uppercase',
            fontSize: '0.85rem'
          }}
        >
          {showForm ? '[Close Panel]' : '[+ Register Store]'}
        </button>
      </div>

      {/* Register Store Form Drawer */}
      {showForm && (
        <div style={{
          border: '1px solid #00ffcc',
          background: '#000',
          padding: '25px',
          borderRadius: '4px',
          marginBottom: '30px',
          boxShadow: '0 4px 20px rgba(0, 255, 204, 0.15)'
        }}>
          <h2 style={{ fontSize: '1.1rem', color: '#00ffcc', textTransform: 'uppercase', marginTop: 0, marginBottom: '20px', letterSpacing: '0.05em' }}>
            ADD_NEW_DEALER_STORE
          </h2>
          
          {formError && (
            <div style={{ color: 'var(--error-color)', marginBottom: '15px', fontSize: '0.85rem' }}>
              ERR: {formError}
            </div>
          )}

          <form onSubmit={handleAddDealer} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="input-group">
              <label>Store / Customer Name</label>
              <input 
                type="text" 
                className="input-control" 
                value={storeName} 
                onChange={(e) => setStoreName(e.target.value)} 
                placeholder="e.g. NISRIN STORES"
                autoComplete="off"
                required
              />
            </div>

            <div className="input-group">
              <label>Owner Name</label>
              <input 
                type="text" 
                className="input-control" 
                value={ownerName} 
                onChange={(e) => setOwnerName(e.target.value)} 
                placeholder="e.g. M. Nisrin"
                autoComplete="off"
                required
              />
            </div>

            <div className="input-group">
              <label>Contact Number</label>
              <input 
                type="text" 
                className="input-control" 
                value={contactNumber} 
                onChange={(e) => setContactNumber(e.target.value)} 
                placeholder="e.g. +94 77 123 4567"
                autoComplete="off"
                required
              />
            </div>

            <div className="input-group">
              <label>Full Address</label>
              <input 
                type="text" 
                className="input-control" 
                value={address} 
                onChange={(e) => setAddress(e.target.value)} 
                placeholder="e.g. No. 45, Galle Road, Colombo 03"
                autoComplete="off"
                required
              />
            </div>

            <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
              <button 
                type="submit" 
                disabled={submitting}
                style={{
                  background: '#00ffcc',
                  color: '#0d0d0d',
                  border: 'none',
                  padding: '10px 24px',
                  fontFamily: 'monospace',
                  fontWeight: 'bold',
                  cursor: submitting ? 'wait' : 'pointer',
                  textTransform: 'uppercase',
                  borderRadius: '2px'
                }}
              >
                {submitting ? 'RECORDING...' : 'COMMIT_RECORD'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div style={{ marginBottom: '30px' }}>
        <input 
          type="text" 
          className="input-control" 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          placeholder="SEARCH STORE, OWNER, ADDRESS OR AGENT..." 
          style={{ width: '100%' }}
        />
      </div>

      {/* Directory Table */}
      <div style={{
        border: '1px solid #333',
        background: '#000',
        padding: '20px',
        borderRadius: '4px'
      }}>
        {loading ? (
          <div style={{ fontFamily: 'monospace', color: '#888' }}>[SCANNING_DIRECTORY...]</div>
        ) : filteredDealers.length === 0 ? (
          <div style={{ color: '#666', fontStyle: 'italic', padding: '10px 0' }}>
            No matching dealer records found.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #333', color: '#888', textTransform: 'uppercase' }}>
                <th style={{ textAlign: 'left', padding: '12px' }}>STORE NAME</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>OWNER</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>CONTACT</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>ADDRESS</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>AGENT</th>
              </tr>
            </thead>
            <tbody>
              {filteredDealers.map((dealer) => (
                <tr key={dealer.id} style={{ borderBottom: '1px solid #151515', color: '#f2f2f2' }}>
                  <td style={{ padding: '12px', color: '#00ffcc', fontWeight: 'bold' }}>{dealer.name}</td>
                  <td style={{ padding: '12px' }}>{dealer.owner_name}</td>
                  <td style={{ padding: '12px', fontFamily: 'monospace' }}>{dealer.contact_number}</td>
                  <td style={{ padding: '12px', color: '#aaa' }}>{dealer.address}</td>
                  <td style={{ padding: '12px', color: '#ffff33' }}>{dealer.assigned_agent_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
