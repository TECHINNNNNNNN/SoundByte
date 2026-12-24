import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getSubscriptionStatus } from '../../services/stripe';
import { waitForPro } from '../../utils/waitForPro/waitForPro';

const hasPro = async () => (await getSubscriptionStatus()).hasSubscription;
const pause = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const [state, setState] = useState<'waiting' | 'on' | 'late'>('waiting');

  useEffect(() => {
    const page = new AbortController();
    waitForPro(hasPro, pause, page.signal).then(on => {
      if (!page.signal.aborted) setState(on ? 'on' : 'late');
    });
    return () => page.abort();
  }, []);

  useEffect(() => {
    if (state !== 'on') return;
    toast.success('Payment successful! Your Pro subscription is now active. 🎉');

    // Redirect to profile after 3 seconds
    const timer = setTimeout(() => navigate('/profile'), 3000);
    return () => clearTimeout(timer);
  }, [state, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full text-center p-8" role="status">
        {state === 'waiting' && (
          <>
            <div className="mx-auto mb-4 h-16 w-16 rounded-full border-4 border-gray-200 border-t-green-500 animate-spin" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Switching on Pro...
            </h1>
            <p className="text-gray-600">
              This usually takes a few seconds.
            </p>
          </>
        )}

        {state === 'on' && (
          <>
            <div className="mb-4">
              <svg
                className="mx-auto h-16 w-16 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Payment Successful!
            </h1>
            <p className="text-gray-600 mb-4">
              Your Pro subscription is now active.
            </p>
            <p className="text-sm text-gray-500">
              Redirecting to your profile...
            </p>
          </>
        )}

        {state === 'late' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Almost there
            </h1>
            <p className="text-gray-600 mb-4">
              This is taking longer than usual. Your profile will show Pro as soon as
              Stripe confirms your payment. You don't need to pay again.
            </p>
            <Link to="/profile" className="text-green-600 font-semibold hover:underline">
              Go to your profile
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
