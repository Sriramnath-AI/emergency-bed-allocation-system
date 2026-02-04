import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "admin" | "patient";
  redirectTo?: string;
}

export default function ProtectedRoute({
  children,
  requiredRole,
  redirectTo = "/"
}: ProtectedRouteProps) {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const snap = await getDoc(doc(db, "users", user.uid));
          if (snap.exists()) {
            const role = snap.data().role;
            setIsAuthenticated(true);
            setUserRole(role);

            // If a specific role is required and user doesn't have it, redirect
            if (requiredRole && role !== requiredRole) {
              navigate(redirectTo, { replace: true });
              return;
            }
          } else {
            // User document doesn't exist, redirect to login
            setIsAuthenticated(false);
            setUserRole(null);
            navigate(redirectTo, { replace: true });
          }
        } catch (error) {
          console.error("Error fetching user role:", error);
          setIsAuthenticated(false);
          setUserRole(null);
          navigate(redirectTo, { replace: true });
        }
      } else {
        // User not authenticated, redirect to login
        setIsAuthenticated(false);
        setUserRole(null);
        navigate(redirectTo, { replace: true });
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [navigate, requiredRole, redirectTo]);

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-xl font-semibold text-gray-700">Verifying access...</p>
        </div>
      </div>
    );
  }

  // If user is authenticated and has the required role (or no role required), show children
  if (isAuthenticated && (!requiredRole || userRole === requiredRole)) {
    return <>{children}</>;
  }

  // If user doesn't have access, show access denied (this shouldn't normally be reached due to redirect)
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center max-w-md mx-auto p-6">
        <div className="mb-4">
          <svg className="mx-auto h-16 w-16 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-gray-600 mb-4">
          You don't have permission to access this page.
        </p>
        <button
          onClick={() => navigate(redirectTo, { replace: true })}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition duration-200"
        >
          Go to Login
        </button>
      </div>
    </div>
  );
}