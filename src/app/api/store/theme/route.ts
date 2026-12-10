import { NextResponse } from "next/server"; import { db } from "@/lib/db";
export const dynamic="force-dynamic";
export async function GET(){try{const t=await db.themeSetting.findFirst({where:{published:true},orderBy:{updatedAt:"desc"}});return NextResponse.json(t?.config||{}, {headers:{"Cache-Control":"no-store"}});}catch{return NextResponse.json({}, {status:200});}}
