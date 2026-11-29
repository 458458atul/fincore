'use client';


import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';

export default function DashboardPage() {
  const router = useRouter();
  const { token, logout } = useAuthStore();
  const [account, setAccount] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Agar token nahi hai, toh login pe bhej do
    if (!token) {
      router.push('/login');
      return;
    }

    // Account details fetch karo
    api.get('/accounts/me')
      .then((res) => {
        setAccount(res.data.account);
      })
      .catch((err) => {
        setError(err.response?.data?.error?.message || 'Failed to load account');
        if (err.response?.status === 401) {
          logout();
          router.push('/login');
        }
      })
      .finally(() => setLoading(false));
  }, [token, router, logout]);

  if (loading) return <div className="p-8 text-center text-black">Loading dashboard...</div>;

  return (
    <div className="min-h-screen bg-gray-100 text-black">
      {/* Top Navbar */}
      <nav className="bg-white shadow px-6 py-4 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-blue-600">FinCore</h1>
        <button onClick={logout} className="text-red-600 font-medium hover:underline">
          Logout
        </button>
      </nav>

      <div className="max-w-4xl mx-auto mt-8 p-4">
        <div className="bg-red-100 text-red-700 p-3 rounded mb-6 text-center font-semibold">
          ⚠️ SIMULATED ENVIRONMENT — No real funds. Do not use real credentials.
        </div>

        {error && <div className="bg-red-200 p-4 rounded mb-4">{error}</div>}

        {account ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Wallet Card */}
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-lg text-gray-600">Total Balance</h2>
              <p className="text-4xl font-bold text-blue-600 mt-2">
                ₹{account.wallet?.balance || '0.00'}
              </p>
              <p className="text-sm text-gray-500 mt-4">
                Account: {account.accountNumber} (INR)
              </p>
            </div>

            {/* Quick Actions */}
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-lg text-gray-600 mb-4">Quick Actions</h2>
              <div className="space-y-3">
                <Link href="/dashboard/transfer" className="block w-full text-center bg-blue-600 text-white py-2 rounded hover:bg-blue-700">
  Transfer Money
</Link>
                <Link href="/dashboard/history" className="block w-full text-center bg-gray-200 text-gray-800 py-2 rounded hover:bg-gray-300">
  View Statement
</Link>
<Link href="/dashboard/beneficiaries" className="block w-full text-center bg-gray-200 text-gray-800 py-2 rounded hover:bg-gray-300 mt-3">
  Manage Beneficiaries
</Link>
<Link href="/dashboard/disputes" className="block w-full text-center bg-red-100 text-red-700 py-2 rounded hover:bg-red-200 mt-3 font-medium">
  Raise a Dispute
</Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center mt-10">
            <p>No account found. Please create one via the API or wait for the setup.</p>
          </div>
        )}
      </div>
    </div>
  );
}