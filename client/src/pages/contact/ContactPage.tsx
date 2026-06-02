import { NotFoundPage } from "../not-found/NotFoundPage";
import { DynamicPageRenderer } from "../../sections/public/DynamicPageRenderer";
import { useAppStore, type WebsiteStructure } from "../../store";

const contactFormCodeKey = "contact.form";

export function ContactPage() {
  const websiteStructure = useAppStore((state) => state.websiteStructure);
  const contactPage = findPageBySectionCodeKey(
    websiteStructure,
    contactFormCodeKey,
  );

  return <DynamicPageRenderer fallback={<NotFoundPage />} page={contactPage} />;
}

function findPageBySectionCodeKey(
  websiteStructure: WebsiteStructure | null,
  codeKey: string,
) {
  return websiteStructure?.pages.find((page) =>
    page.sections.some((section) => section.codeKey === codeKey),
  );
}
