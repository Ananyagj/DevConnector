import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from "../utils/constants";
import { useDispatch } from "react-redux";
import { addUser } from "../utils/userSlice";

const ProtectedRoute = ({ children }) => {
  const user = useSelector((store) => store.user);
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  useEffect(() => {
    if (user) {
      // User already in Redux
      setLoading(false);
      return;
    }

    // Try to fetch user from backend
    const fetchUser = async () => {
      try {
        const res = await axios.get(API_BASE_URL + "/profile/view", {
          withCredentials: true,
        });
        dispatch(addUser(res.data));
        setLoading(false);
      } catch (err) {
        // Not logged in
        setLoading(false);
      }
    };

    fetchUser();
  }, [user, dispatch]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-xl text-gray-400">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
