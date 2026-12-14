import signature from "@/assets/signature.webp";

export function Identity() {
  return (
    <img
      className="identity"
      width="1008"
      height="433"
      src={signature}
      alt="Tarik Bamarouf"
      onError={(e) => {
        e.currentTarget.classList.add("identity-unavailable");
      }}
      draggable="false"
    />
  );
}
