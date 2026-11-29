'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';

export default function OpsDisputesPage() {
  const router = useRouter();
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  const fetchDisputes = async () => {
    try {
      const res = await api.get('/disputes');
      setDisputes(res.data.disputes);
    } catch (err: any) {
      if (err.response?.status === 403) {
        setError('Access Denied: You are not an Operations Agent.');
      } else {
        setError(err.response?.data?.error?.message || 'Failed to load disputes');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, []);

  const handleResolve = async (id: string) => {
    setActionLoading(id);
    setError('');
    try {
      await api.patch(`/disputes/${id}`, {
        status: 'resolved',
        resolution: 'Investigated and refunded by Support Agent',
      });
      await fetchDisputes(); // Refresh list
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to resolve');
    } finally {
      setActionLoading('');
    }
  };

  if (loading) return <div className="p-8 text-center text-black">Loading operations dashboard...</div>;

  return (
    <div className="min-h-screen bg-gray-100 text-black p-8">
      <div className="max-w-5xl mx-auto mt-10">
        
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-blue-700">Operations Dashboard</h1>
            <p className="text-sm text-gray-500">Manage customer disputes</p>
          </div>
          <button onClick={() => router.push('/dashboard')} className="text-gray-600 hover:underline">
            Back to Home
          </button>
        </div>

        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm font-semibold">{error}</div>}

        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {disputes.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No disputes found in the system.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-200 border-b">
                    <th className="p-3 font-semibold text-sm">Customer Email</th>
                    <th className="p-3 font-semibold text-sm">Transaction ID</th>
                    <th className="p-3 font-semibold text-sm">Reason</th>
                    <th className="p-3 font-semibold text-sm">Status</th>
                    <th className="p-3 font-semibold text-sm">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {disputes.map((d) => (
                    <tr key={d.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 text-sm font-medium">{d.user?.email || 'N/A'}</td>
                      <td className="p-3 text-xs font-mono text-gray-500">{d.transactionId}</td>
                      <td className="p-3 text-sm">{d.reason}</td>
                      <td className="p-3 text-sm">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${d.status === 'resolved' ? 'bg-green-100 text-green-700' : d.status === 'open' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>
                          {d.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-3 text-sm">
                        {d.status === 'open' ? (
                          <button 
                            onClick={() => handleResolve(d.id)}
                            disabled={actionLoading === d.id}
                            className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700 disabled:opacity-50"
                          >
                            {actionLoading === d.id ? 'Resolving...' : 'Resolve'}
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">No action needed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}