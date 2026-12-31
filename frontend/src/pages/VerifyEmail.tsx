import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { API_URL } from '@/config/api';

export default function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token');
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
        !token ? 'error' : 'loading'
    );
    const [message, setMessage] = useState(
        !token ? 'This verification link is incomplete or expired.' : ''
    );
    const verificationAttempted = useRef(false);

    useEffect(() => {
        if (!token) {
            return;
        }

        // Prevent double execution in React Strict Mode
        if (verificationAttempted.current) {
            return;
        }
        verificationAttempted.current = true;

        const verifyEmail = async () => {
            try {
                const response = await fetch(`${API_URL}/users/verify-email/${token}`);
                const data = await response.json();

                // Check for success - either response.ok OR data.success
                if (data.success === true) {
                    setStatus('success');
                    setMessage(data.message || 'Email verified successfully!');
                    setTimeout(() => navigate('/login'), 3000);
                } else {
                    setStatus('error');
                    setMessage(data.message || 'Verification failed. Please try again.');
                }
            } catch (err) {
                console.error('Verification error:', err);
                setStatus('error');
                setMessage(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
            }
        };

        verifyEmail();
    }, [token, navigate]);

    return (
        <div className="min-h-screen bg-[#FAF5EE] dark:bg-[#12100E] flex items-center justify-center p-4 transition-colors duration-300">
            <Card className="w-full max-w-md p-8 shadow-xl text-center bg-white dark:bg-[#1A1715] border-[#E8DCC8] dark:border-gray-800 rounded-2xl">
                <picture className="mx-auto mb-5 block w-fit">
                    <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                    <img
                        src="/images/vedika-logo-dark.jpg"
                        alt="VEDIKA Ayurveda"
                        className="h-14 w-14 rounded-full object-cover ring-2 ring-[#C69745]/60 shadow"
                    />
                </picture>
                {status === 'loading' && (
                    <>
                        <Loader2 className="h-12 w-12 animate-spin text-[#87322A] dark:text-[#E2BE74] mx-auto mb-4" />
                        <h1 className="text-2xl font-bold text-[#191614] dark:text-white mb-2" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>Verifying Email</h1>
                        <p className="text-sm text-[#5C4E42] dark:text-white/60">Please wait while we verify your email address...</p>
                    </>
                )}

                {status === 'success' && (
                    <>
                        <CheckCircle className="h-14 w-14 text-emerald-600 dark:text-emerald-400 mx-auto mb-4" />
                        <h1 className="text-2xl font-bold text-[#191614] dark:text-white mb-2" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>Email Verified!</h1>
                        <p className="text-sm text-[#5C4E42] dark:text-white/60 mb-6">{message}</p>
                        <p className="text-xs text-[#8C7B6B] dark:text-white/50 mb-4">Redirecting to sign in shortly...</p>
                        <Button
                            className="w-full min-h-[48px] bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl font-semibold"
                            onClick={() => navigate('/login')}
                        >
                            Sign In Now
                        </Button>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <XCircle className="h-14 w-14 text-red-600 dark:text-red-400 mx-auto mb-4" />
                        <h1 className="text-2xl font-bold text-[#191614] dark:text-white mb-2" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>Verification Failed</h1>
                        <p className="text-sm text-[#5C4E42] dark:text-white/60 mb-6">{message}</p>
                        <div className="space-y-3">
                            <Button
                                className="w-full min-h-[48px] bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl font-semibold"
                                onClick={() => navigate('/login')}
                            >
                                Go to Sign In
                            </Button>
                            <Link
                                to="/signup"
                                className="block text-sm text-[#87322A] dark:text-[#E2BE74] hover:underline font-medium"
                            >
                                Create a new account
                            </Link>
                        </div>
                    </>
                )}
            </Card>
        </div>
    );
}
