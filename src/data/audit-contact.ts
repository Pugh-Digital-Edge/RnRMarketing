import client from "./client.json";

// The printed link and QR always point to the public review form. They never
// carry a visitor's domain, private report link or contact information.
export const reviewUrl = `https://${client.domain}/website-audit/#personal-review`;
export const reviewPhone = client.phoneFormatted.replace("+1 ", "");
export const reviewTel = `tel:${client.phoneForTel}`;
