import { createSlice } from "@reduxjs/toolkit";

const uiSlice = createSlice({
  name: "ui",
  initialState: {
    loading: false,
    toast: {
      show: false,
      message: "",
      type: "info", // info, success, error, warning
    },
  },
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    showToast: (state, action) => {
      state.toast = {
        show: true,
        message: action.payload.message,
        type: action.payload.type || "info",
      };
    },
    hideToast: (state) => {
      state.toast.show = false;
    },
  },
});

export const { setLoading, showToast, hideToast } = uiSlice.actions;
export default uiSlice.reducer;
