import { Section } from "../../components/ui/Section";
import type { WebsiteSection } from "../../store/appStore";
import { sectionRegistry } from "./sectionRegistry";

type DynamicSectionRendererProps = {
  section: WebsiteSection;
};

export function DynamicSectionRenderer({
  section,
}: DynamicSectionRendererProps) {
  const SectionComponent = section.codeKey
    ? sectionRegistry[section.codeKey]
    : undefined;

  if (!SectionComponent) {
    return <Section />;
  }

  return <SectionComponent section={section} />;
}
