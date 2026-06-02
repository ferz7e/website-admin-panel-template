import type { ReactNode } from "react";
import { Section } from "../../components/ui/Section";
import type { WebsitePage } from "../../store/appStore";
import { DynamicSectionRenderer } from "./DynamicSectionRenderer";

type DynamicPageRendererProps = {
  fallback?: ReactNode;
  page?: WebsitePage;
};

export function DynamicPageRenderer({
  fallback = <Section />,
  page,
}: DynamicPageRendererProps) {
  if (!page) {
    return fallback;
  }

  const visibleSections = page.sections
    .filter((section) => section.visible)
    .sort(
      (currentSection, nextSection) => currentSection.order - nextSection.order,
    );

  if (!visibleSections.length) {
    return fallback;
  }

  return (
    <main>
      {visibleSections.map((section) => (
        <DynamicSectionRenderer key={section.uuid} section={section} />
      ))}
    </main>
  );
}
