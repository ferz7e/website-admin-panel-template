import { DynamicPageRenderer } from "../../sections/public/DynamicPageRenderer";
import { useAppStore } from "../../store";

const homeCodeKey = "home";

export function HomePage() {
  const websiteStructure = useAppStore((state) => state.websiteStructure);
  const homePage = websiteStructure?.pages.find(
    (page) => page.codeKey === homeCodeKey,
  );

  if (homePage) {
    return <DynamicPageRenderer page={homePage} />;
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--bg)] p-4 text-center text-[var(--text)]">
      <p className="max-w-xl text-sm font-medium">
        Website Admin Panel Template
      </p>
    </main>
  );
}
