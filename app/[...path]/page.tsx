import { Suspense } from "react";
import { Workspace } from "@/components/workspace";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/current-user";

async function RoutePage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const me = await currentUser();
  if ((path[0] === "login" || path[0] === "register") && me) redirect("/dashboard");
  return <Workspace me={me} />;
}

export default function Page({ params }: { params: Promise<{ path: string[] }> }) {
  return (
    <Suspense fallback={<p className="loading">Ładowanie…</p>}>
      <RoutePage params={params} />
    </Suspense>
  );
}
