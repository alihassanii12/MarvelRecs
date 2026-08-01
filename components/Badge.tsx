interface BadgeProps {
  label: string;
  variant?: "default" | "accent" | "red";
}

export default function Badge({ label, variant = "default" }: BadgeProps) {
  const styles = {
    default: { background: "var(--surface2)", color: "var(--muted)", border: "1px solid var(--border)" },
    accent:  { background: "var(--accentbg)", color: "var(--accent)", border: "1px solid var(--accentbdr)" },
    red:     { background: "#4d2020", color: "#ffaaaa", border: "1px solid #6a3030" },
  };
  return (
    <span className="badge" style={styles[variant]}>
      {label}
    </span>
  );
}
