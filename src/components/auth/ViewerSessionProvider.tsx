"use client";

import React, { createContext, useContext } from "react";

interface ViewerSessionValue {
  isSignedIn: boolean;
  isAdmin: boolean;
}

const ViewerSessionContext = createContext<ViewerSessionValue>({
  isSignedIn: false,
  isAdmin: false,
});

export function ViewerSessionProvider({
  value,
  children,
}: {
  value: ViewerSessionValue;
  children: React.ReactNode;
}) {
  return (
    <ViewerSessionContext.Provider value={value}>
      {children}
    </ViewerSessionContext.Provider>
  );
}

export function useViewerSession() {
  return useContext(ViewerSessionContext);
}
