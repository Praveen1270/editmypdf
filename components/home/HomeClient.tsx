import { HomeHero } from "./HomeHero";
import { PopularToolsSection } from "./PopularToolsSection";
import { ToolDirectory } from "./ToolDirectory";
import { PrivacySecuritySection } from "./PrivacySecuritySection";
import { FaqSection } from "./FaqSection";
import styles from "./catalog.module.css";

export function HomeClient() {
  return <div className={styles.container}>
    <HomeHero />
    <PopularToolsSection />
    <ToolDirectory />
    <PrivacySecuritySection />
    <FaqSection />
  </div>;
}
