export default function Spinner({ size = 24 }: { size?: number }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: size,
        height: size,
        borderRadius: "50%",
        border: `2px solid var(--border2)`,
        borderTopColor: "var(--accent2)",
        animation: "spin 0.8s linear infinite",
      }}
    />
  );
}
