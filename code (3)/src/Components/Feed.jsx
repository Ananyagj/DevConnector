"use client";

import axios from "axios";
import { useEffect, useState } from "react";
import { API_BASE_URL } from "../utils/constants";
import { useDispatch, useSelector } from "react-redux";
import { addFeed, removeUserFromFeed } from "../utils/feedSlice";
import UserCard from "./UserCard";
import { useNavigate } from "react-router-dom";

const Feed = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const feed = useSelector((store) => store.feed);
  const user = useSelector((store) => store.user);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    const getFeed = async () => {
      try {
        setLoading(true);
        const res = await axios.get(API_BASE_URL + "/feed", {
          withCredentials: true,
          params: { page, limit: 10 },
        });

        console.log("FEED RESPONSE:", res.data);

        if (res.data?.users && Array.isArray(res.data.users)) {
          dispatch(addFeed(res.data.users));
        }
      } catch (err) {
        console.error("Feed Error:", err);
      } finally {
        setLoading(false);
      }
    };

    getFeed();
  }, [page]);

  if (!user) return null;
  if (loading) return <h2 className="text-center mt-20">Loading developers...</h2>;

  return (
    <div className="flex flex-col items-center gap-6 my-10 px-4">
      {feed && feed.length > 0 ? (
        <>
          <div className="w-full max-w-2xl">
            {feed.map((person) => (
              <UserCard key={person._id} user={person} />
            ))}
          </div>
          {feed.length === 0 && (
            <h1 className="text-3xl font-bold text-gray-500 mt-20">
              No more developers to discover.
            </h1>
          )}
        </>
      ) : (
        <h1 className="text-3xl font-bold text-gray-500 mt-20">
          No new developers available right now.
        </h1>
      )}
    </div>
  );
};

export default Feed;
