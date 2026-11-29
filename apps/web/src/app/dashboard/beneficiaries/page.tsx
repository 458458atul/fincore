'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';

export default function BeneficiariesPage() {
  const router = useRouter();
  const [beneficiaries, setBeneficiaries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form State
  const [name, setName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankCode, setBankCode] = useState('HDFC0001');
  const [formLoading, setFormLoading] = useState(false);

  const fetchBeneficiaries = async () => {
    try {
      const res = await api.get('/beneficiaries');
      setBeneficiaries(res.data.beneficiaries);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBeneficiaries();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setError('');

    try {
      await api.post('/beneficiaries', { name, accountNumber, bankCode });
      // Reset form
      setName('');
      setAccountNumber('');
      // Refresh list
      await fetchBeneficiaries();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to add beneficiary');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/beneficiaries/${id}`);
      await fetchBeneficiaries();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to delete');
    }
  };

  if (loading) return <div className="p-8 text-center text-black">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-100 text-black p-8">
      <div className="max-w-4xl mx-auto mt-10">
        
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">My Beneficiaries</h1>
          <button onClick={() => router.push('/dashboard')} className="text-blue-600 hover:underline">
            Back to Dashboard
          </button>
        </div>

        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">{error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Add Form */}
          <div className="bg-white p-6 rounded-lg shadow-md md:col-span-1 h-fit">
            <h2 className="text-lg font-semibold mb-4">Add New</h2>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-sm text-gray-700">Name</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full border rounded p-2 text-sm" />
              </div>
              <div>
                <label className="text-sm text-gray-700">Account Number</label>
                <input type="text" required value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="w-full border rounded p-2 text-sm" />
              </div>
              <div>
                <label className="text-sm text-gray-700">Bank Code</label>
                <input type="text" required value={bankCode} onChange={(e) => setBankCode(e.target.value)} className="w-full border rounded p-2 text-sm" />
              </div>
              <button type="submit" disabled={formLoading} className="w-full bg-blue-600 text-white py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50">
                {formLoading ? 'Adding...' : 'Add Beneficiary'}
              </button>
            </form>
          </div>

          {/* List */}
          <div className="bg-white p-6 rounded-lg shadow-md md:col-span-2">
            <h2 className="text-lg font-semibold mb-4">Saved Payees</h2>
            {beneficiaries.length === 0 ? (
              <p className="text-gray-500 text-sm">No beneficiaries added yet.</p>
            ) : (
              <ul className="space-y-3">
                {beneficiaries.map((b) => (
                  <li key={b.id} className="flex justify-between items-center border-b pb-2">
                    <div>
                      <p className="font-medium">{b.name}</p>
                      <p className="text-xs text-gray-500">{b.accountNumber} | {b.bankCode}</p>
                    </div>
                    <button onClick={() => handleDelete(b.id)} className="text-red-500 hover:text-red-700 text-sm font-medium">
                      Delete
                    </button>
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