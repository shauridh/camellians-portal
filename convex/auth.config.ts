/**
 * Clerk menerbitkan JWT untuk frontend; Convex memverifikasinya lewat issuer
 * yang disetel per deployment (`npx convex env set CLERK_JWT_ISSUER_DOMAIN …`).
 * Template JWT bawaan Clerk bernama `convex`, sehingga `applicationID` = "convex".
 */
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
};
