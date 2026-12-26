import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ProviderOrgSummary = {
  id: string;
  name: string;
  memberRole: string;
};

export type ThemeMode = "light" | "dark";

export interface ProviderState {
  organizationId: string;
  organizations: ProviderOrgSummary[];
  unreadNotifications: number;
  theme: ThemeMode;
}

function initialTheme(): ThemeMode {
  try {
    return localStorage.getItem("cloudpilot-theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

const initialState: ProviderState = {
  organizationId: "",
  organizations: [],
  unreadNotifications: 0,
  theme: initialTheme(),
};

const providerSlice = createSlice({
  name: "provider",
  initialState,
  reducers: {
    setProviderOrganizations(state, action: PayloadAction<ProviderOrgSummary[]>) {
      state.organizations = action.payload;
    },
    selectProviderOrganization(state, action: PayloadAction<string>) {
      state.organizationId = action.payload;
    },
    clearProviderOrganization(state) {
      state.organizationId = "";
    },
    setUnreadNotifications(state, action: PayloadAction<number>) {
      state.unreadNotifications = Math.max(0, action.payload);
    },
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
    },
    toggleThemeMode(state) {
      state.theme = state.theme === "dark" ? "light" : "dark";
    },
  },
});

export const {
  setProviderOrganizations,
  selectProviderOrganization,
  clearProviderOrganization,
  setUnreadNotifications,
  setThemeMode,
  toggleThemeMode,
} = providerSlice.actions;

export const providerReducer = providerSlice.reducer;
