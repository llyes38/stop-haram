import { NextResponse, type NextRequest } from "next/server";

/**
 * Safari efface au bout de 7 jours les cookies écrits par la page.
 * À chaque ouverture de l'app, on les réécrit depuis le serveur pour rester connecté.
 */
export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  if (request.headers.get("sec-fetch-dest") !== "document") return response;
  for (const { name, value } of request.cookies.getAll()) {
    if (name.startsWith("sb-") && name.includes("-auth-token")) {
      response.cookies.set(name, value, {
        path: "/",
        sameSite: "lax",
        maxAge: 400 * 86400,
        secure: request.nextUrl.protocol === "https:",
      });
    }
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
