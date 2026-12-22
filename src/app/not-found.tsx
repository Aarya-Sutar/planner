import Link from "next/link";
import { Front } from "@/components/account";
export default function NotFound() { return <Front><h1 className="wide">There is no page here</h1><p className="lead">The address may have changed.</p><div className="btns"><Link className="btn act" href="/">Go to the start</Link></div></Front>; }
