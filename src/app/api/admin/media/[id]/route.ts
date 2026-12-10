import { NextResponse } from "next/server";
import { fail, guard, safely } from "@/lib/apiAuth";
import { db } from "@/lib/db";
import { cleanupMedia } from "@/lib/products/service";

/** Deletes an uploaded file only if nothing uses it (used for abandoned uploads). */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params;
  const g = await guard(req); if (g.res) return g.res;
  return safely(async () => {
    const m = await db.media.findUnique({ where: { id: params.id }, include: { _count: { select: { productImages: true, variantImages: true, blogCovers: true } } } });
    if (!m) return fail("File not found.", 404);
    if (m._count.productImages + m._count.variantImages + m._count.blogCovers > 0) return fail("This file is still used by a product or blog post.", 409);
    await cleanupMedia([params.id]);
    return NextResponse.json({ ok: true });
  });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params; const g = await guard(req); if (g.res) return g.res;
  const { z } = await import("zod");
  return safely(async () => NextResponse.json(await db.media.update({ where: { id }, data: z.object({ alt: z.string().max(300).nullable().optional(), folderId: z.string().nullable().optional() }).parse(await req.json()) })));
}
