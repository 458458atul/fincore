'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';

export default function TransferPage() {
  const router = useRouter();
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    setLoading(true);

    try {
      // Idempotency key generate kar rahe hain (timestamp use karke)
      const idempotencyKey = `web-txn-${Date.now()}`;

      const response = await api.post('/transfers', {
        toAccountId,
        amount: parseFloat(amount),
        idempotencyKey,
      });

      setStatus({ type: 'success', message: 'Transfer successful! Redirecting...' });
      
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);

    } catch (err: any) {
      setStatus({ 
        type: 'error', 
        message: err.response?.data?.error?.message || 'Transfer failed' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 text-black p-8">
      <div className="max-w-md mx-auto bg-white p-6 rounded-lg shadow-md mt-10">
        <h1 className="text-2xl font-bold mb-6">Transfer Money</h1>

        {status.message && (
          <div className={`p-3 rounded mb-4 text-sm ${status.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {status.message}
          </div>
        )}

        <form onSubmit={handleTransfer} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Receiver Account ID (UUID)
            </label>
            <input
              type="text"
              value={toAccountId}
              onChange={(e) => setToAccountId(e.target.value)}
              required
              placeholder="e.g. 4178e90e-ded0-..."
              className="w-full px-3 py-2 border rounded-md text-black font-mono text-sm"
            />
            <p className="text-xs text-gray-500 mt-1">Ask the receiver for their Account ID</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              min="1"
              step="0.01"
              placeholder="100.00"
              className="w-full px-3 py-2 border rounded-md text-black"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="w-1/2 bg-gray-300 text-gray-800 py-2 rounded-md hover:bg-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-1/2 bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Money'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}