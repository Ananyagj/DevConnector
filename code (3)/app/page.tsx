"use client";

import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Provider } from "react-redux";

import appStore from "../src/utils/appStore";
import Body from "../src/Components/Body";
import Login from "../src/Components/Login";
import Signup from "../src/Components/Signup";
import Profile from "../src/Components/Profile";
import Feed from "../src/Components/Feed";

export default function Page() {
  return (
    <Provider store={appStore}>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route element={<Body />}>
            <Route path="/" element={<Navigate to="/feed" replace />} />
            <Route path="/feed" element={<Feed />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Routes>
      </Router>
    </Provider>
  );
}