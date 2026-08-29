"use client";

import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

const Body = () => {
  return (
    <div>
      <Navbar />
      <div className="pt-20">
        <Outlet /> {/* Render Feed or any protected page */}
      </div>
      <Footer />
    </div>
  );
};

export default Body;
