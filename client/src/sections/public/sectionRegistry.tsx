import type { ReactElement } from "react";
import { Section } from "../../components/ui/Section";
import { ContactSection } from "../contact/ContactSection";
import type { WebsiteSection } from "../../store/appStore";

export type PublicSectionProps = {
  section: WebsiteSection;
};

export type PublicSectionComponent = (
  props: PublicSectionProps,
) => ReactElement;

export const sectionRegistry: Record<string, PublicSectionComponent> = {
  "contact.form": () => <ContactSection />,
  "default.section": () => <Section />,
};
