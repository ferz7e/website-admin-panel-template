import { NotFoundPage } from "../not-found/NotFoundPage";
import { DynamicPageRenderer } from "../../sections/public/DynamicPageRenderer";
import { useAppStore } from "../../store";

const contactPageCodeKey = "contact";

export function ContactPage() {
  const websiteStructure = useAppStore((state) => state.websiteStructure);
  const contactPage = websiteStructure?.pages.find(
    (page) => page.codeKey === contactPageCodeKey,
  );

  return <DynamicPageRenderer fallback={<NotFoundPage />} page={contactPage} />;
}
