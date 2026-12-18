export function signSize(id: string, zone: string) {
  // Fit the entire lockup including fine lettering without stretching it.
  const tall = [
    "tarta-de-amor",
    "opal-stones",
    "lily-home-spa",
    "bama-smart-solution",
    "khalid-bamarouf",
    "noor-bamarouf",
    "pikmon-store",
    "pakman",
    "bamarouf-studio",
    "couture-experience",
  ].includes(id);
  const lintel =
    zone === "venue" ? 3.99 : id === "giraffe-travel-tourism" ? 3.45 : tall ? 2.7 : 2.34;
  return {
    lintel,
    logoWidth: zone === "venue" ? 6.9 : zone === "waterfront" ? 5.62 : 6.22,
    logoHeight: lintel - (zone === "venue" ? 1.08 : id === "giraffe-travel-tourism" ? 0.48 : 0.36),
  };
}
