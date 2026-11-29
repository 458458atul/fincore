'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';

export default function DisputesPage() {
  const router = useRouter();
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form State
  const [transactionId, setTransactionId] = useState('');
  const [reason, setReason] = useState('Unauthorized charge');
  const [description, setDescription] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const fetchDisputes = async () => {
    try {
      const res = await api.get('/disputes');
      setDisputes(res.data.disputes);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load disputes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, []);

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setError('');

    try {
      await api.post('/disputes', { 
        transactionId, 
        reason, 
        description 
      });
      // Reset form
      setTransactionId('');
      setDescription('');
      // Refresh list
      await fetchDisputes();
    } catch (err: any) {
      const validationError = err.response?.data?.error?.details?.[0]?.message;
      const genericError = err.response?.data?.error?.message;
      setError(validationError || genericError || 'Failed to raise dispute');
    } finally {
      setFormLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-black">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-100 text-black p-8">
      <div className="max-w-5xl mx-auto mt-10">
        
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">My Disputes</h1>
          <button onClick={() => router.push('/dashboard')} className="text-blue-600 hover:underline">
            Back to Dashboard
          </button>
        </div>

        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">{error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Form */}
          <div className="bg-white p-6 rounded-lg shadow-md md:col-span-1 h-fit">
            <h2 className="text-lg font-semibold mb-4">Raise a Dispute</h2>
            <form onSubmit={handleRaiseDispute} className="space-y-3">
              <div>
                <label className="text-sm text-gray-700">Transaction ID</label>
                <input type="text" required value={transactionId} onChange={(e) => setTransactionId(e.target.value)} className="w-full border rounded p-2 text-sm font-mono" placeholder="Paste UUID here" />
                <p className="text-xs text-gray-500 mt-1">Copy ID from history page</p>
              </div>
              <div>
                <label className="text-sm text-gray-700">Reason</label>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full border rounded p-2 text-sm bg-white">
                  <option value="Unauthorized charge">Unauthorized charge</option>
                  <option value="Goods not received">Goods not received</option>
                  <option value="Duplicate charge">Duplicate charge</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-700">Description</label>
                <textarea required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border rounded p-2 text-sm h-20" placeholder="Explain your issue..." />
              </div>
              <button type="submit" disabled={formLoading} className="w-full bg-red-600 text-white py-2 rounded text-sm hover:bg-red-700 disabled:opacity-50">
                {formLoading ? 'Submitting...' : 'Raise Dispute'}
              </button>
            </form>
          </div>

          {/* List */}
          <div className="bg-white p-6 rounded-lg shadow-md md:col-span-2">
            <h2 className="text-lg font-semibold mb-4">Previous Complaints</h2>
            {disputes.length === 0 ? (
              <p className="text-gray-500 text-sm">No disputes raised yet.</p>
            ) : (
              <ul className="space-y-4">
                {disputes.map((d) => (
                  <li key={d.id} className="border-b pb-3 last:border-0">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-sm">{d.reason}</p>
                        <p className="text-xs text-gray-600 mt-1">{d.description}</p>
                        <p className="text-xs text-gray-400 mt-2 font-mono">Txn: {d.transactionId}</p>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${d.status === 'resolved' ? 'bg-green-100 text-green-700' : d.status === 'open' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>
                        {d.status.toUpperCase()}
                      </span>
                    </div>
                    {d.resolution && (
                      <p className="text-xs text-green-600 mt-2 font-medium">Resolution: {d.resolution}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}