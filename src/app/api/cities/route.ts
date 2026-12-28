import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/server/access";
import { nearestCity, searchCities } from "@/lib/server/cities";

/** Recherche d'une ville par son nom. */
export async function GET(request: NextRequest) {
  const { response } = await requireUser();
  if (response) return response;
  return NextResponse.json({ cities: searchCities((request.nextUrl.searchParams.get("q") ?? "").slice(0, 80)) });
}

/** Ville la plus proche d'une position. En POST pour que la position n'apparaisse pas dans une adresse. */
export async function POST(request: NextRequest) {
  const { response } = await requireUser();
  if (response) return response;
  const b = await request.json().catch(() => null);
  if (!Number.isFinite(b?.lat) || !Number.isFinite(b?.lon) || Math.abs(b.lat) > 90 || Math.abs(b.lon) > 180) {
    return NextResponse.json({ error: "Position illisible." }, { status: 400 });
  }
  return NextResponse.json({ cities: [nearestCity(b.lat, b.lon)] });
}
