import { NextResponse } from "next/server"; import { z } from "zod"; import { guard,safely } from "@/lib/apiAuth"; import { db } from "@/lib/db";
const input=z.object({name:z.string().trim().min(2).max(80),postcodes:z.array(z.string().trim().min(1).max(12)).min(1).max(100),pricePence:z.number().int().min(0).max(100000),freeOverPence:z.number().int().min(0).nullable().optional(),enabled:z.boolean().default(true),position:z.number().int().default(0)});
export const dynamic="force-dynamic";
export async function GET(req:Request){const g=await guard(req);if(g.res)return g.res;return safely(async()=>NextResponse.json(await db.deliveryZone.findMany({orderBy:{position:"asc"}})));}
export async function POST(req:Request){const g=await guard(req,["OWNER","ADMIN"]);if(g.res)return g.res;return safely(async()=>NextResponse.json(await db.deliveryZone.create({data:input.parse(await req.json())}),{status:201}));}
