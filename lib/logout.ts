"use client";

import { signOut } from "next-auth/react";

export async function logout(destination: "/" | "/login" = "/") {
  await signOut({ redirect: false, redirectTo: destination });
  window.location.replace(destination);
}
