import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  const handleGoHome = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center space-y-6">
        <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center mx-auto">
          <span className="text-4xl font-bold text-blue-600">404</span>
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-slate-900">Page Not Found</h1>
          <p className="text-xl text-slate-600">The page you're looking for doesn't exist.</p>
        </div>
        <Button 
          onClick={handleGoHome}
          className="bg-blue-600 hover:bg-blue-700 px-8 py-3"
        >
          {user ? 'Return to Dashboard' : 'Return to Home'}
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
