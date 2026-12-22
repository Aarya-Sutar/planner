"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useToday } from "@/components/board"; import { PageHead } from "@/components/pagehead"; import { WidgetGrid } from "@/widgets/grid";
function Custom() { const id = useSearchParams().get("id"), p = useToday().pages.find(x => x.id === id); return p ? <><PageHead title={p.title} /><WidgetGrid pageId={p.id} /></> : <PageHead title="That page is not here" note="It may have been removed on another device." />; }
export default function Page() { return <Suspense><Custom /></Suspense>; }
