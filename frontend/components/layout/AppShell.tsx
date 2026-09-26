"use client";

import React from "react";
import { StateCommandShell } from "../state-command/StateCommandShell";

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <StateCommandShell>{children}</StateCommandShell>;
};
