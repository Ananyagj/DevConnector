import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./userSlice";
import feedReducer from "./feedSlice";
import connectionReducer from "./connectionSlice";
import requestReducer from "./requestSlice";
import messageReducer from "./messageSlice";
import notificationReducer from "./notificationSlice";
import uiReducer from "./uiSlice";

const appStore = configureStore({
  reducer: {
    user: userReducer,
    feed: feedReducer,
    connection: connectionReducer,
    request: requestReducer,
    messages: messageReducer,
    notifications: notificationReducer,
    ui: uiReducer,
  },
});

export default appStore;
