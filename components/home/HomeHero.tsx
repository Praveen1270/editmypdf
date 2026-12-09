import styles from "./catalog.module.css";
import { SupportCard } from "@/components/layout/SupportCard";

export function HomeHero() {
  return <section className={styles.hero}>
    <div>
      <h1>Every PDF tool you need. <span>Completely free.</span></h1>
      <p>Merge, edit, and convert documents right in your browser. Your core PDF tools work on your device, without an account or watermark.</p>
    </div>
    <SupportCard />
  </section>;
}
