import AppLoading from '../components/loading/AppLoading';
import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';

const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, sessionLoaded, user, token } = useSelector((state) => state.user);

  if (!sessionLoaded) return <AppLoading label="Recuperando tu sesión" />;

  if (isAuthenticated && user && token) {
    const isPosSession = token === localStorage.getItem("POS_TOKEN");
    const isAdmin = !isPosSession && ["admin", "superadmin"].includes(user.role);
    return <Navigate to={isAdmin ? "/admin/dashboard" : "/inicio"} replace />;
  }

  return children;
};

export default PublicOnlyRoute;
