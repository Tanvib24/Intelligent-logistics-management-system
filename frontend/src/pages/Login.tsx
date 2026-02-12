import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package } from 'lucide-react';
import { authService } from '../services/auth.service';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';

export const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const authData = await authService.login({ email, password });
      console.log('Login successful, token saved');
      console.log('Token in localStorage:', localStorage.getItem('token')?.substring(0, 20));
      console.log('Token in sessionStorage:', sessionStorage.getItem('token')?.substring(0, 20));
      
      // Small delay to ensure storage is committed
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Force a page reload to ensure App.tsx picks up the new user state
      window.location.href = '/';
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center p-4 sm:p-6">
          <div className="flex justify-center mb-3 sm:mb-4">
            <div className="bg-primary p-3 sm:p-4 rounded-full shadow-lg">
              <Package className="h-8 w-8 sm:h-10 sm:w-10 text-text-dark" />
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text">MSME Logistics</h1>
          <p className="text-sm sm:text-base text-text-muted mt-2">Sign in to your account</p>
        </CardHeader>
        
        <CardContent className="p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-900/30 border border-red-500/50 text-red-200 px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-sm animate-slideUp">
                {error}
              </div>
            )}
            
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="text-sm sm:text-base"
            />
            
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              className="text-sm sm:text-base"
            />
            
            <Button
              type="submit"
              className="w-full text-sm sm:text-base py-2 sm:py-3"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>
          
          <div className="mt-4 sm:mt-6 text-center">
            <p className="text-xs sm:text-sm text-text-muted">
              Need help? Contact your administrator
            </p>
          </div>
        </CardContent>
      </Card>
      
      <div className="absolute bottom-4 text-center w-full">
        <p className="text-xs text-text-muted">© 2024 MSME Logistics Platform</p>
      </div>
    </div>
  );
};
