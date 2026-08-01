// Browse is now merged into the Home page.
// This redirect ensures old /browse links still work.
import { redirect } from "next/navigation";

export default function BrowsePage() {
  redirect("/");
}
