import { NextResponse } from "next/server"; import { guard,safely } from "@/lib/apiAuth"; import { db } from "@/lib/db";
export const dynamic="force-dynamic";
export async function GET(req:Request){const g=await guard(req);if(g.res)return g.res;return safely(async()=>NextResponse.json(await db.product.findMany({where:{status:"ACTIVE"},orderBy:{title:"asc"},take:1000,select:{id:true,title:true,handle:true}})));}
