import React from 'react';
import { auth, googleProvider } from '../firebase'; // Import from step 3
import { signInWithPopup } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

const Login = () => {
    const navigate = useNavigate();

    const handleLogin = async () => {
        try {
            await signInWithPopup(auth, googleProvider);
            // Login successful! Send them to the Admin Dashboard
            navigate('/admin');
        } catch (error) {
            console.error("Login failed:", error);
            alert("Login failed. Please try again.");
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md text-center">

                {/* Logo */}
                <div className="flex justify-center mb-6">
                    <div className="bg-indigo-100 p-3 rounded-full">
                        <Sparkles className="h-8 w-8 text-indigo-600" />
                    </div>
                </div>

                <h1 className="text-2xl font-bold text-gray-900 mb-2">Admin Access</h1>
                <p className="text-gray-500 mb-8">Please sign in to manage events.</p>

                {/* Google Button */}
                <button
                    onClick={handleLogin}
                    className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 text-gray-700 font-medium py-3 px-4 rounded-lg hover:bg-gray-50 transition-all shadow-sm"
                >
                    <img
                        src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                        alt="Google"
                        className="w-5 h-5"
                    />
                    Sign in with Google
                </button>

                <button
                    onClick={() => navigate('/')}
                    className="mt-6 text-sm text-gray-400 hover:text-gray-600 underline"
                >
                    Back to Home
                </button>

            </div>
        </div>
    );
};

export default Login;